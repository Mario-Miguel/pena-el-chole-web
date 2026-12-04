# Guía: exportar las finanzas a Excel y a Google Sheets

Esta guía explica cómo está hecho, y cómo terminar, el informe de contabilidad en dos formatos:

1. **Un endpoint que descarga un Excel (`.xlsx`)** a partir de una plantilla con formato. Ya está hecho.
2. **Una hoja de cálculo de Google en una carpeta compartida de Drive que se actualiza sola.** La carpeta es de una cuenta de Gmail personal. El código está hecho; falta preparar Google (pasos 7 y 8) y probarlo.

Las dos partes comparten el mismo código de cálculo. Solo cambia **dónde** se escriben los datos.

Documentos relacionados: [`GUIA_ENTIDADES.md`](GUIA_ENTIDADES.md), [`API.md`](API.md) y [`ROADMAP.md`](ROADMAP.md).

---

## 0. Cómo se organiza

```
finance/                          (com.penaelchole.backend.finance)
├── ReportPeriod.java             periodo del informe (desde, hasta)
├── ReportContext.java            lo que comparten las hojas al construirse (periodo, nombres, hora)
├── ReportSheetBuilder.java       interfaz: una hoja del informe
├── sheet/                        una clase por hoja: Movimientos, Gastos, Cuotas, Cerveza, Lotería
├── ReportTable.java              una tabla: nombre, cabeceras y filas
├── ReportSheet.java              una hoja: nombre y sus tablas
├── FinanceReport.java            el informe: periodo, hojas y valores sueltos (namedValues)
├── FinanceReportService.java     junta todas las hojas en un FinanceReport
├── XlsxReportWriter.java         FinanceReport → bytes .xlsx con la plantilla      (parte 1)
├── FinanceExportController.java  GET /api/informes/contabilidad                   (parte 1)
├── GoogleSheetsProperties.java   configuración de Google                          (parte 2)
├── GoogleSheetsReportWriter.java FinanceReport → hoja de Google                    (parte 2)
├── ReportSink.java               interfaz del destino de la sincronización         (parte 2)
├── HeaderPosition.java           dónde está la cabecera de una tabla en Google     (parte 2)
├── FinanceChangedEvent.java      "ha cambiado algo del informe"                    (parte 2)
├── FinanceChangeListener.java    listener de JPA que publica ese evento            (parte 2)
└── FinanceSheetSync.java         cuándo se sincroniza (programado y tras cambios)  (parte 2)
```

La idea clave es que `FinanceReportService` y las hojas de `sheet/` **no saben nada** de Excel ni de Google. Devuelven datos (`FinanceReport`) y los _writers_ los convierten. El aspecto (colores, anchos, formatos, fórmulas de totales y el Resumen) lo pone **la plantilla**, no el código.

> Código y nombres en inglés y API en español, como en el resto del backend: el paquete es `finance`, pero el endpoint es `/api/informes/contabilidad` y los nombres de hojas, tablas y columnas van en español, porque son los de la plantilla.

---

# Parte 1: el Excel descargable (hecho)

## El modelo

- `ReportTable(String name, List<String> headers, List<List<Object>> rows)`. `name` es el nombre de la tabla de Excel en la plantilla (`Cuotas`, `Compras_Cerveza`…). Cada celda es un `String`, `Number` (el dinero en `BigDecimal`), `LocalDate`, `Boolean` o `null`.
- `ReportSheet(String name, List<ReportTable> tables)`. Una hoja puede tener varias tablas: Cerveza tiene `Cerveza` y `Compras_Cerveza`, y Lotería tiene `Lotería` y `Total_Decimos`.
- `FinanceReport(from, to, generatedAt, sheets, namedValues)`. `namedValues` son valores sueltos que van a celdas con nombre de la plantilla: `Periodo`, `DeudasPendientes` y `Generado`, todas en la hoja Resumen.

## Las hojas

Cada hoja es un `@Component` que implementa `ReportSheetBuilder`, con `@Order` para su posición. `FinanceReportService` recibe todas ya ordenadas y las recorre. La hoja **Resumen no tiene builder**: sus fórmulas están en la plantilla y suman los totales de las demás tablas.

**La regla de oro:** los números tienen que coincidir con los de la pantalla de Contabilidad del frontend. Si no coinciden, la junta dejará de fiarse del informe.

## La plantilla

`src/main/resources/report/plantilla-contabilidad.xlsx`. Cada tabla de Excel ("tabla inteligente") tiene:

