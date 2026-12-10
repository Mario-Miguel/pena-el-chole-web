package com.penaelchole.backend.account;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.Query;

import com.penaelchole.backend.auth.UsersResponse;
import com.penaelchole.backend.auth.google.MemberBasicData;
import com.penaelchole.backend.common.BaseRepository;

public interface UserAccountRepository extends BaseRepository<UserAccount> {
  Optional<UserAccount> findByUsernameIgnoreCase(String username);

  Optional<UserAccount> findByMemberId(String memberId);

  Optional<UserAccount> findByGoogleSub(String googleSub);

  @Query("""
      select new com.penaelchole.backend.auth.UsersResponse(m.id, m.name, a.username)
      from UserAccount a, Member m
      where m.id = a.memberId
        and a.disabled = false
        and (m.category is null or m.category <> 'patitas')
      order by m.name
      """)
  List<UsersResponse> findLoginUsers();

  @Query("""
      select new com.penaelchole.backend.auth.google.MemberBasicData(m.id, m.name)
      from Member m left join UserAccount a on a.memberId = m.id
      where (m.category is null or m.category <> 'patitas')
        and (a is null or (a.disabled = false and a.googleSub is null))
      order by m.name
      """)
  List<MemberBasicData> findGoogleAvailableLoginUsers();

}
