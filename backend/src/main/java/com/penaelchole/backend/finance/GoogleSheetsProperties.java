package com.penaelchole.backend.finance;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.google-sheets")
public record GoogleSheetsProperties(
                boolean enabled,
                String spreadsheetId,
                String templateSpreadsheetId,
                String credentialsFile) {
}
