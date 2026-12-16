package com.eduassist.dto;

import com.eduassist.entity.Course;
import java.time.Instant;

public record CourseResponse(Long id, String title, String description, String subject,
                             Long teacherId, String teacherName, boolean hasDocument,
                             Instant createdAt, Instant updatedAt) {
    public static CourseResponse from(Course course) {
        return new CourseResponse(course.getId(), course.getTitle(), course.getDescription(),
                course.getSubject(), course.getTeacher().getId(), course.getTeacher().getFullName(),
                course.getPdfPath() != null, course.getCreatedAt(), course.getUpdatedAt());
    }
}
