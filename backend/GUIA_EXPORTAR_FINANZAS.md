# Guía: exportar las finanzas a Excel y a Google Sheets

Esta guía explica, paso a paso, cómo hacer dos cosas:

1. **Un endpoint que descarga un Excel (`.xlsx`)** con los ingresos, los gastos, la lotería, la cerveza y las cuotas.
2. **Una hoja de cálculo de Google en una carpeta compartida de Drive que se actualiza sola.** La carpeta es de una cuenta de Gmail personal.

Las dos partes comparten el mismo código de cálculo. Solo cambia **dónde** se escriben los datos. Haz primero la parte 1: la parte 2 la reutiliza entera.

Documentos relacionados: [`GUIA_ENTIDADES.md`](GUIA_ENTIDADES.md), [`API.md`](API.md) y [`ROADMAP.md`](ROADMAP.md).

---

## 0. Cómo se organiza

```
finance/                      (paquete nuevo: com.penaelchole.backend.finance)
├── ReportSheet.java          una hoja: nombre, cabeceras y filas
├── FinanceReport.java        el informe: periodo + lista de hojas
├── FinanceReportService.java calcula el informe a partir de los repositories
├── XlsxReportWriter.java     convierte un FinanceReport en bytes .xlsx      (parte 1)
├── FinanceExportController.java  GET /api/exportes/finanzas.xlsx       (parte 1)
├── GoogleSheetsProperties.java   configuración de Google                (parte 2)
├── GoogleSheetsReportWriter.java escribe un FinanceReport en la hoja de Google (parte 2)
└── FinanceSheetSync.java     cuándo se sincroniza (programado y tras cambios) (parte 2)
```

La idea clave es que `FinanceReportService` **no sabe nada** de Excel ni de Google. Devuelve datos (`FinanceReport`) y los _writers_ los convierten. Así:

- calcular y escribir se prueban por separado;
- si mañana quieres un CSV o un PDF, solo añades otro writer.

> Código y nombres en inglés y API en español, como en el resto del backend: el paquete es `finance`, pero el endpoint es `/api/exportes/finanzas.xlsx` y los nombres de las hojas van en español.

---

# Parte 1: el Excel descargable

## Paso 1. Añadir Apache POI

Apache POI es la librería estándar de Java para leer y escribir archivos de Office. Añade al `pom.xml`, dentro de `<dependencies>`:

```xml
<dependency>
    <groupId>org.apache.poi</groupId>
    <artifactId>poi-ooxml</artifactId>
    <version>5.4.1</version> <!-- mira la última 5.x en https://central.sonatype.com/artifact/org.apache.poi/poi-ooxml -->
</dependency>
```

Spring Boot no gestiona la versión de POI, así que hay que ponerla a mano. Después, `./mvnw compile` para comprobar que la descarga.

## Paso 2. El modelo del informe

Dos `record` muy simples:

- `ReportSheet(String name, List<String> headers, List<List<Object>> rows)`. Cada celda es un `Object`, que puede ser `String`, `BigDecimal`, `Integer`, `LocalDate` o `null`.
- `FinanceReport(LocalDate from, LocalDate to, Instant generatedAt, List<ReportSheet> sheets)`.

No guardes `double` en el modelo: el dinero va siempre en `BigDecimal`. Solo se convierte a `double` en el último momento, al escribir la celda (paso 4).

## Paso 3. Calcular los datos (`FinanceReportService`)

Un `@Service` que recibe los repositories (`FeeRepository`, `InvoiceRepository`, `BeerBatchRepository`, `BeerConsumptionRepository`, `BeerPaymentRepository`, `LotteryRepository`, `LotteryBookRepository`, `AppConfigRepository`, `MemberRepository`) y tiene un método:

```java
@Transactional(readOnly = true)
public FinanceReport build(LocalDate from, LocalDate to)
```

**La regla de oro:** los números tienen que coincidir con los de la pantalla de Contabilidad (`src/pages/Contabilidad.jsx`, función `cargar`). Si no coinciden, la junta dejará de fiarse del Excel. Traduce esa lógica a Java:

