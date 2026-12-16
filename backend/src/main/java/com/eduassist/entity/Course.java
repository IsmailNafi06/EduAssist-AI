package com.eduassist.entity;

import jakarta.persistence.*;
import java.time.Instant;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.DynamicUpdate;
import org.hibernate.annotations.UpdateTimestamp;

@Entity
@DynamicUpdate
@Table(name = "courses")
public class Course {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 180)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(nullable = false, length = 100)
    private String subject;

    @Column(length = 40)
    private String pdfPath;

    @Column(columnDefinition = "LONGTEXT")
    private String extractedContent;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "teacher_id", nullable = false, updatable = false)
    private User teacher;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(nullable = false)
    private Instant updatedAt;

    protected Course() {}

    public Course(User teacher, String title, String description, String subject) {
        this.teacher = teacher;
        revise(title, description, subject);
    }

    public void revise(String title, String description, String subject) {
        this.title = title.strip();
        this.description = description.strip();
        this.subject = subject.strip();
    }

    public void attach(String path, String text) {
        this.pdfPath = path;
        this.extractedContent = text;
    }

    public Long getId() { return id; }
    public String getTitle() { return title; }
    public String getDescription() { return description; }
    public String getSubject() { return subject; }
    public String getPdfPath() { return pdfPath; }
    public String getExtractedContent() { return extractedContent; }
    public User getTeacher() { return teacher; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
