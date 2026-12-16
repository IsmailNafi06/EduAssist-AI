package com.eduassist.service;

import com.eduassist.dto.LoginRequest;
import com.eduassist.dto.LoginResponse;
import com.eduassist.dto.UserResponse;
import com.eduassist.entity.User;
import com.eduassist.repository.UserRepository;
import com.eduassist.security.SecurityConfig;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AuthService {
    private static final Duration LIFETIME = Duration.ofHours(1);
    private final UserRepository users;
    private final PasswordEncoder passwords;
    private final JwtEncoder encoder;
    private final String dummyHash;

    public AuthService(UserRepository users, PasswordEncoder passwords, JwtEncoder encoder) {
        this.users = users;
        this.passwords = passwords;
        this.encoder = encoder;
        this.dummyHash = passwords.encode(UUID.randomUUID().toString());
    }

    public LoginResponse login(LoginRequest input) {
        var account = users.findByEmail(input.email().strip().toLowerCase(Locale.ROOT));
        // Même travail BCrypt pour un compte inconnu.
        if (input.password().getBytes(StandardCharsets.UTF_8).length > 72
                || !passwords.matches(input.password(), account.map(User::getPassword).orElse(dummyHash))
                || account.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Identifiants invalides.");
        }

        User user = account.get();
        Instant now = Instant.now();
        var claims = JwtClaimsSet.builder().issuer(SecurityConfig.ISSUER)
                .subject(user.getId().toString()).claim("role", user.getRole().name())
                .issuedAt(now).expiresAt(now.plus(LIFETIME)).build();
        var headers = JwsHeader.with(MacAlgorithm.HS256).build();
        String token = encoder.encode(JwtEncoderParameters.from(headers, claims)).getTokenValue();
        return new LoginResponse(token, "Bearer", LIFETIME.toSeconds(), UserResponse.from(user));
    }

    public User currentUser(Jwt token) {
        return users.findById(Long.valueOf(token.getSubject()))
                .filter(user -> user.getRole().name().equals(token.getClaimAsString("role")))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Session invalide."));
    }
}
