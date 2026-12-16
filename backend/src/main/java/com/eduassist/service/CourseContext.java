package com.eduassist.service;

import java.text.Normalizer;
import java.util.*;
import java.util.stream.IntStream;

record CourseContext(List<String> sections, int total) {
    private static final int SECTION_SIZE = 1500;
    private static final int MAX_SECTIONS = 12;
    private static final Set<String> STOP = Set.of("dans", "pour", "avec", "quel", "quelle", "comment",
            "quels", "sont", "cette", "explique", "cours", "plus", "pourquoi", "fait", "faire");

    boolean partial() {
        return sections.size() < total;
    }

    // Un échantillon réparti sur le document, première et dernière sections incluses.
    static CourseContext overview(String content) {
        List<String> parts = split(content);
        if (parts.size() <= MAX_SECTIONS) {
            return new CourseContext(parts, parts.size());
        }
        return new CourseContext(IntStream.range(0, MAX_SECTIONS)
                .mapToObj(i -> parts.get(i * (parts.size() - 1) / (MAX_SECTIONS - 1)))
                .toList(), parts.size());
    }

    static CourseContext search(String content, String query) {
        List<String> parts = split(content);
        if (parts.size() <= MAX_SECTIONS) {
            return new CourseContext(parts, parts.size());
        }
        Set<String> terms = terms(query);
        int[] scores = parts.stream().mapToInt(part -> {
            Set<String> words = terms(part);
            words.retainAll(terms);
            return words.size();
        }).toArray();
        if (Arrays.stream(scores).sum() == 0) {
            return overview(content);
        }
        return new CourseContext(IntStream.range(0, scores.length).boxed()
                .sorted(Comparator.comparingInt((Integer i) -> scores[i]).reversed())
                .limit(MAX_SECTIONS).sorted().map(parts::get).toList(), parts.size());
    }

    private static Set<String> terms(String input) {
        String normalized = Normalizer.normalize(input.toLowerCase(Locale.ROOT), Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "");
        Set<String> words = new HashSet<>(Arrays.asList(normalized.split("[^\\p{L}\\p{N}]+")));
        words.removeIf(word -> word.length() < 2 || STOP.contains(word));
        return words;
    }

    private static List<String> split(String text) {
        List<String> parts = new ArrayList<>();
        for (int start = 0; start < text.length();) {
            int end = Math.min(start + SECTION_SIZE, text.length());
            if (end < text.length()) {
                int boundary = text.lastIndexOf(' ', end - 1);
                if (boundary > start + SECTION_SIZE / 2) {
                    end = boundary + 1;
                } else if (Character.isHighSurrogate(text.charAt(end - 1))) {
                    end--;
                }
            }
            parts.add(text.substring(start, end));
            start = end;
        }
        return parts;
    }
}