| Fila             | Contenido                                                                        |
| ---------------- | -------------------------------------------------------------------------------- |
| 2                | cabecera, con los mismos textos que `ReportTable.headers()`                      |
| 3                | una fila de datos de muestra: de ella se copia el estilo de cada columna         |
| 4 (si la tiene)  | fila de totales, con fórmulas como `SUBTOTAL(109,Cuotas[Total Aportado (€)])`    |

El Resumen usa referencias a esas filas de totales, por ejemplo `Movimientos[[#Totals],[Importe (€)]]`.

## El writer (`XlsxReportWriter`)

Por cada tabla del informe:

1. Busca la tabla de Excel por nombre y comprueba que las cabeceras coinciden. Si no, lanza un error claro.
2. Guarda el estilo de la fila de muestra y las fórmulas de la fila de totales.
3. Borra los datos, escribe las filas nuevas, amplía el rango de la tabla y vuelve a poner los totales debajo del último dato.

Después escribe los `namedValues` en sus celdas con nombre y precalcula las fórmulas (`calculate`), para los lectores que no recalculan al abrir.

Para cambiar el aspecto, edita la plantilla con Excel. No hace falta tocar código mientras se mantengan los nombres de las tablas y de sus columnas.

## El endpoint

`GET /api/informes/contabilidad?desde=&hasta=` (documentado en `API.md`). Los permisos los pone `@PreAuthorize` en `FinanceExportController`: admin y cualquier cargo.

---

# Parte 2: la hoja de Google que se actualiza sola

## Cómo funciona y por qué así

- En vez de un `.xlsx`, se usa una **hoja de cálculo de Google** dentro de la carpeta compartida. Quien tenga acceso a la carpeta la ve siempre al día y puede descargarla como Excel.
- El backend escribe en esa hoja con una **cuenta de servicio**: un "usuario robot" de Google Cloud que se identifica con un archivo de clave, sin que nadie inicie sesión.
- Con un Gmail personal, la cuenta de servicio **no puede crear archivos** en tu Drive, porque no tiene espacio propio. Por eso **tú creas las hojas** y las **compartes con la cuenta de servicio**. El backend solo cambia su contenido.
- Hay **dos hojas de Google**:
  - la **plantilla**: la copia en Google de `plantilla-contabilidad.xlsx`, que nadie toca salvo para cambiar el diseño;
  - el **destino**: la que ve la junta. Las pestañas que le falten se copian de la plantilla, con formato y fórmulas, y después solo se reescriben los valores.

## Paso 7. Preparar Google Cloud (una sola vez)

1. Entra en <https://console.cloud.google.com> con la cuenta de Gmail de la peña y crea un proyecto (por ejemplo `pena-el-chole`).
2. _APIs y servicios → Biblioteca_: habilita la **Google Sheets API**. La de Drive no hace falta.
3. _IAM y administración → Cuentas de servicio → Crear cuenta de servicio_ (por ejemplo `finanzas-sync`), sin roles del proyecto. Apunta su email: `finanzas-sync@pena-el-chole.iam.gserviceaccount.com`.
4. _Claves → Agregar clave → JSON_. **Ese archivo es una contraseña:** guárdalo fuera del repositorio (por ejemplo `~/.config/pena/google-finanzas.json`), no lo subas a git y, si se filtra, bórralo y crea otro.

## Paso 8. Preparar las dos hojas en Drive (una sola vez)

### La plantilla

1. Sube `src/main/resources/report/plantilla-contabilidad.xlsx` a Drive, ábrela y usa **_Archivo → Guardar como Hojas de cálculo de Google_**. Se crea un archivo nuevo, con otro ID: ese es el de la plantilla. El `.xlsx` subido puedes borrarlo.

   **Ojo:** abrir el `.xlsx` en Drive no lo convierte. Se edita en "modo Office" (sale una etiqueta `.XLSX` junto al título) y la Sheets API lo rechaza con `FAILED_PRECONDITION: The document must not be an Office file`. Lo mismo vale para la hoja de destino: créala con _Nuevo → Hojas de cálculo de Google_, no subiendo un Excel.
