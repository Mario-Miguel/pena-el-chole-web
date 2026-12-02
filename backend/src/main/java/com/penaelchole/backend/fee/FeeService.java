package com.penaelchole.backend.fee;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.TextStyle;
import java.util.List;
import java.util.Locale;
import java.util.Objects;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.penaelchole.backend.appconfig.AppConfig;
import com.penaelchole.backend.appconfig.AppConfigRepository;
import com.penaelchole.backend.common.BaseEntityService;
import com.penaelchole.backend.common.Dates;
import com.penaelchole.backend.common.Filters;
import com.penaelchole.backend.common.ListQuery;
import com.penaelchole.backend.common.PatchApplier;
import com.penaelchole.backend.common.ResourceNotFoundException;
import com.penaelchole.backend.member.Member;
import com.penaelchole.backend.member.MemberRepository;

import tools.jackson.databind.JsonNode;

/**
 * Leer: cualquier usuario (cada uno ve sus cuotas en Perfil y Finanzas).
 * Gestionar: presidente, vicepresidente, admin (ROLE_ADMIN, como
 * puedeConfigurar en el frontend) y el tesorero.
 *
 * Además, cualquier integrante puede apuntarse como pagado un mes
 * (POST con "mes") y quitar los meses que se apuntó él mismo (DELETE). En ese
 * caso el importe es siempre la cuota mensual de AppConfig, no el que mande.
 */
@Service
public class FeeService implements BaseEntityService<FeeRequest, FeeResponse> {

    /** Clave de AppConfig con la cuota mensual (en euros, p. ej. "10"). */
    public static final String MONTHLY_FEE_KEY = "cuota_importe";

    private static final Locale ES = Locale.forLanguageTag("es");

    private final FeeRepository repository;
    private final AppConfigRepository appConfigRepository;
    private final MemberRepository memberRepository;
    private final PatchApplier patchApplier;

    public FeeService(FeeRepository repository, AppConfigRepository appConfigRepository,
            MemberRepository memberRepository, PatchApplier patchApplier) {
        this.repository = repository;
        this.appConfigRepository = appConfigRepository;
        this.memberRepository = memberRepository;
        this.patchApplier = patchApplier;
    }

    @Override
    @Transactional(readOnly = true)
    @PreAuthorize("isAuthenticated()")
    public List<FeeResponse> list(ListQuery query) {
        return repository
                .findAll(Filters.<Fee>byEquality(query.filters()), query.toPageable(Fee.class))
                .map(FeeResponse::from).toList();
    }

    @Override
    @Transactional(readOnly = true)
    @PreAuthorize("isAuthenticated()")
    public FeeResponse get(String id) {
        return FeeResponse.from(find(id));
    }

    @Override
    @Transactional
    @PreAuthorize("isAuthenticated()")
    public FeeResponse insert(FeeRequest request) {
        Fee fee = isManager() ? toEntity(request) : ownMonthPaid(request);
        return FeeResponse.from(repository.saveAndFlush(fee));
    }

    @Override
    @Transactional
    @PreAuthorize("hasAnyRole('ADMIN', 'TESORERO')")
    public List<FeeResponse> bulkInsert(List<FeeRequest> request) {
        List<Fee> fees = request.stream().map(FeeService::toEntity).toList();
        return repository.saveAllAndFlush(fees).stream().map(FeeResponse::from).toList();
    }

    @Override
    @Transactional
    @PreAuthorize("hasAnyRole('ADMIN', 'TESORERO')")
    public FeeResponse update(String id, JsonNode changes) {
        Fee fee = find(id);
        patchApplier.apply(fee, changes);
        return FeeResponse.from(fee);
    }

    @Override
    @Transactional
    @PreAuthorize("isAuthenticated()")
    public void delete(String id) {
        if (!isManager()) {
            Fee fee = find(id);
            String me = currentUserId();
            boolean ownMonth = fee.getMonth() != null
                    && Objects.equals(fee.getMemberId(), me)
                    && Objects.equals(fee.getCreatedById(), me);
            if (!ownMonth) {
                throw new AccessDeniedException("Solo puedes quitar los meses que has marcado tú");
            }
        }
        repository.deleteById(id);
    }

    @Override
    @Transactional
    @PreAuthorize("hasAnyRole('ADMIN', 'TESORERO')")
    public void bulkDelete(List<String> ids) {
        repository.deleteAllById(ids);
    }

    /**
     * Un integrante marca un mes como pagado: solo para sí mismo y con la cuota
     * mensual.
     */
    private Fee ownMonthPaid(FeeRequest request) {
        String me = currentUserId();
        if (!Objects.equals(request.memberId(), me)) {
            throw new AccessDeniedException("Solo puedes marcar tus propias cuotas");
        }
        if (request.month() == null || request.month().isBlank()) {
            throw new AccessDeniedException("Solo puedes marcar meses de la cuota mensual");
        }
        String name = memberRepository.findById(me).map(Member::getName).orElse(request.memberName());
        // El constructor valida el formato del mes antes de usarlo en el concepto
        Fee fee = new Fee(me, name, "Cuota", monthlyFee(), true, LocalDate.now(), request.month());
        fee.setConcept(monthConcept(fee.getMonth()));
        return fee;
    }

    private BigDecimal monthlyFee() {
        return appConfigRepository.findByKey(MONTHLY_FEE_KEY)
                .map(AppConfig::getValue)
                .map(FeeService::parseAmount)
                .orElseThrow(() -> new IllegalArgumentException("No está configurada la cuota mensual"));
    }

    private static BigDecimal parseAmount(String value) {
        try {
            return new BigDecimal(value.strip().replace(',', '.'));
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("La cuota mensual configurada no es un número: " + value);
        }
    }

    /** "2026-05" -> "Cuota Mayo 2026" (como las cuotas que ya había). */
    static String monthConcept(String month) {
        YearMonth ym = YearMonth.parse(month);
        String name = ym.getMonth().getDisplayName(TextStyle.FULL, ES);
        return "Cuota " + name.substring(0, 1).toUpperCase(ES) + name.substring(1) + " " + ym.getYear();
    }

    private static boolean isManager() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth != null && auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN") || a.getAuthority().equals("ROLE_TESORERO"));
    }

    // El "sub" del token es el id del integrante (ver TokenService)
    private static String currentUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth == null ? null : auth.getName();
    }

    private Fee find(String id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Cuota no encontrada"));
    }

    private static Fee toEntity(FeeRequest request) {
        return new Fee(
                request.memberId(),
                request.memberName(),
                request.concept(),
                request.amount(),
                Boolean.TRUE.equals(request.paid()),
                Dates.parseDay(request.paymentDate()),
                request.month());
    }
}
