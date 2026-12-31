package com.quiz.enums;

/**
 * Enum representing supported question formats in the Online Quiz Application.
 */
public enum QuestionType {
    MULTIPLE_CHOICE("Multiple Choice"),
    CODE_OUTPUT("Code Output"),
    CONCEPTUAL("Conceptual");

    private final String label;

    QuestionType(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }

    public static QuestionType fromString(String raw) {
        if (raw == null) {
            return MULTIPLE_CHOICE;
        }
        try {
            return valueOf(raw.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            return MULTIPLE_CHOICE;
        }
    }
}
