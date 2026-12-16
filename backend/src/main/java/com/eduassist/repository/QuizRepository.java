package com.eduassist.repository;

import com.eduassist.dto.QuizDtos.QuizItem;
import com.eduassist.entity.Quiz;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface QuizRepository extends JpaRepository<Quiz, Long> {
    boolean existsByStudentIdAndCourseTeacherIdAndTitle(Long studentId, Long teacherId, String title);

    @Query("""
            select new com.eduassist.dto.QuizDtos$QuizItem(q.id, q.title, q.course.id, q.createdAt,
                size(q.questions), (r.id is not null))
            from Quiz q left join QuizResult r on r.quiz = q
            where q.student.id = :studentId order by q.createdAt desc, q.id desc
            """)
    List<QuizItem> listForStudent(Long studentId);

    Optional<Quiz> findByIdAndStudentId(Long id, Long studentId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select q from Quiz q where q.id = :id and q.student.id = :studentId")
    Optional<Quiz> lockForSubmission(Long id, Long studentId);
}
