package com.penaelchole.backend.auth;

import org.springframework.stereotype.Component;

import com.penaelchole.backend.account.UserAccount;
import com.penaelchole.backend.member.Member;
import com.penaelchole.backend.member.MemberRepository;

@Component
public class SessionService {

    public static UserSession toSession(UserAccount account, MemberRepository memberRepository) {
        Member member = memberRepository.findById(account.getMemberId()).orElseThrow(InvalidCredentialsException::new);
        return new UserSession(
                member.getId(),
                member.getName(),
                member.getRole(),
                account.getAvatarUrl(),
                false,
                account.getGoogleEmail());
    }
}
