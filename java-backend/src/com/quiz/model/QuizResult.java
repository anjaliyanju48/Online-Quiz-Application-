package com.quiz.model;

import com.quiz.enums.QuizCategory;

/**
 * Immutable evaluation summary demonstrating Integer, Double, and Boolean Wrapper Classes.
 */
public class QuizResult {
    private final String studentName;
    private final String usn;
    private final QuizCategory category;
    private final Integer totalQuestions;
    private final Integer correctAnswers;
    private final Integer wrongAnswers;
    private final Integer unansweredQuestions;
    private final Integer finalScore;
    private final Integer maxScore;
    private final Double percentage;
    private final Boolean passed;
    private final Boolean autoSubmitted;
    private final String performanceMessage;

    public QuizResult(
        String studentName,
        String usn,
        QuizCategory category,
        Integer totalQuestions,
        Integer correctAnswers,
        Integer wrongAnswers,
        Integer unansweredQuestions,
        Integer finalScore,
        Integer maxScore,
        Boolean autoSubmitted
    ) {
        this.studentName = studentName;
        this.usn = usn;
        this.category = category;
        this.totalQuestions = totalQuestions;
        this.correctAnswers = correctAnswers;
        this.wrongAnswers = wrongAnswers;
        this.unansweredQuestions = unansweredQuestions;
        this.finalScore = finalScore;
        this.maxScore = maxScore;
        this.autoSubmitted = autoSubmitted;

        double rawPct = (maxScore != null && maxScore > 0)
            ? (finalScore.doubleValue() / maxScore.doubleValue()) * 100.0
            : 0.0;
        this.percentage = Double.valueOf(Math.round(rawPct * 100.0) / 100.0);
        this.passed = Boolean.valueOf(this.percentage >= 50.0);
        this.performanceMessage = resolveMessage(this.percentage);
    }

    private String resolveMessage(Double pct) {
        if (pct >= 90.0) return "Outstanding mastery. Strong command of this subject.";
        if (pct >= 75.0) return "Great job. Solid grasp of the core concepts.";
        if (pct >= 50.0) return "Good effort. Review missed questions to score higher.";
        return "Keep practicing. Revise the topic explanations and retake the quiz.";
    }

    public String getStudentName() { return studentName; }
    public String getUsn() { return usn; }
    public QuizCategory getCategory() { return category; }
    public Integer getTotalQuestions() { return totalQuestions; }
    public Integer getCorrectAnswers() { return correctAnswers; }
    public Integer getWrongAnswers() { return wrongAnswers; }
    public Integer getUnansweredQuestions() { return unansweredQuestions; }
    public Integer getFinalScore() { return finalScore; }
    public Integer getMaxScore() { return maxScore; }
    public Double getPercentage() { return percentage; }
    public Boolean isPassed() { return passed; }
    public Boolean isAutoSubmitted() { return autoSubmitted; }
    public String getPerformanceMessage() { return performanceMessage; }
}
