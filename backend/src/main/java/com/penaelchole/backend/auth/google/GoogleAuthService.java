package com.penaelchole.backend.auth.google;

import java.util.List;
import java.util.Optional;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.penaelchole.backend.account.UserAccount;
import com.penaelchole.backend.account.UserAccountRepository;
import com.penaelchole.backend.auth.AccountDisabledException;
import com.penaelchole.backend.auth.LoginResponse;
import com.penaelchole.backend.auth.SessionService;
import com.penaelchole.backend.auth.TokenService;
import com.penaelchole.backend.auth.UserSession;
import com.penaelchole.backend.auth.google.GoogleAuthController.GoogleAuthApplicationRequest;
import com.penaelchole.backend.auth.google.GoogleAuthController.GoogleAuthLoginRequest;
import com.penaelchole.backend.common.ConflictException;
import com.penaelchole.backend.common.ResourceNotFoundException;
import com.penaelchole.backend.member.Member;
import com.penaelchole.backend.member.MemberRepository;

@Service
public class GoogleAuthService {

    private final TokenService tokenService;
    private final GoogleTokenVerifier tokenVerifier;
    private final UserAccountRepository userAccountRepository;
    private final MemberRepository memberRepository;
    private final GoogleAuthApplicationRepository googleAuthApplicationRepository;

    public GoogleAuthService(
            TokenService tokenService,
            UserAccountRepository userAccountRepository,
            MemberRepository memberRepository,
            GoogleAuthApplicationRepository googleAuthApplicationRepository,
            GoogleTokenVerifier tokenVerifier) {
        this.tokenService = tokenService;
        this.userAccountRepository = userAccountRepository;
        this.memberRepository = memberRepository;
        this.googleAuthApplicationRepository = googleAuthApplicationRepository;
        this.tokenVerifier = tokenVerifier;
    }

    @Transactional
    public GoogleLoginResult login(GoogleAuthLoginRequest request) {
        GoogleIdentity google = tokenVerifier.verify(request.credential());
        Optional<UserAccount> linkedAccount = userAccountRepository.findByGoogleSub(google.sub());
        if (linkedAccount.isPresent()) {
            UserAccount account = linkedAccount.get();
            if (account.isDisabled())
                throw new AccountDisabledException();

            account.setGoogleEmail(google.email());
            UserSession session = SessionService.toSession(account, memberRepository);
            return new LinkedAccountResponse(new LoginResponse(tokenService.createToken(session), session));
        }

        GoogleAuthApplicationResponse application = googleAuthApplicationRepository.findByGoogleSub(google.sub())
                .map(GoogleAuthApplicationResponse::from)
                .orElse(null);
        List<MemberBasicData> availableMembers = userAccountRepository.findGoogleAvailableLoginUsers();
        return new NotLinkedAccountResponse(false, google.email(), google.name(), application, availableMembers);
    }

    @Transactional(readOnly = true)
    @PreAuthorize("hasRole('ADMIN')")
    public List<GoogleAuthApplicationResponse> getAuthApplications() {
        List<GoogleAuthApplication> applications = googleAuthApplicationRepository
                .findByStateOrderByUpdatedDateAsc(GoogleAuthApplicationState.PENDING);
        return applications.stream().map(GoogleAuthApplicationResponse::from).toList();
    }

