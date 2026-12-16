package com.eduassist.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import org.hibernate.annotations.Check;

@Entity
@Table(name = "questions")
@Check(constraints = "correct_answer_index between 0 and 3")
public class Question {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "quiz_id", nullable = false)
    private Quiz quiz;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String statement;

    @Column(nullable = false, length = 1000)
    private String optionA;

    @Column(nullable = false, length = 1000)
    private String optionB;

    @Column(nullable = false, length = 1000)
    private String optionC;

    @Column(nullable = false, length = 1000)
    private String optionD;

    @JsonIgnore
    @Column(nullable = false)
    private int correctAnswerIndex;

    @JsonIgnore
    @Column(nullable = false, columnDefinition = "TEXT")
    private String explanation;

    protected Question() {}
}