2. **Revisa las tablas.** La forma es la misma que en el `.xlsx`: cabecera, **una fila de datos de muestra** y la fila de totales debajo. El backend inserta o borra celdas entre la cabecera y los totales para que haya tantas filas como datos (paso 11.2). Para que eso funcione:
   - **la fila de totales empieza por `Totales`** en la primera columna de la tabla; así la reconoce el backend. Una tabla sin esa fila (como `Total_Decimos`) se trata como "sin totales": sus datos van de la cabecera hacia abajo y se borra todo lo que haya debajo en sus columnas;
   - **los rangos de las fórmulas de totales empiezan en la fila de la cabecera** y acaban en la última fila de datos: `=SUBTOTAL(109; C2:C3)` y no `C3:C3`. Google solo amplía un rango cuando se insertan celdas **dentro** de él, y el backend las inserta justo debajo de la cabecera. La cabecera es texto, así que no afecta a sumas ni a `SUMIF`;
   - Google no entiende las referencias de tabla de Excel (`Cuotas[Total Aportado (€)]`, `Movimientos[[#Totals],[Importe (€)]]`). Cámbialas por rangos normales y, en el Resumen, por la celda del total (`=Movimientos!F4`). Esa referencia se desplaza sola cuando la tabla crece.

   Revisa **todas** las fórmulas después de convertir.
3. **Las cabeceras de la fila 2 deben ser exactamente las de `ReportTable.headers()`**, igual que en el `.xlsx`. El backend las busca para saber dónde va cada tabla (paso 11).
4. Comprueba que se conservan los rangos con nombre `Periodo`, `DeudasPendientes` y `Generado` (_Datos → Rangos con nombre_). Si los mueves, mueve el rango con nombre también.
5. Compártela con el email de la cuenta de servicio como **Lector**.

### El destino

1. En la carpeta compartida: _Nuevo → Hojas de cálculo de Google_, por ejemplo "Finanzas Peña El Chole (automático)".
2. Compártela con la cuenta de servicio como **Editor**, sin notificar.
3. No hace falta crear pestañas: el backend copia de la plantilla las que falten. La pestaña vacía "Hoja 1" puedes borrarla después de la primera sincronización.
4. Escribe en algún sitio visible: "No editar a mano: se sobrescribe automáticamente".

Apunta los **ID** de las dos hojas. Es la parte de la URL entre `/d/` y `/edit`:
`https://docs.google.com/spreadsheets/d/`**`1AbC...xyz`**`/edit`

## Paso 9. Dependencias de Google

En el `pom.xml` (ya están):

```xml
<dependency>
    <groupId>com.google.apis</groupId>
    <artifactId>google-api-services-sheets</artifactId>
    <version>v4-rev20261109-2.9.2</version>
</dependency>
<dependency>
    <groupId>com.google.auth</groupId>
    <artifactId>google-auth-library-oauth2-http</artifactId>
    <version>1.58.0</version>
</dependency>
```

La librería de Google usa Gson para su propio JSON, así que no choca con el Jackson del proyecto.

## Paso 10. Configuración

En `application.properties` (los valores reales llegan por variables de entorno):

```properties
app.google-sheets.enabled=${GOOGLE_SHEETS_ENABLED:false}
app.google-sheets.spreadsheet-id=${GOOGLE_SHEETS_SPREADSHEET_ID:}
app.google-sheets.credentials-file=${GOOGLE_SHEETS_CREDENTIALS_FILE:}
app.google-sheets.template-spreadsheet-id=${GOOGLE_SHEETS_TEMPLATE_ID:}
```

- Se leen con `record GoogleSheetsProperties(boolean enabled, String spreadsheetId, String templateSpreadsheetId, String credentialsFile)` y `@ConfigurationProperties(prefix = "app.google-sheets")`. `@ConfigurationPropertiesScan` ya está en `BackendApplication`.
- `GoogleSheetsReportWriter` lleva `@ConditionalOnProperty(prefix = "app.google-sheets", name = "enabled", havingValue = "true")`. Con la sincronización apagada el bean no existe: ni intenta leer las credenciales ni conecta con Google, y los tests no necesitan nada.

## Paso 11. El writer (`GoogleSheetsReportWriter`)

Implementa la interfaz `ReportSink` (`String write(FinanceReport)`, que devuelve la URL de la hoja). Así `FinanceSheetSync` no depende de Google y se prueba con un destino falso.

El constructor lee la clave JSON y crea el cliente `Sheets` **una sola vez**. Si falla, lanza `IllegalStateException` con la causa: si la sincronización está activada y mal configurada, es mejor que la aplicación no arranque.

`write(report)` lee primero la plantilla (pestañas y rangos con nombre, con `setFields("sheets.properties(sheetId,title),namedRanges(name,range)")`) y después:

### 11.1. Copia las pestañas que falten

