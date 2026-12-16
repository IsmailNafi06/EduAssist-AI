package com.eduassist.service;

import com.eduassist.dto.DashboardDtos.*;
import com.eduassist.dto.ResultRow;
import com.eduassist.entity.User;
import com.eduassist.repository.CourseRepository;
import com.eduassist.repository.QuizResultRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.TreeMap;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class DashboardService {
    private static final BigDecimal REVIEW_THRESHOLD = BigDecimal.valueOf(60);
    private final CourseRepository courses;
    private final QuizResultRepository results;

    public DashboardService(CourseRepository courses, QuizResultRepository results) {
        this.courses = courses;
        this.results = results;
    }

    public List<ResultRow> studentResults(User student) {
        return results.forStudent(student.getId());
    }

    public List<ResultRow> teacherResults(User teacher) {
        return results.forTeacher(teacher.getId());
    }

    public StudentDashboard student(User student) {
        var rows = studentResults(student);
        var groups = rows.stream().collect(Collectors.groupingBy(ResultRow::subject, TreeMap::new, Collectors.toList()));
        var subjects = groups.entrySet().stream().map(group ->
                new SubjectPerformance(group.getKey(), group.getValue().size(), average(group.getValue()))).toList();
        var review = subjects.stream().filter(s -> s.averageScore().compareTo(REVIEW_THRESHOLD) < 0)
                .map(SubjectPerformance::subject).toList();
        var history = rows.reversed().stream().map(r -> new ScorePoint(r.quizId(), r.completedAt(), r.score())).toList();
        var best = rows.stream().map(ResultRow::score).max(BigDecimal::compareTo).orElse(null);
        return new StudentDashboard(courses.count(), rows.size(), average(rows), best,
                rows.stream().limit(5).toList(), history, subjects, review);
    }

    public TeacherDashboard teacher(User teacher) {
        var rows = teacherResults(teacher);
        var groups = rows.stream().collect(Collectors.groupingBy(ResultRow::courseId));
        var performance = courses.catalog(teacher.getId()).stream().map(course -> {
            var attempts = groups.getOrDefault(course.id(), List.of());
            return new CoursePerformance(course.id(), course.title(), attempts.size(),
                    countStudents(attempts), average(attempts));
        }).toList();
        return new TeacherDashboard(performance.size(), countStudents(rows), rows.size(), average(rows),
                performance, rows.stream().limit(5).toList());
    }

    private long countStudents(List<ResultRow> rows) {
        return rows.stream().map(ResultRow::studentId).distinct().count();
    }

    private BigDecimal average(List<ResultRow> rows) {
        if (rows.isEmpty()) {
            return null;
        }
        return rows.stream().map(ResultRow::score).reduce(BigDecimal.ZERO, BigDecimal::add)
                .divide(BigDecimal.valueOf(rows.size()), 2, RoundingMode.HALF_UP);
    }
}