| Hoja            | Filas                                                                                                                    | Regla (como en `Contabilidad.jsx`)                                                                                                                                                                                                                                                                      |
| --------------- | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Cuotas**      | una por cuota: fecha de pago, integrante, concepto, mes, importe, pagada                                                 | Pagada → **ingreso**. Sin pagar → lo **debe** el integrante, no es un ingreso.                                                                                                                                                                                                                          |
| **Gastos**      | una por ticket o factura: fecha, nombre o proveedor, integrante, importe, pagado                                         | Cada `invoice` con importe > 0 es un **gasto**. La fecha es `date` y, si falta, `created_date`.                                                                                                                                                                                                         |
| **Cerveza**     | dos bloques: lotes (fecha, tipo, cantidad, coste) y cuentas por persona (cervezas, debe, pagado, pendiente)              | El coste de cada lote es un **gasto**. Los pagos son **ingresos**, salvo los negativos, que son correcciones y cuentan como **gasto**. Debe = cervezas × precio, con el precio de `AppConfig` `cerveza_precio` (1 por defecto). Mira cómo agrupa por persona `calcularCuentas` en `src/lib/cerveza.js`. |
| **Lotería**     | una por talonario: lotería, titular (marca si es externo), números, asignadas, vendidas, devueltas, recaudado, entregado | Recaudado = vendidas × `precio_participacion`. **Beneficio para la peña** = (`precio_participacion` − `precio_carroza`) × vendidas: esto es lo que cuenta como **ingreso**.                                                                                                                             |
| **Movimientos** | todos los anteriores en una sola lista: fecha, concepto, categoría, ingreso, gasto                                       | La misma lista `movs` que construye Contabilidad. Es la hoja más útil para filtrar.                                                                                                                                                                                                                     |
| **Resumen**     | totales por categoría, total de ingresos, total de gastos, saldo y la fecha de generación                                | Suma de la hoja Movimientos.                                                                                                                                                                                                                                                                            |

Consejos:

- **Filtrar por fechas:** lo más sencillo es añadir a los repositories métodos derivados como `List<Invoice> findByDateBetween(LocalDate from, LocalDate to)`. También puedes reutilizar `Filters` y Specifications. Hay pocos datos, así que no te preocupes por el rendimiento.
- **Redondeo:** haz las sumas con `BigDecimal.add`. Si multiplicas (cervezas × precio), redondea con `setScale(2, RoundingMode.HALF_UP)`.
- **Tests:** este service se puede probar sin MockMvc. Guarda unas pocas cuotas, tickets, etc. con los repositories y comprueba los totales de la hoja Resumen.

## Paso 4. Escribir el `.xlsx` (`XlsxReportWriter`)

Un `@Component` con `byte[] write(FinanceReport report)`:

1. `try (XSSFWorkbook wb = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream())`. Con pocos datos, `XSSFWorkbook` basta (`SXSSFWorkbook` es para cientos de miles de filas).
2. Crea los estilos **una sola vez**, fuera de los bucles: Excel tiene un límite de estilos por libro.
   - cabecera en negrita;
   - dinero: `wb.createDataFormat().getFormat("#,##0.00 €")`;
   - fecha: formato `dd/mm/yyyy`.
3. Por cada `ReportSheet`:
   - `wb.createSheet(name)`. El nombre puede tener como máximo 31 caracteres y no puede llevar `/ \ ? * [ ]`.
   - Fila 0 con las cabeceras.
   - Una fila por cada elemento de `rows`. Elige el tipo de celda según el valor:
     - `BigDecimal`: `setCellValue(bd.doubleValue())` y el estilo de dinero;
     - `Integer`: número sin decimales;
     - `LocalDate`: `setCellValue(localDate)` (POI 5 lo admite) y el estilo de fecha;
     - `String`: texto;
     - `null`: deja la celda vacía.
   - Para que se pueda usar cómodamente:
     - `sheet.createFreezePane(0, 1)` deja fija la cabecera;
     - `sheet.setAutoFilter(...)` añade filtros en la cabecera;
     - `sheet.autoSizeColumn(i)` ajusta el ancho de cada columna. Llámalo después de rellenar las filas.