    @Transactional
    public GoogleAuthApplicationResponse insertAuthApplication(GoogleAuthApplicationRequest request) {
        GoogleIdentity google = tokenVerifier.verify(request.credential());

        if (userAccountRepository.findByGoogleSub(google.sub()).isPresent()) {
            throw new ConflictException("Esa cuenta de Google ya está vinculada a otro miembro");
        }

        if (request.memberId() == null) {
            throw new IllegalArgumentException("El integrante no existe");
        }
        Member member = memberRepository.findById(request.memberId())
                .filter(m -> !"patitas".equals(m.getCategory()))
                .orElseThrow(() -> new IllegalArgumentException("El integrante no existe"));

        boolean memberHasGoogle = userAccountRepository.findByMemberId(member.getId())
                .map(UserAccount::getGoogleSub)
                .isPresent();
        if (memberHasGoogle) {
            throw new ConflictException("Ese miembro ya tiene una cuenta de Google vinculada");
        }

        GoogleAuthApplication application = googleAuthApplicationRepository.findByGoogleSub(google.sub())
                .orElseGet(() -> new GoogleAuthApplication(
                        member.getId(),
                        member.getName(),
                        google.email(),
                        google.sub(),
                        google.name()));

        application.setMemberId(member.getId());
        application.setMemberName(member.getName());
        application.setEmail(google.email());
        application.setGoogleName(google.name());
        application.setState(GoogleAuthApplicationState.PENDING);

        googleAuthApplicationRepository.saveAndFlush(application);
        return GoogleAuthApplicationResponse.from(application);

    }

    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public void approveAuthApplication(String applicationId) {
        GoogleAuthApplication application = googleAuthApplicationRepository.findById(applicationId)
                .orElseThrow(() -> new ResourceNotFoundException("La solicitud no existe"));

        if (application.getState() != GoogleAuthApplicationState.PENDING) {
            throw new ConflictException("La solicitud no está pendiente");
        }

        if (userAccountRepository.findByGoogleSub(application.getGoogleSub()).isPresent()) {
            throw new ConflictException("Esa cuenta de Google ya está vinculada a otro miembro");
        }

        UserAccount account = userAccountRepository.findByMemberId(application.getMemberId())
                .orElseGet(() -> newAccountForGoogle(application));

        if (account.getGoogleSub() != null) {
            throw new ConflictException("Ese miembro ya tiene una cuenta de Google vinculada");
        }

        account.setGoogleSub(application.getGoogleSub());
        account.setGoogleEmail(application.getEmail());
        userAccountRepository.save(account);

        googleAuthApplicationRepository.deleteById(applicationId);

    }

    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public void denyAuthApplication(String applicationId) {
        GoogleAuthApplication application = googleAuthApplicationRepository.findById(applicationId)
                .orElseThrow(() -> new ResourceNotFoundException("La solicitud no existe"));

        application.setState(GoogleAuthApplicationState.DENIED);
        googleAuthApplicationRepository.saveAndFlush(application);

    }

    @Transactional
    public UserSession linkGoogleAccount(String memberId, GoogleAuthLoginRequest request) {
        UserAccount account = findOwnAccount(memberId);
        GoogleIdentity google = tokenVerifier.verify(request.credential());

        Optional<UserAccount> owner = userAccountRepository.findByGoogleSub(google.sub());
        if (owner.isPresent() && !owner.get().getId().equals(account.getId())) {
            throw new ConflictException("Esa cuenta de Google ya está vinculada a otro miembro");
        }

        googleAuthApplicationRepository.deleteByGoogleSub(google.sub());

        account.setGoogleSub(google.sub());
        account.setGoogleEmail(google.email());

        userAccountRepository.saveAndFlush(account);
        return SessionService.toSession(account, memberRepository);
    }

    @Transactional
    public UserSession selfDeleteLinkedAccount(String memberId) {
        UserAccount account = findOwnAccount(memberId);
        if (account.getGoogleSub() != null && account.getPasswordHash() == null) {
            throw new ConflictException(
                    "Ponte una contraseña antes de desvincular Google, o no podrás volver a entrar");
        }
        unlinkGoogle(account);
        return SessionService.toSession(account, memberRepository);
    }

    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public void deleteLinkedAccount(String memberId) {
        UserAccount account = userAccountRepository.findByMemberId(memberId)
                .filter(a -> a.getGoogleSub() != null)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Ese integrante no tiene una cuenta de Google vinculada"));

        unlinkGoogle(account);
    }

    private UserAccount newAccountForGoogle(GoogleAuthApplication application) {
        String username = application.getEmail();
        if (userAccountRepository.findByUsernameIgnoreCase(username).isPresent()) {
            throw new ConflictException("Ya existe un usuario con el nombre " + username);
        }
        return new UserAccount(application.getMemberId(), username, null);
    }

    private UserAccount findOwnAccount(String memberId) {
        if (UserAccount.ADMIN_USERNAME.equals(memberId)) {
            throw new IllegalArgumentException("El administrador no puede vincular una cuenta de Google");
        }
        return userAccountRepository.findByMemberId(memberId)
                .orElseThrow(() -> new ResourceNotFoundException("La cuenta no existe"));
    }

    private static void unlinkGoogle(UserAccount account) {
        account.setGoogleSub(null);
        account.setGoogleEmail(null);
    }

}
