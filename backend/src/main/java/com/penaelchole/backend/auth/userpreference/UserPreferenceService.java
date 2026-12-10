package com.penaelchole.backend.auth.userpreference;

import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.penaelchole.backend.account.UserAccount;
import com.penaelchole.backend.common.ResourceNotFoundException;

import tools.jackson.databind.ObjectMapper;

@Service
public class UserPreferenceService {
    private static final int MAX_BYTES = 32 * 1024;

    private final UserPreferenceRepository userPreferenceRepository;
    private final ObjectMapper objectMapper;

    public UserPreferenceService(UserPreferenceRepository userPreferenceRepository, ObjectMapper objectMapper) {
        this.userPreferenceRepository = userPreferenceRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public UserPreferencesResponse getPreferences(String memberId) {
        checkNotAdmin(memberId);
        UserPreference userPreference = userPreferenceRepository.findById(memberId)
                .orElseThrow(() -> new ResourceNotFoundException("No hay preferencias guardadas"));
        return UserPreferencesResponse.from(userPreference);
    }

    @Transactional
    public UserPreferencesResponse updatePreferences(String memberId, Map<String, Object> data) {
        checkNotAdmin(memberId);
        checkSize(data);

        UserPreference userPreference = userPreferenceRepository.findById(memberId)
                .orElseGet(() -> new UserPreference(memberId));

        userPreference.setData(data);
        // Con el @Id asignado, save() hace merge: hay que usar la entidad que devuelve
        UserPreference saved = userPreferenceRepository.saveAndFlush(userPreference);
        return UserPreferencesResponse.from(saved);

    }

    private static void checkNotAdmin(String memberId) {
        if (UserAccount.ADMIN_USERNAME.equals(memberId)) {
            throw new IllegalArgumentException("El administrador no guarda preferencias en el servidor");
        }
    }

    private void checkSize(Map<String, Object> data) {
        int size = objectMapper.writeValueAsBytes(data).length;
        if (size > MAX_BYTES) {
            throw new IllegalArgumentException(
                    "Las preferencias ocupan demasiado (" + size / 1024 + " KB, máximo " + MAX_BYTES / 1024 + " KB)");
        }
    }
}
