package com.eduassist.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import org.hibernate.annotations.CreationTimestamp;

@Entity
@Table(name = "quizzes")
public class Quiz {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 180)
    private String title;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "course_id", nullable = false)
    private Course course;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id", nullable = false)
    private User student;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @OneToMany(mappedBy = "quiz", cascade = CascadeType.PERSIST)
    @OrderBy("id ASC")
    private List<Question> questions = new ArrayList<>();

    protected Quiz() {}

    public Quiz(String title, Course course, User student) {
        this.title = title;
        this.course = course;
        this.student = student;
    }

    public void addQuestion(String statement, List<String> options, int correctIndex, String explanation) {
        questions.add(new Question(this, statement, options, correctIndex, explanation));
    }

    public Long getId() { return id; }
    public String getTitle() { return title; }
    public Course getCourse() { return course; }
    public User getStudent() { return student; }
    public Instant getCreatedAt() { return createdAt; }
    public List<Question> getQuestions() { return List.copyOf(questions); }
}