4. `wb.write(out)` y devuelve `out.toByteArray()`.

## Paso 5. El endpoint (`FinanceExportController`)

No es una entidad, así que **no** extiende `BaseEntityController`. Es un `@RestController` normal:

- `GET /api/exportes/finanzas.xlsx?desde=2026-01-01&hasta=2026-12-31`.
- Si no vienen `desde` y `hasta`, usa el año en curso.
- Los parámetros llegan como `String` y se convierten con `Dates.parseDay` (así se aceptan `""` y las fechas con hora, igual que en el resto del backend).
- Pon `@PreAuthorize("hasAnyRole('ADMIN', 'TESORERO')")` en el método del service o del controller, igual que la gestión de cuotas.
- Devuelve un `ResponseEntity<byte[]>` con:
  - `Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`
  - `Content-Disposition: attachment; filename="finanzas_2026-01-01_2026-12-31.xlsx"`. Usa `ContentDisposition.attachment().filename(...).build()` para que Spring escape bien el nombre.

La ruta ya queda protegida por `SecurityConfig` (todo lo que no es público exige token), así que no hay que tocarlo.

**Tests** (`FinanceExportControllerTest`, con el mismo esquema que los demás):

- sin token → 401;
- con un usuario normal → 403;
- con el tesorero → 200 y el `Content-Type` correcto;
- lee los bytes con `new XSSFWorkbook(new ByteArrayInputStream(bytes))` y comprueba los nombres de las hojas y un total conocido.

## Paso 6. El botón en el frontend

1. En `src/api/client.js`, añade algo como `api.exportarFinanzas({ desde, hasta })`.
   - Un enlace `<a href>` normal **no sirve**: el navegador no enviaría la cabecera `Authorization`.
   - Haz un `fetch` con el token, pide `res.blob()`, crea una URL con `URL.createObjectURL(blob)` y simula el clic en un `<a download="finanzas.xlsx">`. Después libera la URL con `URL.revokeObjectURL`.
   - Si la respuesta es 401, haz lo mismo que el resto de `client.js`.
2. Pon un botón "📥 Exportar Excel" en Finanzas o Contabilidad, visible solo para quien puede verlo (`esAdmin` o el cargo `tesorero`), con dos campos de fecha opcionales.
3. **Documenta el endpoint en `API.md`** en el mismo cambio. Lo pide `CLAUDE.md`.

---

# Parte 2: la hoja de Google que se actualiza sola

## Cómo funciona y por qué así

- En vez de un `.xlsx`, se usa una **hoja de cálculo de Google** (Google Sheets) dentro de la carpeta compartida. Quien tenga acceso a la carpeta la ve siempre al día y puede descargarla como Excel (_Archivo → Descargar → Microsoft Excel_). Un `.xlsx` subido a Drive, en cambio, es solo un archivo: no se actualiza mientras lo tienes abierto.
- El backend escribe en esa hoja con una **cuenta de servicio**: un "usuario robot" de Google Cloud que se identifica con un archivo de clave, sin que nadie inicie sesión.
- Con un Gmail personal, la cuenta de servicio **no puede crear archivos** en tu Drive, porque no tiene espacio de almacenamiento propio. Por eso **tú creas la hoja** (es tuya y ocupa tu espacio) y la **compartes con la cuenta de servicio como editor**. El backend solo reescribe su contenido.

## Paso 7. Preparar Google Cloud (una sola vez)