1. Lee las pestañas del destino.
2. Las que necesita son las del informe **más `Resumen`** (constante `SUMMARY_SHEET`), que no tiene builder pero es donde van los `namedValues`. Si alguna no está en la plantilla, lanza un error con su nombre.
3. Copia con `spreadsheets().sheets().copyTo(...)` las que faltan en el destino, en el orden de la plantilla, para que las fórmulas entre pestañas encuentren las anteriores.
4. La copia llega como "Copia de Cuotas": se renombran todas en un único `batchUpdate` con `UpdateSheetPropertiesRequest` y `setFields("title")`.

La API omite los campos que valen 0 (por ejemplo el `sheetId` de la primera pestaña o una fila 0), así que el código trata `null` como 0 (`orZero`).

### 11.2. Escribe las tablas

La API no conoce las tablas de Excel, así que el writer averigua **dónde está cada tabla** buscando su cabecera. Eso es también la comprobación de que la plantilla y el código coinciden, como en `XlsxReportWriter`:

1. **Lee el contenido actual** de todas las pestañas del informe en una llamada: `values().batchGet(id).setRanges(["'Cuotas'", "'Cerveza'", ...])`. Un rango que es solo el nombre de la pestaña devuelve la hoja entera.
2. **Busca la cabecera de cada `ReportTable`** (`findHeader`): la fila y columna donde aparecen seguidas, exactamente, sus `headers()`. Devuelve un `HeaderPosition(row, col)`, empezando en 0. Si no la encuentra, lanza "La plantilla de Google no tiene la tabla X en la hoja Y".
3. **Busca la fila de totales** (`layout`): bajo la cabecera, en la primera columna de la tabla, la fila que empieza por `Totales`. Con eso sabe cuántas filas de datos hay ahora. El resultado es un `TableLayout(headerRow, firstCol, lastCol, dataRows, hasTotals)`.
4. **Hace sitio** (`resize`), igual que `XlsxReportWriter` amplía la tabla. La tabla tiene que ocupar `ReportTable.sheetRows()` filas: las del informe y al menos una. Esa regla la comparten los dos writers.
   - Si faltan filas: `InsertRangeRequest` justo debajo de la cabecera, desplazando hacia abajo **solo las columnas de la tabla** (`shiftDimension: ROWS`), así que la tabla de al lado no se mueve. Después, un `CopyPasteRequest` con `PASTE_FORMAT` copia a las filas nuevas el formato de la primera fila de datos.
   - Si sobran: `DeleteRangeRequest` en el mismo sitio.
   - Como se inserta dentro del rango de las fórmulas de totales (que empieza en la cabecera), Google las amplía o reduce solo, y las referencias del Resumen a los totales se desplazan con ellos.
   - Las tablas de una pestaña se ajustan de abajo arriba. Si hubiera una tabla debajo de otra en las mismas columnas, su posición se corrige con lo que crece la de arriba (`shiftFromAbove`).
   - Todos los ajustes van en un solo `batchUpdate`, y solo si hay algo que cambiar.
5. **Calcula los rangos.** Si la cabecera está en la fila 2, en las columnas B a P, y hay 3 filas de datos:
   - para borrar: `'Cuotas'!B3:P5` (`areaRange`), justo las filas de datos, sin tocar los totales. En una tabla sin totales, `'Cuotas'!B3:P` (`dataRange`), hasta el final;
   - para escribir: `'Cuotas'!B3` (`cellAddress`).
6. **Borra** todos los rangos en una llamada (`values().batchClear`). Borra valores, no formato.
7. **Escribe** todo, tablas y `namedValues`, en otra (`values().batchUpdate` con `USER_ENTERED`).

Son seis llamadas por sincronización (lectura de la plantilla y del destino, `batchGet`, ajuste de filas, borrado y escritura), sin importar cuántas tablas haya, más dos si hay pestañas que copiar. Hay un límite de unas 60 peticiones por minuto.

**Por qué no hay una clase común con `XlsxReportWriter`:** hacen lo mismo, pero de formas muy distintas. POI edita el libro en memoria: borra celdas, amplía el área de la tabla y vuelve a escribir los totales debajo. Con Google hay que pedir a la API que desplace celdas para que ella mantenga fórmulas y referencias. Lo que es igual en los dos es la regla de cuántas filas ocupa una tabla, y eso está en `ReportTable.sheetRows()`. Una clase base obligaría a uno de los dos a implementar métodos que no le sirven, como ya pasó con `BaseReportWriter`.

