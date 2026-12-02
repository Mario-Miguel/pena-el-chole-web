package com.penaelchole.backend.appconfig;

import java.util.Optional;

import com.penaelchole.backend.common.BaseRepository;

public interface AppConfigRepository extends BaseRepository<AppConfig> {

    Optional<AppConfig> findByKey(String key);
}
