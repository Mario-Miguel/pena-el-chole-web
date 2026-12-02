package com.penaelchole.backend.common;

import java.beans.PropertyDescriptor;
import java.lang.reflect.Field;
import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;
import java.lang.reflect.Modifier;
import java.lang.reflect.Type;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.beans.BeanUtils;
import org.springframework.stereotype.Component;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validator;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * Aplica un PATCH (JSON con claves en español) a una entidad, sin escribir un
 * applyChanges a mano para cada una.
 *
 * Para cada campo de la entidad con @ApiName:
 * 1. Si la clave no viene en el JSON, no se toca.
 * 2. Se convierte el valor JSON al tipo del campo (String, BigDecimal,
 * LocalDate, List<...>...). JSON null -> null.
 * 3. Si el campo es @ReadOnly y el valor cambia -> 400.
 * 4. Se comprueban las anotaciones de Bean Validation del campo (@NotBlank,
 * @PositiveOrZero, @Pattern...) -> 400 con el mensaje de la anotación.
 * 5. Se llama al setter, que puede tener sus propias reglas (normalizar "",
 * copiar listas...). Una IllegalArgumentException del setter también es 400.
 *
 * Primero se convierte y valida todo y después se asigna, así un error en un
 * campo no deja la entidad cambiada a medias.
 *
 * Los campos sin @ApiName (id, created_date... de BaseEntity) nunca se pueden
 * cambiar por PATCH.
 */
@Component
public class PatchApplier {

    private final ObjectMapper mapper;
    private final Validator validator;
    private final Map<Class<?>, List<PatchableField>> cache = new ConcurrentHashMap<>();

    public PatchApplier(ObjectMapper mapper, Validator validator) {
        this.mapper = mapper;
        this.validator = validator;
    }

    public <E> E apply(E entity, JsonNode changes) {
        if (changes == null || !changes.isObject()) {
            throw new IllegalArgumentException("El cuerpo del PATCH debe ser un objeto JSON");
        }

        @SuppressWarnings("unchecked")
        Class<E> type = (Class<E>) entity.getClass();

        // 1-4: convertir y validar todo antes de tocar nada
        List<Runnable> assignments = new ArrayList<>();
        for (PatchableField f : fieldsOf(type)) {
            if (!changes.has(f.apiName())) {
                continue;
            }
            Object value = convert(type, changes.get(f.apiName()), f);

            if (f.readOnly()) {
                if (!sameValue(f.read(entity), value)) {
                    throw new IllegalArgumentException("El campo " + f.apiName() + " no se puede modificar");
                }
                continue;
            }

            Set<ConstraintViolation<E>> violations = validator.validateValue(type, f.name(), value);
            if (!violations.isEmpty()) {
                throw new IllegalArgumentException(firstMessage(violations));
            }
            assignments.add(() -> f.write(entity, value));
        }

        // 5: asignar con los setters
        assignments.forEach(Runnable::run);
        return entity;
    }

    private <E> Object convert(Class<E> type, JsonNode node, PatchableField patchableField) {
        if (node == null || node.isNull()) {
            if (patchableField.primitive()) {
                // Si el campo tiene @NotNull(message = ...), se usa ese mensaje
                Set<ConstraintViolation<E>> violations = validator.validateValue(type, patchableField.name(), null);
                throw new IllegalArgumentException(violations.isEmpty()
                        ? "El campo " + patchableField.apiName() + " no puede ser null"
                        : firstMessage(violations));
            }
            return null;
        }
        // LocalDate: acepta "2026-03-01", fecha con hora y "" (= null)
        if (patchableField.field().getType() == LocalDate.class) {
            if (!node.isString()) {
                throw new IllegalArgumentException("Valor no válido para " + patchableField.apiName());
            }
            return Dates.parseDay(node.asString());
        }
        try {
            return mapper.readerFor(mapper.constructType(patchableField.genericType())).readValue(node);
        } catch (JacksonException e) {
            throw new IllegalArgumentException("Valor no válido para " + patchableField.apiName());
        }
    }

    private static boolean sameValue(Object current, Object next) {
        if (current instanceof BigDecimal a && next instanceof BigDecimal b) {
            return a.compareTo(b) == 0;
        }
        return Objects.equals(current, next);
    }

    private static String firstMessage(Set<? extends ConstraintViolation<?>> violations) {
        return violations.stream().map(ConstraintViolation::getMessage).sorted().findFirst().orElseThrow();
    }

    private List<PatchableField> fieldsOf(Class<?> entity) {
        return cache.computeIfAbsent(entity, PatchApplier::scan);
    }

    // Se hace una vez por clase. Si un campo editable no tiene setter es un
    // error de programación: mejor que salte la primera vez que se usa.
    private static List<PatchableField> scan(Class<?> entity) {
        List<PatchableField> fields = new ArrayList<>();
        for (Class<?> tmpEntity = entity; tmpEntity != null
                && tmpEntity != Object.class; tmpEntity = tmpEntity.getSuperclass()) {
            for (Field field : tmpEntity.getDeclaredFields()) {
                ApiName apiName = field.getAnnotation(ApiName.class);
                if (apiName == null || Modifier.isStatic(field.getModifiers())) {
                    continue;
                }
                boolean readOnly = field.isAnnotationPresent(ReadOnly.class);
                PropertyDescriptor descriptor = BeanUtils.getPropertyDescriptor(entity, field.getName());
                Method setter = descriptor == null ? null : descriptor.getWriteMethod();
                if (setter == null && !readOnly) {
                    throw new IllegalStateException(entity.getSimpleName() + "." + field.getName()
                            + " tiene @ApiName pero no tiene setter (¿falta @ReadOnly?)");
                }
                field.setAccessible(true);
                fields.add(new PatchableField(field, apiName.value(), readOnly, setter));
            }
        }
        return List.copyOf(fields);
    }

    private record PatchableField(Field field, String apiName, boolean readOnly, Method setter) {

        String name() {
            return field.getName();
        }

        Type genericType() {
            return field.getGenericType();
        }

        boolean primitive() {
            return field.getType().isPrimitive();
        }

        Object read(Object entity) {
            try {
                return field.get(entity);
            } catch (IllegalAccessException e) {
                throw new IllegalStateException(e);
            }
        }

        void write(Object entity, Object value) {
            try {
                setter.invoke(entity, value);
            } catch (InvocationTargetException e) {
                // Las reglas propias del setter (p. ej. IllegalArgumentException) salen tal
                // cual
                if (e.getCause() instanceof RuntimeException re) {
                    throw re;
                }
                throw new IllegalStateException(e.getCause());
            } catch (IllegalAccessException e) {
                throw new IllegalStateException(e);
            }
        }
    }
}
