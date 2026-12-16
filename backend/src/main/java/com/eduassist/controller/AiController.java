package com.eduassist.controller;

import com.eduassist.dto.AiDtos.*;
import com.eduassist.service.AiService;
import com.eduassist.service.AuthService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/ai")
@SecurityRequirement(name = "jwt")
public class AiController {
    private final AiService ai;
    private final AuthService auth;

    public AiController(AiService ai, AuthService auth) {
        this.ai = ai;
        this.auth = auth;
    }

    @PostMapping("/chat")
    public ChatResponse chat(@Valid @RequestBody ChatRequest request, @AuthenticationPrincipal Jwt token) {
        return ai.chat(request, auth.currentUser(token));
    }

    @PostMapping("/summary")
    public SummaryResponse summary(@Valid @RequestBody SummaryRequest request, @AuthenticationPrincipal Jwt token) {
        return ai.summary(request, auth.currentUser(token));
    }
}