1. Entra en <https://console.cloud.google.com> con la cuenta de Gmail de la peña y crea un proyecto nuevo (por ejemplo `pena-el-chole`).
2. _APIs y servicios → Biblioteca_: busca **Google Sheets API** y pulsa **Habilitar**. La API de Drive no hace falta, porque solo vas a editar una hoja que ya existe.
3. _IAM y administración → Cuentas de servicio → Crear cuenta de servicio_.
   - Nombre: `finanzas-sync`.
   - No le des ningún rol del proyecto: no lo necesita.
   - Al terminar verás su email, algo como `finanzas-sync@pena-el-chole.iam.gserviceaccount.com`. Apúntalo.
4. Entra en la cuenta de servicio y ve a _Claves → Agregar clave → Crear clave nueva → JSON_. Se descarga un archivo `.json`. **Ese archivo es una contraseña:**
   - guárdalo **fuera del repositorio** (por ejemplo `~/.config/pena/google-finanzas.json`);
   - no lo subas nunca a git ni lo pegues en un chat;
   - si se filtra, bórralo en esa misma pantalla y crea otro.

## Paso 8. Preparar la hoja en Drive (una sola vez)

1. En la carpeta compartida: _Nuevo → Hojas de cálculo de Google_. Llámala, por ejemplo, "Finanzas Peña El Chole (automático)".
2. _Compartir_: añade el email de la cuenta de servicio como **Editor**. Desmarca "Notificar", porque nadie va a leer ese correo.
3. Copia el **ID** de la hoja. Es la parte de la URL entre `/d/` y `/edit`:
   `https://docs.google.com/spreadsheets/d/`**`1AbC...xyz`**`/edit`
4. Opcional pero recomendable:
   - crea a mano las pestañas (Resumen, Movimientos, Cuotas, Gastos, Cerveza, Lotería);
   - dales formato una vez (columnas de dinero en euros, fechas, cabecera en negrita, fila 1 fija).

   El backend **solo borra y escribe valores**, así que ese formato se conserva en cada actualización.

5. Añade en la primera fila de Resumen una nota: "No editar a mano: se sobrescribe automáticamente". Cualquier cambio manual se perderá en la siguiente sincronización.

## Paso 9. Dependencias de Google

En el `pom.xml`:

```xml
<dependency>
    <groupId>com.google.apis</groupId>
    <artifactId>google-api-services-sheets</artifactId>
    <version>v4-rev20250616-2.0.0</version> <!-- usa la última de https://central.sonatype.com/artifact/com.google.apis/google-api-services-sheets -->
</dependency>
<dependency>
    <groupId>com.google.auth</groupId>
    <artifactId>google-auth-library-oauth2-http</artifactId>
    <version>1.37.1</version> <!-- usa la última -->
</dependency>
```

Las versiones de arriba son orientativas: comprueba las últimas en Maven Central. La librería de Google usa Gson para su propio JSON, así que no choca con el Jackson 3 del proyecto.

## Paso 10. Configuración

En `application.properties` (los valores reales llegan por variables de entorno, nunca escritos en el archivo):

```properties
# Sincronización de finanzas con Google Sheets (apagada por defecto: tests y desarrollo)
app.google-sheets.enabled=${GOOGLE_SHEETS_ENABLED:false}
app.google-sheets.spreadsheet-id=${GOOGLE_SHEETS_SPREADSHEET_ID:}
app.google-sheets.credentials-file=${GOOGLE_SHEETS_CREDENTIALS_FILE:}
```

- Léelo con un `@ConfigurationProperties(prefix = "app.google-sheets")` en un `record GoogleSheetsProperties(boolean enabled, String spreadsheetId, String credentialsFile)`. Actívalo con `@ConfigurationPropertiesScan` o `@EnableConfigurationProperties`.
- Pon `@ConditionalOnProperty(name = "app.google-sheets.enabled", havingValue = "true")` en los beans de la parte 2. Así, con la sincronización apagada, ni se crean ni intentan conectar con Google, y los tests no necesitan credenciales.

## Paso 11. El cliente de Google (`GoogleSheetsReportWriter`)

