package com.eduassist.dto;

import com.eduassist.entity.Question;
import com.eduassist.entity.Quiz;
import com.eduassist.entity.QuizResult;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public final class QuizDtos {
    private QuizDtos() {}

    public enum Difficulty { EASY, MEDIUM, HARD }

    public record GenerateRequest(@NotNull @Positive Long courseId, @NotNull @Min(5) @Max(15) Integer questionCount,
                                  @NotNull Difficulty difficulty) {}

    public record Selection(@NotNull @Positive Long questionId,
                            @NotNull @Min(0) @Max(3) Integer selectedAnswerIndex) {}

    public record Submission(@NotEmpty @Size(max = 15) List<@NotNull @Valid Selection> answers) {}

    public record QuizItem(Long id, String title, Long courseId, Instant createdAt,
                           int questionCount, boolean completed) {}

    public record QuestionView(Long id, String statement, List<String> options) {
        static QuestionView from(Question question) {
            return new QuestionView(question.getId(), question.getStatement(), question.getOptions());
        }
    }

    public record QuizView(Long id, String title, Long courseId, Instant createdAt,
                           boolean completed, List<QuestionView> questions) {
        public static QuizView from(Quiz quiz, boolean completed) {
            return new QuizView(quiz.getId(), quiz.getTitle(), quiz.getCourse().getId(), quiz.getCreatedAt(),
                    completed, quiz.getQuestions().stream().map(QuestionView::from).toList());
        }
    }

    public record Correction(Long questionId, String statement, List<String> options, int selectedAnswerIndex,
                             int correctAnswerIndex, boolean correct, String explanation) {
        static Correction from(Question question) {
            return new Correction(question.getId(), question.getStatement(), question.getOptions(),
                    question.getSelectedAnswerIndex(), question.getCorrectAnswerIndex(),
                    question.answeredCorrectly(), question.getExplanation());
        }
    }

    public record ResultView(Long id, Long quizId, BigDecimal score, int totalQuestions, int correctAnswers,
                             Instant completedAt, List<Correction> corrections) {
        public static ResultView from(QuizResult result) {
            Quiz quiz = result.getQuiz();
            return new ResultView(result.getId(), quiz.getId(), result.getScore(), result.getTotalQuestions(),
                    result.getCorrectAnswers(), result.getCompletedAt(),
                    quiz.getQuestions().stream().map(Correction::from).toList());
        }
    }
}
