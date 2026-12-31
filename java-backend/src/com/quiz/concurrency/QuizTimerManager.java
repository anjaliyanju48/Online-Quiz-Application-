package com.quiz.concurrency;

import com.quiz.model.QuizSession;

import java.util.Timer;
import java.util.TimerTask;
import java.util.function.Consumer;

/**
 * Manages the 10-minute quiz countdown using java.util.Timer and java.util.TimerTask.
 * Automatically triggers submission callback when remaining seconds reach zero.
 */
public class QuizTimerManager {
    private final QuizSession session;
    private final Timer timer;
    private final Consumer<QuizSession> onExpireCallback;
    private final Consumer<Integer> onTickCallback;
    private Boolean running;

    public QuizTimerManager(
        QuizSession session,
        Consumer<Integer> onTickCallback,
        Consumer<QuizSession> onExpireCallback
    ) {
        this.session = session;
        this.timer = new Timer("QuizTimer-" + session.getSessionId(), true);
        this.onTickCallback = onTickCallback;
        this.onExpireCallback = onExpireCallback;
        this.running = Boolean.FALSE;
    }

    public synchronized void startCountdown() {
        if (Boolean.TRUE.equals(running)) {
            return;
        }
        running = Boolean.TRUE;

        TimerTask countdownTask = new TimerTask() {
            @Override
            public void run() {
                if (Boolean.TRUE.equals(session.isSubmitted()) || Boolean.FALSE.equals(session.isActive())) {
                    stopCountdown();
                    return;
                }

                session.decrementRemainingSecond();
                Integer left = session.getRemainingSeconds();

                if (onTickCallback != null) {
                    onTickCallback.accept(left);
                }

                if (left <= 0) {
                    System.out.println("[TimerTask] Time expired for session " + session.getSessionId() + ". Auto-submitting...");
                    session.markSubmitted(Boolean.TRUE);
                    stopCountdown();
                    if (onExpireCallback != null) {
                        onExpireCallback.accept(session);
                    }
                }
            }
        };

        // Fire every 1000 ms after an initial 1000 ms delay
        timer.scheduleAtFixedRate(countdownTask, 1000L, 1000L);
    }

    public synchronized void stopCountdown() {
        if (Boolean.TRUE.equals(running)) {
            running = Boolean.FALSE;
            timer.cancel();
            timer.purge();
        }
    }

    public static String formatSeconds(Integer totalSeconds) {
        int safe = Math.max(0, totalSeconds != null ? totalSeconds : 0);
        int mins = safe / 60;
        int secs = safe % 60;
        return String.format("%02d:%02d", mins, secs);
    }
}
