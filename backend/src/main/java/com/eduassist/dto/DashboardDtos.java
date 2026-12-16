package com.eduassist.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public final class DashboardDtos {
    private DashboardDtos() {}

    public record ScorePoint(Long quizId, Instant completedAt, BigDecimal score) {}
    public record SubjectPerformance(String subject, int completedQuizzes, BigDecimal averageScore) {}
    public record CoursePerformance(Long courseId, String courseTitle, int completedQuizzes,
                                    long distinctStudents, BigDecimal averageScore) {}

    public record StudentDashboard(long availableCourses, int completedQuizzes, BigDecimal averageScore,
                                   BigDecimal bestScore, List<ResultRow> recentResults,
                                   List<ScorePoint> scoreHistory, List<SubjectPerformance> bySubject,
                                   List<String> subjectsToReview) {}

    public record TeacherDashboard(int ownedCourses, long distinctStudents, int completedQuizzes,
                                   BigDecimal averageScore, List<CoursePerformance> byCourse,
                                   List<ResultRow> recentResults) {}
}
