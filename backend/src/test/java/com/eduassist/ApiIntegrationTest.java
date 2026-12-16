package com.eduassist;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.eduassist.entity.User;
import com.eduassist.enums.Role;
import com.eduassist.repository.CourseRepository;
import com.eduassist.repository.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.ByteArrayOutputStream;
import java.util.UUID;
import org.apache.pdfbox.pdmodel.*;
import org.apache.pdfbox.pdmodel.interactive.action.PDActionJavaScript;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest(properties = {"app.upload-dir=target/test-uploads", "app.ai.enabled=true", "app.ai.api-key="})
@ActiveProfiles("dev")
@AutoConfigureMockMvc(print = org.springframework.boot.test.autoconfigure.web.servlet.MockMvcPrint.NONE)
@Transactional
class ApiIntegrationTest {
    private static final String COURSES = "/api/courses";
    private static final String COURSE = """
            {"title":"Algèbre","subject":"Maths","description":"Les matrices"}
            """;

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired UserRepository users;
    @Autowired CourseRepository courses;
    @Autowired PasswordEncoder encoder;

    private ResultActions login(String email, String password) throws Exception {
        return mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content(json.createObjectNode().put("email", email).put("password", password).toString()));
    }

    private String token(String email, String password) throws Exception {
        var result = login(email, password).andExpect(status().isOk())
                .andExpect(jsonPath("$.user.password").doesNotExist());
        return "Bearer " + body(result).get("accessToken").asText();
    }

    private JsonNode body(ResultActions result) throws Exception {
        return json.readTree(result.andReturn().getResponse().getContentAsByteArray());
    }

    private String teacher() throws Exception {
        return token("teacher@eduassist.ma", "Teacher123!");
    }

    private String student() throws Exception {
        return token("student@eduassist.ma", "Student123!");
    }

    private long createCourse(String teacher) throws Exception {
        var result = mvc.perform(post(COURSES).header("Authorization", teacher)
                        .contentType(MediaType.APPLICATION_JSON).content(COURSE))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.hasDocument").value(false));
        return body(result).get("id").asLong();
    }

    @Test
    void authenticationAndInvalidTokens() throws Exception {
        login("student@eduassist.ma", "incorrect").andExpect(status().isUnauthorized());
        mvc.perform(get(COURSES)).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/auth/me").header("Authorization", teacher() + "x"))
                .andExpect(status().isUnauthorized());
        mvc.perform(get("/api/auth/me").header("Authorization", student()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.role").value("STUDENT"))
                .andExpect(jsonPath("$.password").doesNotExist());
        assertThat(users.findByEmail("teacher@eduassist.ma").orElseThrow().getPassword()).startsWith("$2");
    }

    @Test
    void teacherCrudAndStudentReadOnly() throws Exception {
        String teacher = teacher();
        String student = student();
        mvc.perform(post(COURSES).header("Authorization", teacher)
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fields.length()").value(3));
        long id = createCourse(teacher);
        String path = COURSES + "/" + id;
        mvc.perform(put(path).header("Authorization", teacher).contentType(MediaType.APPLICATION_JSON)
                        .content(COURSE.replace("Algèbre", "Matrices")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.title").value("Matrices"));
        mvc.perform(get(path).header("Authorization", student))
                .andExpect(status().isOk()).andExpect(jsonPath("$.title").value("Matrices"));
        mvc.perform(get(COURSES).header("Authorization", student))
                .andExpect(status().isOk()).andExpect(jsonPath("$[?(@.id == " + id + ")]").isNotEmpty());
        mvc.perform(post(COURSES).header("Authorization", student)
                .contentType(MediaType.APPLICATION_JSON).content(COURSE)).andExpect(status().isForbidden());
        mvc.perform(put(path).header("Authorization", student)
                .contentType(MediaType.APPLICATION_JSON).content(COURSE)).andExpect(status().isForbidden());
        mvc.perform(delete(path).header("Authorization", student)).andExpect(status().isForbidden());
        mvc.perform(delete(path).header("Authorization", teacher)).andExpect(status().isNoContent());
        mvc.perform(get(path).header("Authorization", student)).andExpect(status().isNotFound());
    }

    @Test
    void teachersCannotAccessEachOthersCourses() throws Exception {
        String email = UUID.randomUUID() + "@example.org";
        users.saveAndFlush(new User("Autre", email, encoder.encode("test"), Role.TEACHER));
        String other = token(email, "test");
        String path = COURSES + "/" + createCourse(teacher());
        mvc.perform(get(COURSES).header("Authorization", other))
                .andExpect(status().isOk()).andExpect(jsonPath("$").isEmpty());
        mvc.perform(get(path).header("Authorization", other)).andExpect(status().isForbidden());
        mvc.perform(delete(path).header("Authorization", other)).andExpect(status().isForbidden());
        mvc.perform(put(path).header("Authorization", other)
                .contentType(MediaType.APPLICATION_JSON).content(COURSE)).andExpect(status().isForbidden());
        upload(path, other, pdf("Test")).andExpect(status().isForbidden());
    }

    @Test
    void pdfRoundTripAndInvalidReplacements() throws Exception {
        String teacher = teacher();
        String student = student();
        long id = createCourse(teacher);
        String path = COURSES + "/" + id;
        byte[] valid = pdf("Les matrices");
        mvc.perform(get(path + "/document").header("Authorization", student)).andExpect(status().isNotFound());
        upload(path, student, valid).andExpect(status().isForbidden());
        upload(path, teacher, valid).andExpect(status().isOk())
                .andExpect(jsonPath("$.extractedCharacters").value(12));
        var course = courses.findById(id).orElseThrow();
        assertThat(course.getExtractedContent()).isEqualTo("Les matrices");
        assertThat(course.getPdfPath()).matches("[a-f0-9-]{36}\\.pdf");
        upload(path, teacher, new byte[0]).andExpect(status().isBadRequest());
        upload(path, teacher, "abc".getBytes()).andExpect(status().isUnsupportedMediaType());
        upload(path, teacher, "%PDF-1.7 invalid".getBytes()).andExpect(status().isUnprocessableEntity());
        upload(path, teacher, pdf(null)).andExpect(status().isUnprocessableEntity());
        upload(path, teacher, new byte[10 * 1024 * 1024 + 1]).andExpect(status().isPayloadTooLarge());
        mvc.perform(get(path + "/document").header("Authorization", student))
                .andExpect(status().isOk()).andExpect(content().bytes(valid));
    }

    @Test
    void rejectsActivePdfAndPreservesTheExistingDocument() throws Exception {
        String owner = teacher();
        String path = COURSES + "/" + createCourse(owner);
        byte[] valid = pdf("Support normal");
        upload(path, owner, valid).andExpect(status().isOk());
        try (var doc = org.apache.pdfbox.Loader.loadPDF(valid); var out = new ByteArrayOutputStream()) {
            doc.getDocumentCatalog().setOpenAction(new PDActionJavaScript("/* test */"));
            doc.save(out);
            upload(path, owner, out.toByteArray()).andExpect(status().isUnprocessableEntity());
        }
        mvc.perform(get(path + "/document").header("Authorization", owner))
                .andExpect(status().isOk()).andExpect(content().bytes(valid));
    }

    @Test
    void missingKeyDoesNotPreventStartupOrCreateFakeContent() throws Exception {
        String teacher = teacher();
        String student = student();
        long id = createCourse(teacher);
        upload(COURSES + "/" + id, teacher, pdf("Les matrices")).andExpect(status().isOk());
        for (String path : new String[]{"/api/ai/chat", "/api/ai/summary", "/api/quizzes/generate"}) {
            String request = """
                    {"courseId":%d,"question":"Calcul ?","detailLevel":"SHORT","questionCount":5,"difficulty":"EASY"}
                    """.formatted(id);
            mvc.perform(post(path).header("Authorization", student)
                            .contentType(MediaType.APPLICATION_JSON).content(request))
                    .andExpect(status().isServiceUnavailable())
                    .andExpect(jsonPath("$.detail").value(org.hamcrest.Matchers.containsString("OPENAI_API_KEY")));
        }
    }

    private ResultActions upload(String path, String actor, byte[] bytes) throws Exception {
        var file = new MockMultipartFile("file", "../../cours.pdf", "application/pdf", bytes);
        return mvc.perform(multipart(path + "/document").file(file).header("Authorization", actor));
    }

    static byte[] pdf(String text) throws Exception {
        try (var pdf = new PDDocument(); var out = new ByteArrayOutputStream()) {
            var page = new PDPage();
            pdf.addPage(page);
            if (text != null) {
                try (var stream = new PDPageContentStream(pdf, page)) {
                    stream.beginText();
                    stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 12);
                    stream.newLineAtOffset(50, 700);
                    for (String line : text.lines().toList()) {
                        stream.showText(line);
                        stream.newLineAtOffset(0, -18);
                    }
                    stream.endText();
                }
            }
            pdf.save(out);
            return out.toByteArray();
        }
    }
}
