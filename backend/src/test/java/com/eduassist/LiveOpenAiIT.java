package com.eduassist;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.eduassist.dto.LoginRequest;
import com.eduassist.entity.Course;
import com.eduassist.repository.CourseRepository;
import com.eduassist.repository.UserRepository;
import com.eduassist.service.AuthService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.MockMvcPrint;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.transaction.TestTransaction;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

// Test payant, hors de la suite automatique. Aucun contenu issu de la base n'est envoyé.
@SpringBootTest(properties = "app.upload-dir=target/live-uploads")
@ActiveProfiles("dev")
@AutoConfigureMockMvc(print = MockMvcPrint.NONE)
@Transactional
@EnabledIfEnvironmentVariable(named = "EDUASSIST_LIVE_TEST", matches = "true")
class LiveOpenAiIT {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired AuthService auth;
    @Autowired UserRepository users;
    @Autowired CourseRepository courses;

    private Long id;
    private String student;

    @BeforeEach
    void importPdf() throws Exception {
        assertThat(TestTransaction.isFlaggedForRollback()).isTrue();
        var teacher = users.findByEmail("teacher@eduassist.ma").orElseThrow();
        var course = courses.saveAndFlush(new Course(teacher, "Les fractions", "Bases", "Mathématiques"));
        String teacherToken = token("teacher@eduassist.ma", "Teacher123!");
        student = token("student@eduassist.ma", "Student123!");
        var pdf = ApiIntegrationTest.pdf("""
                Une fraction a/b représente un partage en b parts égales.
                Le numérateur a indique le nombre de parts prises.
                Le dénominateur b est non nul. Une moitié vaut 1/2.
                Multiplier les deux termes par le même entier non nul conserve la valeur.
                Par exemple, 1/2 et 2/4 sont équivalentes.
                Pour additionner deux fractions de même dénominateur, on additionne
                les numérateurs et on conserve le dénominateur. Ainsi 1/5 + 2/5 = 3/5.
                """);
        var file = new MockMultipartFile("file", "fractions.pdf", "application/pdf", pdf);
        id = course.getId();
        mvc.perform(multipart("/api/courses/" + id + "/document").file(file).header("Authorization", teacherToken))
                .andExpect(status().isOk());
    }

    @Test
    void chat() throws Exception {
        var chat = send("/api/ai/chat", student, Map.of("courseId", id, "question",
                "Que représente le numérateur ?"));
        assertThat(chat.path("foundInCourse").asBoolean()).isTrue();
        assertThat(chat.path("answer").asText()).containsIgnoringCase("part");
        System.out.println("LIVE_OK chat");
    }

    @Test
    void summary() throws Exception {
        var summary = send("/api/ai/summary", student, Map.of("courseId", id, "detailLevel", "SHORT"));
        assertThat(summary.path("markdown").asText()).containsIgnoringCase("fraction").contains("## Exemples");
        assertThat(summary.path("partialCoverage").asBoolean()).isFalse();
        System.out.println("LIVE_OK summary");
    }

    @Test
    void quiz() throws Exception {
        var quiz = send("/api/quizzes/generate", student,
                Map.of("courseId", id, "questionCount", 5, "difficulty", "EASY"));
        assertThat(quiz.path("questions").size()).isEqualTo(5);
        assertThat(quiz.findValues("correctAnswerIndex")).isEmpty();
        assertThat(quiz.findValues("explanation")).isEmpty();
        System.out.println("LIVE_OK quiz");
    }

    private String token(String email, String password) {
        return "Bearer " + auth.login(new LoginRequest(email, password)).accessToken();
    }

    private JsonNode send(String path, String student, Map<String, Object> body) throws Exception {
        var response = mvc.perform(post(path).header("Authorization", student)
                        .contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsBytes(body)))
                .andReturn().getResponse();
        JsonNode result = json.readTree(response.getContentAsByteArray());
        assertThat(response.getStatus()).as("%s %s", path, result.path("detail").asText())
                .isEqualTo(path.endsWith("generate") ? 201 : 200);
        return result;
    }
}