El nombre de la pestaña va siempre entre comillas simples (`'Lotería'!B3`), y una comilla dentro del nombre se duplica (`quote`). Las letras de columna salen de `CellReference.convertNumToColString` de POI.

### 11.3. Convierte los valores (`toGoogleValue`)

| En el informe          | A Google                                                                                                                     |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `BigDecimal`, `Number` | número (`doubleValue()`). Como texto, Sheets podría leer `"10.50"` como 1050 en una hoja en español.                          |
| `LocalDate`            | texto ISO (`"2026-05-01"`); con `USER_ENTERED` Sheets lo convierte en fecha                                                  |
| `Boolean`              | tal cual (`true`/`false`)                                                                                                    |
| `String`               | con un apóstrofo delante (`'00701`), que Sheets no muestra: así queda como texto. Sin él, `00701` sería 701 y `=...` una fórmula. |
| `null`                 | `""`                                                                                                                         |

### 11.4. Escribe los valores sueltos (`namedValues`)

`Periodo`, `DeudasPendientes` y `Generado` son rangos con nombre en la plantilla, pero **`copyTo` no copia los rangos con nombre**. Como la pestaña del destino es una copia, la celda está en la misma posición: el writer toma el `GridRange` del rango con nombre de la plantilla (`sheetId`, fila y columna), busca el título de esa pestaña y escribe en, por ejemplo, `'Resumen'!B1`. Si falta un rango con nombre en la plantilla, lanza un error.

## Paso 12. Cuándo se sincroniza (`FinanceSheetSync`)

Solo existe con `app.google-sheets.enabled=true`. Sincroniza siempre **el año en curso**, de tres formas:

1. **Tras cada cambio, con espera.**
   - `FinanceChangeListener` es un listener de JPA. Está puesto con `@EntityListeners(FinanceChangeListener.class)` en las entidades que salen en el informe: `Fee`, `Invoice`, `SupplierDebt`, `Supplier`, `BeerBatch`, `BeerConsumption`, `BeerPayment`, `Lottery`, `LotteryBook`, `CashMovement`, `RecordedPayment`, `Member` y `AppConfig` (por `cerveza_precio`).
   - En `@PostPersist`, `@PostUpdate` y `@PostRemove` publica un `FinanceChangedEvent`. Hibernate crea el listener a través de Spring, por eso puede recibir el `ApplicationEventPublisher` en el constructor.
   - `FinanceSheetSync.onFinanceChanged` es un `@TransactionalEventListener`: se ejecuta después del _commit_, así que un cambio que hizo _rollback_ no cuenta. Solo marca `pending = true`.
   - Un `@Scheduled(fixedDelay = 120_000)` mira cada 2 minutos: si `pending.getAndSet(false)` es `true`, sincroniza. Veinte cuotas seguidas son **una** sincronización.
   - Así no hace falta tocar cada service. La pega: los borrados en bloque que no cargan las entidades (`deleteAllByIdInBatch`, que usa `MemberService`) no avisan. Los recoge la sincronización de la noche.
2. **Cada noche** a las 3 (`@Scheduled(cron = "0 0 3 * * *", zone = "Europe/Madrid")`), aunque no haya cambios. `@EnableScheduling` está en `config/SchedulingConfig`.
3. **A mano:** `POST /api/informes/contabilidad/google-sheets` llama a `syncNow()` y devuelve `{ "url": ... }`. El controller recibe `ObjectProvider<FinanceSheetSync>` porque el bean puede no existir: entonces responde **503**. Si Google o la plantilla fallan, **502** con el motivo.

Reglas:

- **`FinanceReportService` ya no tiene `@PreAuthorize`.** Desde un `@Scheduled` no hay usuario autenticado y `build()` fallaba con `AuthenticationCredentialsNotFoundException`. La comprobación de permisos está ahora en `FinanceExportController` (a nivel de clase), con los mismos roles. Si algún día otro controller usa el service, tiene que poner sus propios permisos.
- **Un fallo de Google nunca rompe la petición del usuario.** Las sincronizaciones automáticas van en el hilo del planificador, registran el error con el logger y vuelven a poner `pending = true` para reintentar en el siguiente ciclo. La manual sí devuelve el error, porque quien la lanza quiere saberlo.
- **`syncNow()` es `synchronized`**, para que la manual y la automática no escriban a la vez.
- **Es idempotente:** borra y reescribe los datos, así que repetirla no duplica nada.

## Paso 13. Tests

