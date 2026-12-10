package com.penaelchole.backend.auth.google;

import com.penaelchole.backend.common.BaseEntity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;

@Entity
public class GoogleAuthApplication extends BaseEntity {

    @Column(nullable = false)
    private String memberId;

    @Column(nullable = false)
    private String memberName;

    @Column(nullable = false)
    private String email;

    @Column(nullable = false)
    private String googleSub;

    private String googleName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private GoogleAuthApplicationState state;

    protected GoogleAuthApplication() {
    }

    public GoogleAuthApplication(
            String memberId,
            String memberName,
            String email,
            String googleSub,
            String googleName) {
        this.memberId = memberId;
        this.memberName = memberName;
        this.email = email;
        this.googleSub = googleSub;
        this.googleName = googleName;
        this.state = GoogleAuthApplicationState.PENDING;
    }

    public String getMemberId() {
        return memberId;
    }

    public void setMemberId(String memberId) {
        this.memberId = memberId;
    }

    public String getMemberName() {
        return memberName;
    }

    public void setMemberName(String memberName) {
        this.memberName = memberName;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getGoogleSub() {
        return googleSub;
    }

    public void setGoogleSub(String googleSub) {
        this.googleSub = googleSub;
    }

    public String getGoogleName() {
        return googleName;
    }

    public void setGoogleName(String googleName) {
        this.googleName = googleName;
    }

    public GoogleAuthApplicationState getState() {
        return state;
    }

    public void setState(GoogleAuthApplicationState state) {
        this.state = state;
    }

}
