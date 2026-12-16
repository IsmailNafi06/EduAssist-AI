package com.eduassist.repository;

import com.eduassist.dto.CourseResponse;
import com.eduassist.entity.Course;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface CourseRepository extends JpaRepository<Course, Long> {
    // Le catalogue ne charge jamais le LONGTEXT des supports.
    @Query("""
            select new com.eduassist.dto.CourseResponse(c.id, c.title, c.description, c.subject,
                t.id, t.fullName, (c.pdfPath is not null), c.createdAt, c.updatedAt)
            from Course c join c.teacher t
            where :teacherId is null or t.id = :teacherId
            order by c.createdAt desc, c.id desc
            """)
    List<CourseResponse> catalog(Long teacherId);

    @Query(value = "select @@session.max_allowed_packet", nativeQuery = true)
    long maxPacketBytes();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from Course c where c.id = :id")
    Optional<Course> findForUpdate(Long id);
}