- **No se llama a Google en los tests:** arrancan con `enabled=false`, así que ni el writer ni `FinanceSheetSync` existen.
- `GoogleSheetsReportWriterTest` (unitario): búsqueda de cabeceras (dos tablas una al lado de otra, pestaña vacía), detección de la fila `Totales`, peticiones para insertar o borrar filas, desplazamiento de una tabla por la de encima, conversión de valores y rangos A1.
- `FinanceSheetSyncTest` (unitario, con un `FinanceReportService` de Mockito y un `ReportSink` falso): sin cambios no escribe; varios cambios son una sincronización; sincroniza el año en curso; si falla, reintenta; la de la noche se ejecuta sin cambios.
- `FinanceChangeListenerTest` (con base de datos): crear, modificar y borrar una cuota o un integrante publica el evento; una entidad que no sale en el informe (`UsefulLink`), no.
- `FinanceExportControllerTest`: el endpoint manual da 503 con la sincronización apagada y 403 sin cargo.
- La prueba con Google de verdad hazla a mano, con una **hoja de destino de pruebas** distinta de la real.

## Paso 14. Ponerlo en marcha

```bash
export GOOGLE_SHEETS_ENABLED=true
export GOOGLE_SHEETS_SPREADSHEET_ID=1AbC...xyz        # destino
export GOOGLE_SHEETS_TEMPLATE_ID=1XyZ...abc           # plantilla
export GOOGLE_SHEETS_CREDENTIALS_FILE=$HOME/.config/pena/google-finanzas.json
./mvnw spring-boot:run
```

Errores típicos:

- **403** al leer o escribir: la hoja no está compartida con el email de la cuenta de servicio (la plantilla como lector, el destino como editor).
- **404**: el ID está mal copiado.
- **400 `FAILED_PRECONDITION` / "es un archivo de Excel subido a Drive"**: el ID es de un `.xlsx`, no de una hoja de Google (paso 8).
- **"La plantilla de Google no tiene la tabla…"**: las cabeceras de la plantilla de Google no coinciden con las de `ReportTable.headers()`.

Mientras el backend solo corra en tu ordenador, la hoja solo se actualiza cuando está arrancado. Al desplegarlo, el JSON se sube como _secreto_ del servidor, nunca dentro de la imagen ni del repo.

## Paso 15. Privacidad

- La hoja tiene nombres de integrantes con lo que deben y lo que han pagado. Comparte la carpeta **solo con la junta**.
- Si alguien deja la junta, quítale el acceso. La hoja sigue funcionando porque la cuenta de servicio tiene su propio permiso.
- No pongas en la hoja datos que no hagan falta para las cuentas (teléfonos, fechas de nacimiento, el `contacto` de los talonarios externos…).

---

## Lista de comprobación

**Parte 1: Excel**

- [x] Modelo (`ReportTable`, `ReportSheet`, `FinanceReport`) y una clase por hoja en `sheet/`
- [x] Plantilla `plantilla-contabilidad.xlsx` y `XlsxReportWriter`
- [x] `GET /api/informes/contabilidad` y `API.md`

**Parte 2: Google Sheets**

- [ ] Proyecto en Google Cloud, Sheets API habilitada y cuenta de servicio con su clave JSON fuera del repo
- [ ] Plantilla en Google revisada (fila de muestra, `Totales` debajo, rangos de totales desde la cabecera, cabeceras exactas, rangos con nombre), compartida como lector
- [ ] Hoja de destino compartida como editor
- [x] Dependencias de Google en el `pom.xml`
- [x] `app.google-sheets.*` en `application.properties` (apagado por defecto)
- [x] `GoogleSheetsReportWriter`: cliente, `@ConditionalOnProperty`, copia de pestañas (con Resumen), tablas con los totales debajo, conversión de valores y `namedValues`
- [x] `@PreAuthorize` movido de `FinanceReportService` a `FinanceExportController`
- [x] `FinanceChangeListener` en las entidades del informe y `FinanceChangedEvent`
- [x] `FinanceSheetSync`: `@EnableScheduling`, programado cada noche, con espera tras cambios
- [x] `POST /api/informes/contabilidad/google-sheets` y `API.md`
- [x] Tests (conversión, búsqueda de cabeceras, sync con destino falso, listener, endpoint)
- [ ] Prueba manual con una hoja de pruebas
- [x] Botón "Google Sheets" en Contabilidad (`BotonSincronizarGoogle`, `api.informes.sincronizarGoogleSheets`)
