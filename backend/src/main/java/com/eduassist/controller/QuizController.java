package com.eduassist.controller;

import com.eduassist.dto.QuizDtos.*;
import com.eduassist.service.AuthService;
import com.eduassist.service.QuizService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/quizzes")
@SecurityRequirement(name = "jwt")
public class QuizController {
    private final QuizService quizzes;
    private final AuthService auth;

    public QuizController(QuizService quizzes, AuthService auth) {
        this.quizzes = quizzes;
        this.auth = auth;
    }

    @PostMapping("/generate")
    public ResponseEntity<QuizView> generate(@RequestBody @Valid GenerateRequest request,
                                             @AuthenticationPrincipal Jwt token) {
        QuizView quiz = quizzes.generate(request, auth.currentUser(token));
        return ResponseEntity.created(URI.create("/api/quizzes/" + quiz.id())).body(quiz);
    }

    @GetMapping
    public List<QuizItem> list(@AuthenticationPrincipal Jwt token) {
        return quizzes.list(auth.currentUser(token));
    }

    @GetMapping("/{id}")
    public QuizView get(@PathVariable Long id, @AuthenticationPrincipal Jwt token) {
        return quizzes.get(id, auth.currentUser(token));
    }

    @PostMapping("/{id}/submit")
    public ResultView submit(@PathVariable Long id, @RequestBody @Valid Submission request,
                             @AuthenticationPrincipal Jwt token) {
        return quizzes.submit(id, request, auth.currentUser(token));
    }

    @GetMapping("/{id}/result")
    public ResultView result(@PathVariable Long id, @AuthenticationPrincipal Jwt token) {
        return quizzes.result(id, auth.currentUser(token));
    }
}
