package com.penaelchole.backend.member;

import java.time.LocalDate;

import com.penaelchole.backend.common.ApiName;
import com.penaelchole.backend.common.BaseEntity;
import com.penaelchole.backend.finance.FinanceChangeListener;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EntityListeners;
import jakarta.validation.constraints.NotBlank;

/**
 * Miembro de la peña. Se mapea a la tabla "member"
 * (V2__rename_integrante_to_member.sql).
 * Spring Boot traduce los nombres camelCase a snake_case: birthDate ->
 * birth_date.
 * 
 * @ApiName indica el nombre que usa el frontend en filtros, sort y PATCH.
 * Las reglas de los campos están en las anotaciones (@NotBlank): las usa
 * PatchApplier en los PATCH y Hibernate antes de guardar.
 */
@Entity
@EntityListeners(FinanceChangeListener.class)
public class Member extends BaseEntity {

    @ApiName("nombre")
    @Column(nullable = false)
    @NotBlank(message = "El nombre no puede estar vacío")
    private String name;

    /** cargos, socios, contribuyentes, socios_honorificos, patitas, especial... */
    @ApiName("categoria")
    private String category;

    /**
     * presidente, vicepresidente, tesorero, secretario, vocal... (solo si category
     * = cargos)
     */
    @ApiName("cargo")
    private String role;

    @ApiName("fecha_nacimiento")
    private LocalDate birthDate;

    // JPA necesita un constructor sin argumentos
    protected Member() {
    }

    public Member(String name, String category, String role) {
        this.name = name;
        this.category = category;
        this.role = role;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public LocalDate getBirthDate() {
        return birthDate;
    }

    public void setBirthDate(LocalDate birthDate) {
        this.birthDate = birthDate;
    }
}
