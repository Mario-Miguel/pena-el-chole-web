package com.penaelchole.backend.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

/** Activa los métodos @Scheduled (p. ej. la sincronización con Google Sheets). */
@Configuration
@EnableScheduling
public class SchedulingConfig {
}
