package com.penaelchole.backend.recordedpayment;

import java.util.List;
import java.util.Optional;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.penaelchole.backend.common.BaseEntityService;
import com.penaelchole.backend.common.Filters;
import com.penaelchole.backend.common.ListQuery;
import com.penaelchole.backend.common.PatchApplier;
import com.penaelchole.backend.common.ResourceNotFoundException;
import com.penaelchole.backend.member.Member;
import com.penaelchole.backend.member.MemberRepository;

import tools.jackson.databind.JsonNode;

/**
 * Leer: cualquier usuario (Cuentas, Contabilidad, paneles de cargos).
 * Gestionar: presidente, vicepresidente, admin (ROLE_ADMIN) y el tesorero,
 * como puedePagar en CuentasPanelFixed.jsx. Las operaciones masivas (copia de
 * seguridad) son solo para ROLE_ADMIN.
 *
 * Enlace con los integrantes:
 * - Quién paga: integrante_id si viene; si no, el integrante con ese nombre
 * (si hay exactamente uno). Si no hay ninguno es alguien de fuera de la peña
 * y se queda sin integrante.
 * - Quién lo apunta: el usuario del token, no lo que mande el frontend.
 */
@Service
@PreAuthorize("hasAnyRole('ADMIN', 'TESORERO')")
public class RecordedPaymentService implements BaseEntityService<RecordedPaymentRequest, RecordedPaymentResponse> {

    private static final String ADMIN_NAME = "Admin";

    private final RecordedPaymentRepository repository;
    private final MemberRepository memberRepository;
    private final PatchApplier patchApplier;

    public RecordedPaymentService(RecordedPaymentRepository repository, MemberRepository memberRepository,
            PatchApplier patchApplier) {
        this.repository = repository;
        this.memberRepository = memberRepository;
        this.patchApplier = patchApplier;
    }

    @Override
    @Transactional(readOnly = true)
    @PreAuthorize("isAuthenticated()")
    public List<RecordedPaymentResponse> list(ListQuery query) {
        return repository
                .findAll(Filters.<RecordedPayment>byEquality(query.filters()),
                        query.toPageable(RecordedPayment.class))
                .map(RecordedPaymentResponse::from).toList();
    }

    @Override
    @Transactional(readOnly = true)
    @PreAuthorize("isAuthenticated()")
    public RecordedPaymentResponse get(String id) {
        return RecordedPaymentResponse.from(find(id));
    }

    @Override
    @Transactional
    public RecordedPaymentResponse insert(RecordedPaymentRequest request) {
        Optional<Member> recorder = Optional.ofNullable(currentUserId()).flatMap(memberRepository::findById);
        String recordedBy = recorder.map(Member::getName).orElse(ADMIN_NAME);
        String recordedById = recorder.map(Member::getId).orElse(null);
        return RecordedPaymentResponse.from(repository.saveAndFlush(toEntity(request, recordedBy, recordedById)));
    }

    // Restaurar una copia: quien lo apuntó viene en los datos (por nombre)
    @Override
    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public List<RecordedPaymentResponse> bulkInsert(List<RecordedPaymentRequest> request) {
        List<RecordedPayment> payments = request.stream()
                .map(r -> toEntity(r, r.recordedBy(), memberByName(r.recordedBy()).map(Member::getId).orElse(null)))
                .toList();
        return repository.saveAllAndFlush(payments).stream().map(RecordedPaymentResponse::from).toList();
    }

    // El frontend no modifica pagos; solo se puede corregir el importe
    @Override
    @Transactional
    public RecordedPaymentResponse update(String id, JsonNode changes) {
        RecordedPayment payment = find(id);
        patchApplier.apply(payment, changes);
        return RecordedPaymentResponse.from(payment);
    }

    @Override
    @Transactional
    public void delete(String id) {
        repository.deleteById(id);
    }

    @Override
    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public void bulkDelete(List<String> ids) {
        repository.deleteAllById(ids);
    }

    private RecordedPayment toEntity(RecordedPaymentRequest request, String recordedBy, String recordedById) {
        String person = request.person();
        String memberId = blankToNull(request.memberId());
        if (memberId != null) {
            // Si el integrante no existe, la clave foránea da 409 al guardar
            Optional<Member> member = memberRepository.findById(memberId);
            if (blankToNull(person) == null && member.isPresent()) {
                person = member.get().getName();
            }
        } else {
            memberId = memberByName(person).map(Member::getId).orElse(null);
        }
        return new RecordedPayment(request.amount(), person, memberId, recordedBy, recordedById);
    }

    /** El integrante con ese nombre, solo si hay exactamente uno. */
    private Optional<Member> memberByName(String name) {
        if (blankToNull(name) == null) {
            return Optional.empty();
        }
        List<Member> members = memberRepository.findByNameIgnoreCase(name.strip());
        return members.size() == 1 ? Optional.of(members.get(0)) : Optional.empty();
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value;
    }

    // El "sub" del token es el id del integrante (ver TokenService)
    private static String currentUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth == null ? null : auth.getName();
    }

    private RecordedPayment find(String id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Pago no encontrado"));
    }
}
