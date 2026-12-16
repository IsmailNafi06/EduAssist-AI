package com.eduassist.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.List;

public final class AiDtos {
    private AiDtos() {}

    public enum DetailLevel { SHORT, STANDARD, DETAILED }
    public enum Speaker { USER, ASSISTANT }

    public record Message(@NotNull Speaker role, @NotBlank @Size(max = 1000) String content) {}

    public record ChatRequest(@NotNull @Positive Long courseId, @NotBlank @Size(max = 1500) String question,
                              @Size(max = 6) List<@NotNull @Valid Message> history) {}

    public record ChatResponse(Long courseId, String answer, boolean foundInCourse,
                               String additionalKnowledge, boolean partialCoverage) {}

    public record SummaryRequest(@NotNull @Positive Long courseId, @NotNull DetailLevel detailLevel) {}

    public record SummaryResponse(Long courseId, DetailLevel detailLevel, String markdown,
                                  boolean partialCoverage, int sectionsUsed, int totalSections) {}
}
