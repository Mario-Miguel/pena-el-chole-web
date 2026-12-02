package com.penaelchole.backend.recordedpayment;

import java.math.BigDecimal;

import com.fasterxml.jackson.annotation.JsonProperty;

// CuentasPanelFixed y CuentasExternasPanel mandan { persona, importe,
// registrado_por }. integrante_id es opcional: si no viene, se busca el
// integrante por el nombre. registrado_por_id no se acepta: sale del token.
// Las reglas están en RecordedPayment.
public record RecordedPaymentRequest(
        @JsonProperty("importe") BigDecimal amount,
        @JsonProperty("persona") String person,
        @JsonProperty("integrante_id") String memberId,
        @JsonProperty("registrado_por") String recordedBy) {
}