1. Crea el cliente **una vez** (en el constructor o en un `@Bean`):

   ```java
   GoogleCredentials credentials;
   try (InputStream in = Files.newInputStream(Path.of(props.credentialsFile()))) {
       credentials = GoogleCredentials.fromStream(in).createScoped(List.of(SheetsScopes.SPREADSHEETS));
   }
   Sheets sheets = new Sheets.Builder(
           GoogleNetHttpTransport.newTrustedTransport(),
           GsonFactory.getDefaultInstance(),
           new HttpCredentialsAdapter(credentials))
       .setApplicationName("pena-el-chole-backend")
       .build();
   ```

2. Método `void write(FinanceReport report)`. Por cada `ReportSheet`:
   1. **Comprueba que existe la pestaña.** Haz una sola llamada `sheets.spreadsheets().get(id)` al principio y saca los títulos. Si falta alguna, créala con `spreadsheets().batchUpdate(...)` y un `AddSheetRequest`.
   2. **Borra los valores anteriores:** `spreadsheets().values().clear(id, "'Cuotas'!A:Z", new ClearValuesRequest())`. Las comillas simples alrededor del nombre hacen falta si tiene espacios o acentos. Esto borra valores, no formato.
   3. **Escribe los nuevos:** `spreadsheets().values().update(id, "'Cuotas'!A1", new ValueRange().setValues(filas)).setValueInputOption("USER_ENTERED")`. La fila 1 son las cabeceras.
      - `BigDecimal`: pásalo como número (`bd.doubleValue()`), no como texto. Si no, Sheets puede leer `"10.50"` como texto o como 1050 según el idioma de la hoja.
      - `LocalDate`: pásalo como texto ISO (`"2026-05-01"`). Con `USER_ENTERED`, Sheets lo convierte en fecha.
      - `null`: `""`.
   4. En la hoja Resumen, escribe además "Última actualización: …" con la hora de `generatedAt` en `Europe/Madrid`.
3. Para hacer menos llamadas, puedes juntar todas las escrituras en una sola con `values().batchUpdate` y una lista de `ValueRange`. Es más eficiente, pero no es imprescindible al principio.

## Paso 12. Cuándo se sincroniza (`FinanceSheetSync`)

Combina dos disparadores:

1. **Programado**, como red de seguridad:
   - Añade `@EnableScheduling` en una clase `@Configuration` (por ejemplo en `config/`).
   - Después, por ejemplo, `@Scheduled(cron = "0 0 3 * * *", zone = "Europe/Madrid")` regenera todo cada noche, aunque no haya habido cambios.
2. **Tras cada cambio**, con espera (_debounce_):
   - Crea un evento, por ejemplo `record FinanceChangedEvent()`.
   - Los services de `fee`, `invoice`, `beerbatch`, `beerconsumption`, `beerpayment`, `lottery` y `lotterybook` lo publican con `ApplicationEventPublisher.publishEvent(...)` al crear, modificar o borrar.
   - Un listener con `@TransactionalEventListener(phase = AFTER_COMMIT)` **solo** marca un `AtomicBoolean pending = true`. Así nunca se sincroniza un cambio que luego hizo _rollback_.
   - Un `@Scheduled(fixedDelay = 120_000)` mira cada 2 minutos: si `pending.getAndSet(false)` es `true`, regenera el informe y lo escribe.
   - Así, si el tesorero apunta 20 cuotas seguidas, se hace **una** sincronización y no 20. La API de Google tiene límites de peticiones por minuto, y te los saltarías enseguida.
3. **Manual** (opcional): `POST /api/exportes/finanzas/sincronizar` (solo ADMIN o TESORERO) llama al mismo método. En el frontend sería un botón "🔄 Sincronizar ahora" junto al de Exportar Excel. Documéntalo en `API.md`.

Reglas importantes:

- **Un fallo de Google nunca debe romper la petición del usuario.** La sincronización va en otro hilo (el del `@Scheduled`), atrapa cualquier excepción y la registra con un logger (`LoggerFactory.getLogger(...)`). Si falla, vuelve a poner `pending = true` para reintentar en el siguiente ciclo.
- **La sincronización debe ser idempotente:** siempre borra y reescribe todo, así que repetirla no duplica nada.
- **Elige el periodo.** Lo natural es el año en curso. Si la junta quiere también el año anterior, crea una hoja de Google por año o añade el año a los nombres de las pestañas.

