package com.eduassist.service;

import com.eduassist.dto.CourseRequest;
import com.eduassist.dto.CourseResponse;
import com.eduassist.dto.DocumentResponse;
import com.eduassist.entity.Course;
import com.eduassist.entity.User;
import com.eduassist.enums.Role;
import com.eduassist.repository.CourseRepository;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly = true)
public class CourseService {
    private final CourseRepository courses;
    private final PdfStorage storage;

    public CourseService(CourseRepository courses, PdfStorage storage) {
        this.courses = courses;
        this.storage = storage;
    }

    public List<CourseResponse> list(User actor) {
        return courses.catalog(actor.getRole() == Role.TEACHER ? actor.getId() : null);
    }

    public CourseResponse get(Long id, User actor) {
        return CourseResponse.from(access(id, actor, false));
    }

    public Course support(Long id, User actor) {
        Course course = access(id, actor, false);
        if (course.getPdfPath() == null || course.getExtractedContent() == null
                || course.getExtractedContent().isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,
                    "Ce cours ne contient pas encore de support PDF avec du texte exploitable.");
        }
        return course;
    }

    @Transactional
    public CourseResponse create(CourseRequest request, User actor) {
        requireTeacher(actor);
        Course course = new Course(actor, request.title(), request.description(), request.subject());
        return CourseResponse.from(courses.saveAndFlush(course));
    }

    @Transactional
    public CourseResponse update(Long id, CourseRequest request, User actor) {
        Course course = access(id, actor, true);
        course.revise(request.title(), request.description(), request.subject());
        courses.flush();
        return CourseResponse.from(course);
    }

    @Transactional
    public void delete(Long id, User actor) {
        Course course = access(id, actor, true);
        storage.deleteAfterCommit(course.getPdfPath());
        courses.delete(course);
    }

    @Transactional(rollbackFor = IOException.class)
    public DocumentResponse upload(Long id, MultipartFile file, User actor) throws IOException {
        Course course = access(id, actor, true);
        var document = storage.store(file);
        // Réserver de la place pour les autres paramètres de la requête préparée.
        if (document.text().getBytes(StandardCharsets.UTF_8).length + 1024 > courses.maxPacketBytes()) {
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE,
                    "Le texte extrait dépasse la limite de MariaDB (max_allowed_packet).");
        }
        storage.deleteAfterCommit(course.getPdfPath());
        course.attach(document.name(), document.text());
        return new DocumentResponse(id, document.text().length());
    }

    public byte[] download(Long id, User actor) throws IOException {
        return storage.read(access(id, actor, false).getPdfPath());
    }

    private Course access(Long id, User actor, boolean write) {
        if (write) {
            requireTeacher(actor);
        }
        var found = write ? courses.findForUpdate(id) : courses.findById(id);
        Course course = found.orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Cours introuvable."));
        if (actor.getRole() == Role.TEACHER && !actor.getId().equals(course.getTeacher().getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Ce cours appartient à un autre enseignant.");
        }
        return course;
    }

    private void requireTeacher(User actor) {
        if (actor.getRole() != Role.TEACHER) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Accès réservé aux enseignants.");
        }
    }
}
