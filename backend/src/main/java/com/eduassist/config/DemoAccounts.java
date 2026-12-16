package com.eduassist.config;

import com.eduassist.entity.User;
import com.eduassist.enums.Role;
import com.eduassist.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@Order(1)
@Profile("dev & !prod")
public class DemoAccounts implements CommandLineRunner {
    private final UserRepository users;
    private final PasswordEncoder encoder;

    public DemoAccounts(UserRepository users, PasswordEncoder encoder) {
        this.users = users;
        this.encoder = encoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        create("Enseignant Démo", "teacher@eduassist.ma", "Teacher123!", Role.TEACHER);
        create("Étudiant Démo", "student@eduassist.ma", "Student123!", Role.STUDENT);
    }

    private void create(String name, String email, String password, Role role) {
        if (users.findByEmail(email).isEmpty()) {
            users.save(new User(name, email, encoder.encode(password), role));
        }
    }
}
