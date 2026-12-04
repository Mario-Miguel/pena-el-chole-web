package com.penaelchole.backend.finance;

import org.springframework.context.ApplicationEventPublisher;

import jakarta.persistence.PostPersist;
import jakarta.persistence.PostRemove;
import jakarta.persistence.PostUpdate;

/**
 * Listener de JPA para las entidades que salen en el informe de contabilidad
 * (se añade con @EntityListeners en cada una). Al guardar o borrar una,
 * publica un FinanceChangedEvent para que FinanceSheetSync sincronice la hoja
 * de Google. Si la sincronización está apagada nadie lo escucha.
 *
 * Hibernate lo crea a través de Spring (Spring Boot le pasa su
 * BeanContainer), por eso puede recibir dependencias en el constructor.
 *
 * Los borrados en bloque que no cargan las entidades (deleteAllByIdInBatch,
 * consultas @Modifying) no pasan por aquí: los recoge la sincronización de
 * cada noche.
 */
public class FinanceChangeListener {

    private final ApplicationEventPublisher publisher;

    public FinanceChangeListener(ApplicationEventPublisher publisher) {
        this.publisher = publisher;
    }

    @PostPersist
    @PostUpdate
    @PostRemove
    void changed(Object entity) {
        publisher.publishEvent(new FinanceChangedEvent());
    }
}
