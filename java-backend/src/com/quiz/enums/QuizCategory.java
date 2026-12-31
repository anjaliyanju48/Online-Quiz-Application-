package com.quiz.enums;

/**
 * Enum representing available quiz categories, along with metadata
 * such as display name, short code, description, and default duration.
 */
public enum QuizCategory {
    JAVA_PROGRAMMING(
        "JAVA",
        "Java Programming",
        "Core Java, OOP, Threads, Timers, Enums, and Wrapper Classes.",
        10
    ),
    DATA_STRUCTURES(
        "DSA",
        "Data Structures",
        "Arrays, stacks, queues, linked lists, trees, graphs, and complexity.",
        10
    ),
    GENERAL_KNOWLEDGE(
        "GK",
        "General Knowledge",
        "Computing history, science milestones, technology, and trivia.",
        10
    );

    private final String code;
    private final String displayName;
    private final String description;
    private final Integer defaultDurationMinutes;

    QuizCategory(String code, String displayName, String description, Integer defaultDurationMinutes) {
        this.code = code;
        this.displayName = displayName;
        this.description = description;
        this.defaultDurationMinutes = defaultDurationMinutes;
    }

    public String getCode() {
        return code;
    }

    public String getDisplayName() {
        return displayName;
    }

    public String getDescription() {
        return description;
    }

    public Integer getDefaultDurationMinutes() {
        return defaultDurationMinutes;
    }

    public static QuizCategory fromName(String raw) {
        if (raw == null) {
            throw new IllegalArgumentException("Quiz category cannot be null.");
        }
        String normalized = raw.trim().toUpperCase().replace(" ", "_");
        for (QuizCategory category : values()) {
            if (category.name().equals(normalized) || category.code.equalsIgnoreCase(raw.trim())) {
                return category;
            }
        }
        throw new IllegalArgumentException("Unsupported quiz category: " + raw);
    }
}
