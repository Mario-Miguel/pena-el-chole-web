package com.penaelchole.backend.appconfig;

import com.penaelchole.backend.common.ApiName;
import com.penaelchole.backend.common.BaseEntity;
import com.penaelchole.backend.common.ReadOnly;
import com.penaelchole.backend.finance.FinanceChangeListener;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EntityListeners;
import jakarta.validation.constraints.NotBlank;

/**
 * Ajuste global de la app (clave/valor). La clave se fija al crear y no se
 * puede cambiar; el valor no puede quedar vacío.
 */
@Entity
@EntityListeners(FinanceChangeListener.class)
public class AppConfig extends BaseEntity {

    @ApiName("clave")
    @Column(nullable = false)
    @ReadOnly
    private String key;

    @ApiName("valor")
    @Column(nullable = false)
    @NotBlank(message = "El valor no puede estar vacío")
    private String value;

    protected AppConfig() {
    }

    public AppConfig(String key, String value) {
        this.key = key;
        this.value = value;
    }

    public String getValue() {
        return value;
    }

    public void setValue(String value) {
        this.value = value;
    }

    public String getKey() {
        return key;
    }

}
