package com.eduassist.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import org.hibernate.annotations.Check;
import org.hibernate.annotations.CreationTimestamp;

@Entity
@Table(name = "quiz_results", uniqueConstraints =
        @UniqueConstraint(name = "uk_result_quiz", columnNames = "quiz_id"))
@Check(constraints = "score between 0 and 100 and total_questions > 0 and correct_answers between 0 and total_questions")
public class QuizResult {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "quiz_id", nullable = false)
    private Quiz quiz;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id", nullable = false)
    private User student;

    @Column(nullable = false, precision = 5, scale = 2)
    private BigDecimal score;

    @Column(nullable = false)
    private int totalQuestions;

    @Column(nullable = false)
    private int correctAnswers;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private Instant completedAt;

    protected QuizResult() {}

    public QuizResult(Quiz quiz) {
        this.quiz = quiz;
        this.student = quiz.getStudent();
        this.totalQuestions = quiz.getQuestions().size();
        this.correctAnswers = (int) quiz.getQuestions().stream().filter(Question::answeredCorrectly).count();
        this.score = BigDecimal.valueOf(correctAnswers * 100L)
                .divide(BigDecimal.valueOf(totalQuestions), 2, RoundingMode.HALF_UP);
    }

    public Long getId() { return id; }
    public Quiz getQuiz() { return quiz; }
    public BigDecimal getScore() { return score; }
    public int getTotalQuestions() { return totalQuestions; }
    public int getCorrectAnswers() { return correctAnswers; }
    public Instant getCompletedAt() { return completedAt; }
}
