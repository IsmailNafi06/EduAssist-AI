package com.eduassist.controller;

import com.eduassist.dto.CourseRequest;
import com.eduassist.dto.CourseResponse;
import com.eduassist.dto.DocumentResponse;
import com.eduassist.service.AuthService;
import com.eduassist.service.CourseService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import java.io.IOException;
import java.net.URI;
import java.util.List;
import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/courses")
@SecurityRequirement(name = "jwt")
public class CourseController {
    private final CourseService courses;
    private final AuthService auth;

    public CourseController(CourseService courses, AuthService auth) {
        this.courses = courses;
        this.auth = auth;
    }

    @GetMapping
    public List<CourseResponse> list(@AuthenticationPrincipal Jwt token) {
        return courses.list(auth.currentUser(token));
    }

    @GetMapping("/{id}")
    public CourseResponse get(@PathVariable Long id, @AuthenticationPrincipal Jwt token) {
        return courses.get(id, auth.currentUser(token));
    }

    @PostMapping
    public ResponseEntity<CourseResponse> create(@Valid @RequestBody CourseRequest request,
                                                  @AuthenticationPrincipal Jwt token) {
        var course = courses.create(request, auth.currentUser(token));
        return ResponseEntity.created(URI.create("/api/courses/" + course.id())).body(course);
    }

    @PutMapping("/{id}")
    public CourseResponse update(@PathVariable Long id, @Valid @RequestBody CourseRequest request,
                                 @AuthenticationPrincipal Jwt token) {
        return courses.update(id, request, auth.currentUser(token));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id, @AuthenticationPrincipal Jwt token) {
        courses.delete(id, auth.currentUser(token));
    }

    @PostMapping(value = "/{id}/document", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public DocumentResponse upload(@PathVariable Long id, @RequestPart("file") MultipartFile file,
                                   @AuthenticationPrincipal Jwt token) throws IOException {
        return courses.upload(id, file, auth.currentUser(token));
    }

    @GetMapping(value = "/{id}/document", produces = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<byte[]> download(@PathVariable Long id, @AuthenticationPrincipal Jwt token)
            throws IOException {
        byte[] data = courses.download(id, auth.currentUser(token));
        return ResponseEntity.ok().contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"cours-" + id + ".pdf\"")
                .body(data);
    }
}
