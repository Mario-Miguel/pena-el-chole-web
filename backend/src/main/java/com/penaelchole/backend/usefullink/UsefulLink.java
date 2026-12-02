package com.penaelchole.backend.usefullink;

import com.penaelchole.backend.common.ApiName;
import com.penaelchole.backend.common.BaseEntity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.validation.constraints.NotBlank;

/**
 * Enlace de la página Enlaces. "folder" es la carpeta (texto libre, p. ej. "General").
 *
 * Las reglas de los campos están en las anotaciones (@NotBlank...): las usa
 * PatchApplier en los PATCH y Hibernate las vuelve a comprobar antes de
 * guardar, así que no hace falta un applyChanges.
 */
@Entity
public class UsefulLink extends BaseEntity {

    @Column(nullable = false)
    @ApiName("titulo")
    @NotBlank(message = "El título no puede estar vacío")
    private String title;

    @Column(nullable = false)
    @ApiName("url")
    @NotBlank(message = "La URL no puede estar vacía")
    private String url;

    @ApiName("descripcion")
    private String description;

    @ApiName("carpeta")
    private String folder;

    @ApiName("icono")
    private String icon;

    protected UsefulLink() {
    }

    public UsefulLink(String title, String url, String description, String folder, String icon) {
        this.title = title;
        this.url = url;
        this.description = description;
        this.folder = folder;
        this.icon = icon;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getUrl() {
        return url;
    }

    public void setUrl(String url) {
        this.url = url;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getFolder() {
        return folder;
    }

    public void setFolder(String folder) {
        this.folder = folder;
    }

    public String getIcon() {
        return icon;
    }

    public void setIcon(String icon) {
        this.icon = icon;
    }
}
