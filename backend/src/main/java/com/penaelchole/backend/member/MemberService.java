package com.penaelchole.backend.member;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.penaelchole.backend.common.BaseEntityService;
import com.penaelchole.backend.common.Filters;
import com.penaelchole.backend.common.ListQuery;
import com.penaelchole.backend.common.PatchApplier;
import com.penaelchole.backend.common.ResourceNotFoundException;

import tools.jackson.databind.JsonNode;

/**
 * Lógica de negocio de los miembros. El controller solo traduce HTTP <->
 * llamadas a este servicio.
 */
@Service
public class MemberService
        implements BaseEntityService<MemberRequest, MemberResponse> {

    private final MemberRepository repository;
    private final PatchApplier patchApplier;

    // Inyección por constructor: Spring pasa las dependencias automáticamente
    public MemberService(MemberRepository repository, PatchApplier patchApplier) {
        this.repository = repository;
        this.patchApplier = patchApplier;
    }

    @Override
    @Transactional(readOnly = true)
    public List<MemberResponse> list(ListQuery query) {
        return repository.findAll(Filters.<Member>byEquality(query.filters()),
                query.toPageable(Member.class))
                .map(MemberResponse::from)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public MemberResponse get(String id) {
        Member member = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Integrante no encontrado"));
        return MemberResponse.from(member);
    }

    @Override
    @Transactional
    public MemberResponse insert(MemberRequest request) {
        Member member = MemberService.toEntity(request);
        return MemberResponse.from(repository.saveAndFlush(member));
    }

    @Override
    @Transactional
    public List<MemberResponse> bulkInsert(List<MemberRequest> request) {
        List<Member> members = request.stream().map(MemberService::toEntity).toList();
        return repository.saveAllAndFlush(members).stream().map(MemberResponse::from).toList();
    }

    @Override
    @Transactional
    public MemberResponse update(String id, JsonNode changes) {
        Member member = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Integrante no encontrado"));
        patchApplier.apply(member, changes);
        return MemberResponse.from(member);
    }

    @Override
    @Transactional
    public void delete(String id) {
        repository.deleteById(id);
    }

    @Override
    @Transactional
    public void bulkDelete(List<String> ids) {
        repository.deleteAllByIdInBatch(ids);
    }

    private static Member toEntity(MemberRequest r) {
        Member m = new Member(r.name(), r.category(), r.role());
        m.setBirthDate(r.birthDate());
        return m;
    }
}
