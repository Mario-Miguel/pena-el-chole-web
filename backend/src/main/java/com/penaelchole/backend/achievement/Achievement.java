package com.penaelchole.backend.achievement;

import com.penaelchole.backend.common.ApiName;
import com.penaelchole.backend.common.BaseEntity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.validation.constraints.NotBlank;

/**
 * Logro de gamificación. Las reglas de los campos están en las anotaciones:
 * las usa PatchApplier en los PATCH y Hibernate antes de guardar.
 */
@Entity
public class Achievement extends BaseEntity {

    @Column(nullable = false)
    @ApiName("activo")
    private boolean active;

    @ApiName("categoria")
    private String category;

    @ApiName("descripcion")
    private String description;

    @ApiName("icono")
    private String icon;

    @ApiName("nombre")
    @NotBlank(message = "El nombre no puede estar vacío")
    private String name;

    @ApiName("puntos")
    private int points;

    @ApiName("umbral")
    private int threshold;

    protected Achievement() {
    }

    public Achievement(
            boolean active,
            String category,
            String description,
            String icon,
            String name,
            int points,
            int threshold) {
        this.active = active;
        this.category = category;
        this.description = description;
        this.icon = icon;
        this.name = name;
        this.points = points;
        this.threshold = threshold;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getIcon() {
        return icon;
    }

    public void setIcon(String icon) {
        this.icon = icon;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public int getPoints() {
        return points;
    }

    public void setPoints(int points) {
        this.points = points;
    }

    public int getThreshold() {
        return threshold;
    }

    public void setThreshold(int threshold) {
        this.threshold = threshold;
    }
}