## Paso 13. Tests

- **No llames a Google en los tests.** Haz que `FinanceSheetSync` dependa de una interfaz (por ejemplo `ReportSink` con `void write(FinanceReport)`). En los tests, usa una implementación falsa que guarde el último informe recibido.
- Prueba que:
  - crear una cuota publica el evento y, al ejecutar el método programado a mano, el falso recibe un informe con esa cuota;
  - si no hubo cambios, no se escribe nada;
  - si el _writer_ lanza una excepción, `pending` vuelve a `true`.
- La prueba con Google de verdad hazla a mano, con una **hoja de pruebas** distinta de la real.

## Paso 14. Ponerlo en marcha

1. Exporta las variables antes de arrancar:

   ```bash
   export GOOGLE_SHEETS_ENABLED=true
   export GOOGLE_SHEETS_SPREADSHEET_ID=1AbC...xyz
   export GOOGLE_SHEETS_CREDENTIALS_FILE=$HOME/.config/pena/google-finanzas.json
   ./mvnw spring-boot:run
   ```

2. Llama a `POST /api/exportes/finanzas/sincronizar` (o espera al siguiente ciclo) y abre la hoja en Drive.
3. **Mientras el backend solo corra en tu ordenador, la hoja solo se actualiza cuando está arrancado.** Cuando lo despliegues en un servidor:
   - el archivo JSON se sube como _secreto_ del servidor, nunca dentro de la imagen ni del repo;
   - el servidor necesita salida a internet para llegar a `sheets.googleapis.com`.

## Paso 15. Privacidad

- La hoja tiene nombres de integrantes con lo que deben y lo que han pagado. Comparte la carpeta **solo con la junta**, no con todos los socios.
- Si alguien deja la junta, quítale el acceso a la carpeta. La hoja sigue funcionando porque la cuenta de servicio tiene su propio permiso.
- No pongas en la hoja datos que no hagan falta para las cuentas (teléfonos, fechas de nacimiento…). El campo `contacto` de los talonarios externos tampoco hace falta.

---

## Lista de comprobación

**Parte 1: Excel**

- [ ] `poi-ooxml` en el `pom.xml`
- [ ] `ReportSheet` y `FinanceReport`
- [ ] `FinanceReportService`, con los mismos totales que `Contabilidad.jsx`, y sus tests
- [ ] `XlsxReportWriter` (estilos de dinero y fecha, cabecera fija, filtros)
- [ ] `GET /api/exportes/finanzas.xlsx` (ADMIN/TESORERO) y su test
- [ ] `api.exportarFinanzas` en `client.js` y el botón en Finanzas
- [ ] `API.md` actualizado

**Parte 2: Google Sheets**

- [ ] Proyecto en Google Cloud, Sheets API habilitada y cuenta de servicio con su clave JSON fuera del repo
- [ ] Hoja creada en la carpeta compartida, compartida con la cuenta de servicio como editor, y su ID apuntado
- [ ] Dependencias de Google en el `pom.xml`
- [ ] `app.google-sheets.*` en `application.properties` (apagado por defecto)
- [ ] `GoogleSheetsReportWriter` (crea las pestañas que falten, borra valores, escribe valores)
- [ ] `FinanceChangedEvent` publicado desde los services de finanzas
- [ ] `FinanceSheetSync`: `@EnableScheduling`, programado cada noche, con espera tras cambios y endpoint manual
- [ ] Tests con un writer falso
- [ ] Prueba manual con una hoja de pruebas
- [ ] `API.md` actualizado

**Para que el saldo sea completo**

- [ ] Implementar `MovimientoCaja`, `PagoRegistrado` y `DeudaProveedor`, y añadir sus reglas a `FinanceReportService`
