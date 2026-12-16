package com.eduassist.config;

import com.eduassist.repository.UserRepository;
import org.springframework.context.annotation.Profile;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.stereotype.Component;

@Component
@Profile("!dev | prod")
public class ProductionGuard {
    public ProductionGuard(UserRepository users, Environment environment) {
        if (environment.acceptsProfiles(Profiles.of("dev & prod"))) {
            throw new IllegalStateException("Les profils dev et prod sont incompatibles.");
        }
        if (users.findByEmail("teacher@eduassist.ma").isPresent()
                || users.findByEmail("student@eduassist.ma").isPresent()) {
            throw new IllegalStateException("Comptes de démonstration détectés. Utilisez une base de production séparée.");
        }
    }
}
