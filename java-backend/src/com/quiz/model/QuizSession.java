package com.quiz.model;

import com.quiz.enums.QuizCategory;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Thread-safe quiz session state utilizing Java Wrapper Classes
 * (Integer, Double, Boolean) and ConcurrentHashMap for concurrent access.
 */
public class QuizSession {
    private final String sessionId;
    private final String studentName;
    private final String usn;
    private final QuizCategory category;
    private final Integer durationSeconds;
    private volatile Integer remainingSeconds;
    private volatile Boolean active;
    private volatile Boolean submitted;
    private volatile Boolean autoSubmitted;
    private final Map<Integer, Integer> studentAnswers;

    public QuizSession(
        String sessionId,
        String studentName,
        String usn,
        QuizCategory category,
        Integer durationSeconds
    ) {
        this.sessionId = sessionId;
        this.studentName = studentName;
        this.usn = usn.toUpperCase();
        this.category = category;
        this.durationSeconds = durationSeconds;
        this.remainingSeconds = durationSeconds;
        this.active = Boolean.TRUE;
        this.submitted = Boolean.FALSE;
        this.autoSubmitted = Boolean.FALSE;
        this.studentAnswers = new ConcurrentHashMap<>();
    }

    public synchronized void recordAnswer(Integer questionId, Integer selectedOptionIndex) {
        if (Boolean.FALSE.equals(active) || Boolean.TRUE.equals(submitted)) {
            return;
        }
        if (selectedOptionIndex == null) {
            studentAnswers.remove(questionId);
        } else if (selectedOptionIndex >= 0 && selectedOptionIndex <= 3) {
            studentAnswers.put(questionId, selectedOptionIndex);
        }
    }

    public synchronized void decrementRemainingSecond() {
        if (remainingSeconds > 0) {
            remainingSeconds = Integer.valueOf(remainingSeconds - 1);
        }
    }

    public synchronized void markSubmitted(Boolean isAutoSubmit) {
        this.submitted = Boolean.TRUE;
        this.active = Boolean.FALSE;
        this.autoSubmitted = isAutoSubmit != null ? isAutoSubmit : Boolean.FALSE;
    }

    public Double getElapsedMinutes() {
        int elapsed = durationSeconds - remainingSeconds;
        return Double.valueOf(Math.round((elapsed / 60.0) * 100.0) / 100.0);
    }

    public String getSessionId() { return sessionId; }
    public String getStudentName() { return studentName; }
    public String getUsn() { return usn; }
    public QuizCategory getCategory() { return category; }
    public Integer getDurationSeconds() { return durationSeconds; }
    public Integer getRemainingSeconds() { return remainingSeconds; }
    public Boolean isActive() { return active; }
    public Boolean isSubmitted() { return submitted; }
    public Boolean isAutoSubmitted() { return autoSubmitted; }
    public Map<Integer, Integer> getStudentAnswers() { return studentAnswers; }
}
