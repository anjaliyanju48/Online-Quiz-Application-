package com.quiz.enums;

/**
 * Enum defining question difficulty levels and associated weight multipliers.
 */
public enum DifficultyLevel {
    EASY("Easy", 1.0),
    MEDIUM("Medium", 1.5),
    HARD("Hard", 2.0);

    private final String label;
    private final Double weightMultiplier;

    DifficultyLevel(String label, Double weightMultiplier) {
        this.label = label;
        this.weightMultiplier = weightMultiplier;
    }

    public String getLabel() {
        return label;
    }

    public Double getWeightMultiplier() {
        return weightMultiplier;
    }

    public static DifficultyLevel fromString(String raw) {
        if (raw == null) {
            return MEDIUM;
        }
        try {
            return valueOf(raw.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            return MEDIUM;
        }
    }
}
