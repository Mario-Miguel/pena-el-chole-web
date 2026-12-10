package com.penaelchole.backend.auth;

import java.util.List;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.penaelchole.backend.account.UserAccount;
import com.penaelchole.backend.account.UserAccountRepository;
import com.penaelchole.backend.member.MemberRepository;

@Service
public class AuthService {

    private final PasswordEncoder passwordEncoder;
    private final UserAccountRepository userAccountRepository;
    private final MemberRepository memberRepository;
    private final TokenService tokenService;
    private final AdminProperties adminProperties;

    public AuthService(
            PasswordEncoder passwordEncoder,
            UserAccountRepository userAccountRepository,
            MemberRepository memberRepository,
            TokenService tokenService,
            AdminProperties adminProperties) {
        this.passwordEncoder = passwordEncoder;
        this.userAccountRepository = userAccountRepository;
        this.memberRepository = memberRepository;
        this.tokenService = tokenService;
        this.adminProperties = adminProperties;
    }

    public LoginResponse login(LoginRequest request) {
        UserSession session = UserAccount.ADMIN_USERNAME.equals(request.username()) ? loginAdmin(request.password())
                : loginAccount(request);
        return new LoginResponse(tokenService.createToken(session), session);
    }

    private UserSession loginAccount(LoginRequest request) {
        UserAccount account = userAccountRepository.findByUsernameIgnoreCase(request.username())
                .orElseThrow(InvalidCredentialsException::new);
        if (account.isDisabled() || !passwordEncoder.matches(request.password(), account.getPasswordHash()))
            throw new InvalidCredentialsException();
        UserSession session = SessionService.toSession(account, memberRepository);
        return session;
    }

    private UserSession loginAdmin(String password) {
        String hash = adminProperties.passwordHash();
        if (hash == null || hash.isBlank() || !passwordEncoder.matches(password, hash))
            throw new InvalidCredentialsException();
        return adminSession();
    }

    private static UserSession adminSession() {
        return new UserSession(UserAccount.ADMIN_USERNAME, "Admin", null, null, true, null);
    }

    public UserSession me(String memberId) {
        if (UserAccount.ADMIN_USERNAME.equals(memberId)) {
            return adminSession();
        }
        UserAccount account = userAccountRepository.findByMemberId(memberId).filter(a -> !a.isDisabled())
                .orElseThrow(InvalidCredentialsException::new);
        return SessionService.toSession(account, memberRepository);
    }

    public List<UsersResponse> users() {
        return userAccountRepository.findLoginUsers();
    }
}
