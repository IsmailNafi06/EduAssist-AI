package com.eduassist.controller;

import com.eduassist.dto.LoginRequest;
import com.eduassist.dto.LoginResponse;
import com.eduassist.dto.UserResponse;
import com.eduassist.service.AuthService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService auth;

    public AuthController(AuthService auth) {
        this.auth = auth;
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(auth.login(request));
    }

    @GetMapping("/me")
    @SecurityRequirement(name = "jwt")
    public UserResponse me(@AuthenticationPrincipal Jwt token) {
        return UserResponse.from(auth.currentUser(token));
    }
}
