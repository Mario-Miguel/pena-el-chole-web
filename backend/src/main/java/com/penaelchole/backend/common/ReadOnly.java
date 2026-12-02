package com.penaelchole.backend.common;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * El campo se fija al crear y no se puede cambiar con PATCH. PatchApplier
 * acepta que venga en el JSON con el mismo valor (el frontend a veces manda
 * el objeto entero), pero si el valor es distinto responde 400.
 */
@Retention(RetentionPolicy.RUNTIME)
@Target(ElementType.FIELD)
public @interface ReadOnly {
}
