package com.eduassist.dto;

import java.math.BigDecimal;
import java.time.Instant;

public record ResultRow(Long id, Long quizId, String quizTitle, Long courseId, String courseTitle,
                        String subject, Long studentId, String studentName, BigDecimal score,
                        int correctAnswers, int totalQuestions, Instant completedAt) {}
