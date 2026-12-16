package com.eduassist.controller;

import com.eduassist.dto.DashboardDtos.StudentDashboard;
import com.eduassist.dto.DashboardDtos.TeacherDashboard;
import com.eduassist.dto.ResultRow;
import com.eduassist.service.AuthService;
import com.eduassist.service.DashboardService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
@SecurityRequirement(name = "jwt")
public class DashboardController {
    private final DashboardService dashboard;
    private final AuthService auth;

    public DashboardController(DashboardService dashboard, AuthService auth) {
        this.dashboard = dashboard;
        this.auth = auth;
    }

    @GetMapping("/dashboard/student")
    public StudentDashboard student(@AuthenticationPrincipal Jwt token) {
        return dashboard.student(auth.currentUser(token));
    }

    @GetMapping("/dashboard/teacher")
    public TeacherDashboard teacher(@AuthenticationPrincipal Jwt token) {
        return dashboard.teacher(auth.currentUser(token));
    }

    @GetMapping("/results/me")
    public List<ResultRow> studentResults(@AuthenticationPrincipal Jwt token) {
        return dashboard.studentResults(auth.currentUser(token));
    }

    @GetMapping("/results/teacher")
    public List<ResultRow> teacherResults(@AuthenticationPrincipal Jwt token) {
        return dashboard.teacherResults(auth.currentUser(token));
    }
}
