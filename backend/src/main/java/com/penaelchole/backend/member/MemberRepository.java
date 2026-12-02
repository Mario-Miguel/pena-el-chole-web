package com.penaelchole.backend.member;

import java.util.List;

import com.penaelchole.backend.common.BaseRepository;

public interface MemberRepository extends BaseRepository<Member> {

    // Para enlazar con un integrante lo que el frontend guarda por nombre
    List<Member> findByNameIgnoreCase(String name);
}
