package com.penaelchole.backend.notification;

import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import com.penaelchole.backend.common.ApiName;
import com.penaelchole.backend.common.BaseEntity;
import com.penaelchole.backend.common.NotFilterable;
import com.penaelchole.backend.common.ReadOnly;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;

/**
 * Notificación para los integrantes. Una vez publicada, título, tipo, mensaje
 * y fecha de publicación no cambian (@ReadOnly): con PATCH solo se marca como
 * leída (leida_por) o se archiva.
 */
@Entity
public class Notification extends BaseEntity {

    @ApiName("archivada")
    @Column(nullable = false)
    private boolean archived;

    @ApiName("fecha_archivo")
    private Instant archiveDate;

    @ApiName("fecha_publicacion")
    @ReadOnly
    @Column(nullable = false)
    private Instant publishDate;

    @ApiName("leida_por")
    @NotFilterable
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb")
    private List<String> readBy;

    @ApiName("mensaje")
    @ReadOnly
    private String message;

    @ApiName("tipo")
    @ReadOnly
    @Column(nullable = false)
    private String type;

    @ApiName("titulo")
    @ReadOnly
    @Column(nullable = false)
    private String title;

    protected Notification() {
    }

    public Notification(
            boolean archived,
            Instant archiveDate,
            Instant publishDate,
            List<String> readBy,
            String message,
            String type,
            String title) {
        this.archived = archived;
        this.archiveDate = archiveDate;
        this.publishDate = publishDate;
        setReadBy(readBy);
        this.message = message;
        this.type = type;
        this.title = title;
    }

    public boolean getArchived() {
        return archived;
    }

    public void setArchived(boolean archived) {
        this.archived = archived;
    }

    public Instant getArchiveDate() {
        return archiveDate;
    }

    public void setArchiveDate(Instant archiveDate) {
        this.archiveDate = archiveDate;
    }

    public Instant getPublishDate() {
        return publishDate;
    }

    public List<String> getReadBy() {
        return List.copyOf(readBy);
    }

    // null = nadie la ha leído; los ids repetidos se quitan manteniendo el orden
    public void setReadBy(List<String> readBy) {
        this.readBy = readBy == null ? new ArrayList<>() : new ArrayList<>(new LinkedHashSet<>(readBy));
    }

    public String getMessage() {
        return message;
    }

    public String getType() {
        return type;
    }

    public String getTitle() {
        return title;
    }
}
