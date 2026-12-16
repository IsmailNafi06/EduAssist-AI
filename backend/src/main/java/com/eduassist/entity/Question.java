package com.eduassist.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.util.List;
import org.hibernate.annotations.Check;

@Entity
@Table(name = "questions")
@Check(constraints = "correct_answer_index between 0 and 3 and selected_answer_index between 0 and 3")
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

    @Column(name = "selected_answer_index")
    private Integer selectedAnswerIndex;

    protected Question() {}

    Question(Quiz quiz, String statement, List<String> options, int correctIndex, String explanation) {
        this.quiz = quiz;
        this.statement = statement;
        this.optionA = options.get(0);
        this.optionB = options.get(1);
        this.optionC = options.get(2);
        this.optionD = options.get(3);
        this.correctAnswerIndex = correctIndex;
        this.explanation = explanation;
    }

    public Long getId() { return id; }
    public String getStatement() { return statement; }
    public List<String> getOptions() { return List.of(optionA, optionB, optionC, optionD); }
    public int getCorrectAnswerIndex() { return correctAnswerIndex; }
    public String getExplanation() { return explanation; }
    public Integer getSelectedAnswerIndex() { return selectedAnswerIndex; }
    public void select(int index) { this.selectedAnswerIndex = index; }
    public boolean answeredCorrectly() { return Integer.valueOf(correctAnswerIndex).equals(selectedAnswerIndex); }
}
