package com.eduassist.repository;

import com.eduassist.dto.ResultRow;
import com.eduassist.entity.QuizResult;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface QuizResultRepository extends JpaRepository<QuizResult, Long> {
    Optional<QuizResult> findByQuizIdAndStudentId(Long quizId, Long studentId);
    boolean existsByQuizId(Long quizId);

    String ROWS = """
            select new com.eduassist.dto.ResultRow(r.id, q.id, q.title, c.id, c.title, c.subject,
                s.id, s.fullName, r.score, r.correctAnswers, r.totalQuestions, r.completedAt)
            from QuizResult r join r.quiz q join q.course c join r.student s
            """;
    String NEWEST = " order by r.completedAt desc, r.id desc";

    @Query(ROWS + "where s.id = :studentId" + NEWEST)
    List<ResultRow> forStudent(Long studentId);

    @Query(ROWS + "where c.teacher.id = :teacherId" + NEWEST)
    List<ResultRow> forTeacher(Long teacherId);
}
