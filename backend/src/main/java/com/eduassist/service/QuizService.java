package com.eduassist.service;

import com.eduassist.dto.QuizDtos.*;
import com.eduassist.entity.Question;
import com.eduassist.entity.Quiz;
import com.eduassist.entity.QuizResult;
import com.eduassist.entity.User;
import com.eduassist.repository.CourseRepository;
import com.eduassist.repository.QuizRepository;
import com.eduassist.repository.QuizResultRepository;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;

@Service
public class QuizService {
    private final AiService ai;
    private final QuizRepository quizzes;
    private final QuizResultRepository results;
    private final CourseRepository courses;
    private final TransactionTemplate transactions;

    public QuizService(AiService ai, QuizRepository quizzes, QuizResultRepository results,
                       CourseRepository courses, TransactionTemplate transactions) {
        this.ai = ai;
        this.quizzes = quizzes;
        this.results = results;
        this.courses = courses;
        this.transactions = transactions;
    }

    public QuizView generate(GenerateRequest request, User student) {
        // Aucune transaction ouverte pendant la requête réseau.
        Quiz draft = ai.generate(request, student);
        return transactions.execute(status -> {
            var current = courses.findForUpdate(request.courseId()).orElseThrow(QuizService::notFound);
            if (!draft.getCourse().getPdfPath().equals(current.getPdfPath())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Le support a changé. Relancez la génération.");
            }
            return QuizView.from(quizzes.saveAndFlush(draft), false);
        });
    }

    public List<QuizItem> list(User student) {
        return quizzes.listForStudent(student.getId());
    }

    @Transactional(readOnly = true)
    public QuizView get(Long id, User student) {
        Quiz quiz = quizzes.findByIdAndStudentId(id, student.getId()).orElseThrow(QuizService::notFound);
        return QuizView.from(quiz, results.existsByQuizId(id));
    }

    @Transactional
    public ResultView submit(Long id, Submission request, User student) {
        Quiz quiz = quizzes.lockForSubmission(id, student.getId()).orElseThrow(QuizService::notFound);
        if (results.existsByQuizId(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ce quiz a déjà été soumis.");
        }
        Map<Long, Integer> selected = new HashMap<>();
        for (Selection answer : request.answers()) {
            if (selected.put(answer.questionId(), answer.selectedAnswerIndex()) != null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Question en double.");
            }
        }
        List<Question> questions = quiz.getQuestions();
        if (questions.size() != selected.size() || questions.stream().anyMatch(q -> !selected.containsKey(q.getId()))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Répondez à chaque question de ce quiz uniquement.");
        }
        questions.forEach(q -> q.select(selected.get(q.getId())));
        return ResultView.from(results.saveAndFlush(new QuizResult(quiz)));
    }

    @Transactional(readOnly = true)
    public ResultView result(Long id, User student) {
        return results.findByQuizIdAndStudentId(id, student.getId())
                .map(ResultView::from).orElseThrow(QuizService::notFound);
    }

    private static ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Ressource introuvable.");
    }
}
