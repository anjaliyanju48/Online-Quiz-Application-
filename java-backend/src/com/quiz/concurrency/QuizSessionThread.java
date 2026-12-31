package com.quiz.concurrency;

import com.quiz.model.QuizSession;

/**
 * Independent Java Thread managing the lifecycle of a student's quiz session.
 * Coordinates with QuizTimerManager to keep the session responsive and thread-safe.
 */
public class QuizSessionThread extends Thread {
    private final QuizSession session;
    private final QuizTimerManager timerManager;

    public QuizSessionThread(
        QuizSession session,
        QuizTimerManager timerManager
    ) {
        super("QuizSessionThread-" + session.getUsn());
        this.session = session;
        this.timerManager = timerManager;
    }

    @Override
    public void run() {
        System.out.println(
            "[" + getName() + "] Started session for " + session.getStudentName()
            + " | Category: " + session.getCategory().getDisplayName()
            + " | Duration: " + QuizTimerManager.formatSeconds(session.getDurationSeconds())
        );

        timerManager.startCountdown();

        try {
            while (Boolean.TRUE.equals(session.isActive()) && Boolean.FALSE.equals(session.isSubmitted())) {
                Thread.sleep(500L);
            }
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            System.out.println("[" + getName() + "] Session interrupted. Cleaning up timer.");
        } finally {
            timerManager.stopCountdown();
            System.out.println("[" + getName() + "] Session closed cleanly. Submitted=" + session.isSubmitted());
        }
    }

    public QuizSession getSession() {
        return session;
    }
}
