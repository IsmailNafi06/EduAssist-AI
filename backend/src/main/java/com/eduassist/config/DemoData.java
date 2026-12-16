package com.eduassist.config;

import com.eduassist.entity.Course;
import com.eduassist.entity.Quiz;
import com.eduassist.entity.QuizResult;
import com.eduassist.entity.User;
import com.eduassist.enums.Role;
import com.eduassist.repository.CourseRepository;
import com.eduassist.repository.QuizRepository;
import com.eduassist.repository.QuizResultRepository;
import com.eduassist.repository.UserRepository;
import com.eduassist.service.PdfStorage;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@Profile("dev & !prod")
@ConditionalOnProperty(name = "app.demo.directory")
@Order(2)
public class DemoData implements CommandLineRunner {
    private record Exercise(String text, List<String> options, int correct, String explanation) {}
    private record Lesson(String slug, String title, String subject, String description,
                          List<Exercise> exercises, List<Integer> choices, int daysAgo) {}

    private final UserRepository users;
    private final CourseRepository courses;
    private final QuizRepository quizzes;
    private final QuizResultRepository results;
    private final PdfStorage storage;
    private final ObjectMapper json;
    private final JdbcTemplate jdbc;
    private final Path directory;

    public DemoData(UserRepository users, CourseRepository courses, QuizRepository quizzes,
                    QuizResultRepository results, PdfStorage storage, ObjectMapper json, JdbcTemplate jdbc,
                    @Value("${app.demo.directory}") String directory) {
        this.users = users;
        this.courses = courses;
        this.quizzes = quizzes;
        this.results = results;
        this.storage = storage;
        this.json = json;
        this.jdbc = jdbc;
        this.directory = Path.of(directory).toAbsolutePath().normalize();
    }

    @Override
    @Transactional(rollbackFor = IOException.class)
    public void run(String... args) throws IOException {
        User teacher = users.findByEmail("teacher@eduassist.ma").orElseThrow();
        User student = users.findByEmail("student@eduassist.ma").orElseThrow();
        if (teacher.getRole() != Role.TEACHER || student.getRole() != Role.STUDENT) {
            throw new IllegalStateException("Rôles de démonstration incompatibles.");
        }
        Lesson[] lessons = json.readValue(directory.resolve("demo.json").toFile(), Lesson[].class);
        for (Lesson lesson : lessons) {
            String label = "Démo · " + lesson.subject();
            // Ce quiz de référence ne peut pas être renommé par l'API.
            if (quizzes.existsByStudentIdAndCourseTeacherIdAndTitle(student.getId(), teacher.getId(), label)) {
                continue;
            }
            if (!lesson.slug().matches("[a-z]+") || lesson.exercises().size() != 5 || lesson.choices().size() != 5) {
                throw new IllegalArgumentException("Support de démonstration invalide.");
            }
            Path source = directory.resolve(lesson.slug() + ".pdf");
            if (Files.isSymbolicLink(source) || Files.size(source) > 10 * 1024 * 1024) {
                throw new IllegalArgumentException("PDF de démonstration invalide.");
            }
            var pdf = storage.store(Files.readAllBytes(source));
            Course course = new Course(teacher, lesson.title(), "Démo · " + lesson.description(), lesson.subject());
            course.attach(pdf.name(), pdf.text());
            courses.saveAndFlush(course);
            Quiz quiz = new Quiz(label, course, student);
            for (Exercise item : lesson.exercises()) {
                quiz.addQuestion(item.text(), item.options(), item.correct(), item.explanation());
            }
            quizzes.saveAndFlush(quiz);
            var questions = quiz.getQuestions();
            for (int i = 0; i < questions.size(); i++) {
                questions.get(i).select(lesson.choices().get(i));
            }
            QuizResult result = results.saveAndFlush(new QuizResult(quiz));
            // Dater uniquement les lignes nouvellement insérées pour illustrer la progression.
            var date = Instant.now().minus(lesson.daysAgo(), ChronoUnit.DAYS);
            jdbc.update("update courses set created_at=?, updated_at=? where id=?",
                    date.minus(1, ChronoUnit.DAYS), date.minus(1, ChronoUnit.DAYS), course.getId());
            jdbc.update("update quizzes set created_at=? where id=?", date.minusSeconds(300), quiz.getId());
            jdbc.update("update quiz_results set completed_at=? where id=?", date, result.getId());
        }
    }
}
