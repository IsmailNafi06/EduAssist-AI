package com.eduassist.service;

import java.io.IOException;
import java.io.Writer;
import java.nio.file.Files;
import java.nio.file.LinkOption;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.UUID;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.text.PDFTextStripper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PdfStorage {
    private static final Logger LOG = LoggerFactory.getLogger(PdfStorage.class);
    private static final int MAX_BYTES = 10 * 1024 * 1024;
    private static final int MAX_CHARACTERS = 2_000_000;
    private static final byte[] SIGNATURE = {'%', 'P', 'D', 'F', '-'};
    private final Path directory;

    public PdfStorage(@Value("${app.upload-dir}") String directory) {
        this.directory = Path.of(directory).toAbsolutePath().normalize();
    }

    public record StoredPdf(String name, String text) {}

    public StoredPdf store(MultipartFile file) throws IOException {
        if (file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Le fichier est vide.");
        }
        if (file.getSize() > MAX_BYTES) {
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "Le PDF dépasse 10 Mo.");
        }
        byte[] bytes = file.getBytes();
        if (!Arrays.equals(Arrays.copyOf(bytes, SIGNATURE.length), SIGNATURE)) {
            throw new ResponseStatusException(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "Un fichier PDF est requis.");
        }
        String text = extract(bytes);
        Files.createDirectories(directory);
        String name = UUID.randomUUID() + ".pdf";
        Path target = resolve(name);
        Files.createFile(target);
        // Une annulation SQL ne doit pas laisser un fichier sans cours.
        deleteOnCompletion(name, TransactionSynchronization.STATUS_ROLLED_BACK);
        Files.write(target, bytes);
        return new StoredPdf(name, text);
    }

    private String extract(byte[] bytes) {
        try (var pdf = Loader.loadPDF(bytes)) {
            if (pdf.isEncrypted()) {
                throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY, "Le PDF est protégé.");
            }
            var text = new StringBuilder();
            var output = new Writer() {
                @Override
                public void write(char[] data, int offset, int length) {
                    if (text.length() + length > MAX_CHARACTERS) {
                        throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "Trop de texte dans le PDF.");
                    }
                    text.append(data, offset, length);
                }

                @Override public void flush() {}
                @Override public void close() {}
            };
            new PDFTextStripper().writeText(pdf, output);
            String content = text.toString().strip();
            if (content.isBlank()) {
                throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,
                        "Aucun texte extractible. Pour un document scanné, appliquez un OCR avant l’import.");
            }
            return content;
        } catch (IOException | IllegalArgumentException ex) {
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY, "PDF illisible ou protégé.");
        }
    }

    public byte[] read(String name) throws IOException {
        if (name == null || !Files.isRegularFile(resolve(name), LinkOption.NOFOLLOW_LINKS)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Document introuvable.");
        }
        return Files.readAllBytes(resolve(name));
    }

    public void deleteAfterCommit(String name) {
        if (name != null) {
            deleteOnCompletion(name, TransactionSynchronization.STATUS_COMMITTED);
        }
    }

    private void deleteOnCompletion(String name, int expectedStatus) {
        Path file = resolve(name);
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                if (status == expectedStatus) {
                    try {
                        Files.deleteIfExists(file);
                    } catch (IOException ex) {
                        LOG.warn("Suppression impossible pour {}", name, ex);
                    }
                }
            }
        });
    }

    private Path resolve(String name) {
        if (!name.matches("[a-f0-9-]{36}\\.pdf")) {
            throw new IllegalStateException("Nom de document invalide.");
        }
        return directory.resolve(name);
    }
}
