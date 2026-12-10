package com.penaelchole.backend.account;

import com.penaelchole.backend.common.ApiName;
import com.penaelchole.backend.common.BaseEntity;
import com.penaelchole.backend.common.NotFilterable;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.validation.constraints.NotBlank;

/**
 * Cuenta de acceso de un integrante. Las reglas simples de los campos están
 * en las anotaciones (@NotBlank) y las aplica PatchApplier. La contraseña no
 * tiene @ApiName a propósito: solo se guarda su hash y lo calcula
 * UserAccountService, nunca se asigna por PATCH directamente.
 */
@Entity
public class UserAccount extends BaseEntity {
    public static final String ADMIN_USERNAME = "__admin__";

    @ApiName("integrante_id")
    @Column(nullable = false)
    @NotBlank(message = "El miembro no puede estar vacío")
    private String memberId;

    @ApiName("usuario")
    @Column(nullable = false)
    @NotBlank(message = "El nombre de usuario no puede estar vacío")
    private String username;

    @NotFilterable
    private String passwordHash;

    @ApiName("disabled")
    @Column(nullable = false)
    private boolean disabled;

    @ApiName("avatar_url")
    private String avatarUrl;

    private String googleSub;

    private String googleEmail;

    protected UserAccount() {
    }

    public UserAccount(String memberId, String username, String avatarUrl) {
        this.memberId = memberId;
        this.username = username;
        this.avatarUrl = avatarUrl;
    }

    public UserAccount(String memberId, String username, String passwordHash, String avatarUrl) {
        this.memberId = memberId;
        this.username = username;
        this.passwordHash = passwordHash;
        this.avatarUrl = avatarUrl;
    }

    public String getMemberId() {
        return memberId;
    }

    public void setMemberId(String memberId) {
        this.memberId = memberId;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public void setPasswordHash(String passwordHash) {
        this.passwordHash = passwordHash;
    }

    public boolean isDisabled() {
        return disabled;
    }

    public void setDisabled(boolean disabled) {
        this.disabled = disabled;
    }

    public String getAvatarUrl() {
        return avatarUrl;
    }

    public void setAvatarUrl(String avatarUrl) {
        this.avatarUrl = avatarUrl;
    }

    public String getGoogleSub() {
        return googleSub;
    }

    public void setGoogleSub(String googleSub) {
        this.googleSub = googleSub;
    }

    public String getGoogleEmail() {
        return googleEmail;
    }

    public void setGoogleEmail(String GoogleEmail) {
        this.googleEmail = GoogleEmail;
    }
}
