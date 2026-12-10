package com.penaelchole.backend.auth.google;

import java.util.List;
import java.util.Optional;

import com.penaelchole.backend.common.BaseRepository;

public interface GoogleAuthApplicationRepository extends BaseRepository<GoogleAuthApplication> {
    public Optional<GoogleAuthApplication> findByGoogleSub(String googleSub);

    List<GoogleAuthApplication> findByStateOrderByUpdatedDateAsc(GoogleAuthApplicationState state);

    public void deleteByGoogleSub(String googleSub);
}
