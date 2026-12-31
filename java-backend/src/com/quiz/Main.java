package com.quiz;

import com.quiz.concurrency.QuizEvaluatorTask;
import com.quiz.concurrency.QuizSessionThread;
import com.quiz.concurrency.QuizTimerManager;
import com.quiz.db.QuizRepository;
import com.quiz.enums.QuizCategory;
import com.quiz.model.Question;
import com.quiz.model.QuizSession;
import com.quiz.server.QuizHttpServer;

import java.io.IOException;
import java.util.List;
import java.util.concurrent.CountDownLatch;

/**
 * Entry point launching both the embedded HTTP server and a quick console demonstration
 * of Java Threads, Timer/TimerTask, Enums, and Wrapper Classes.
 */
public class Main {
    public static void main(String[] args) throws IOException, InterruptedException {
        QuizRepository repository = new QuizRepository();

        // Start embedded HTTP Server on port 8080
        int port = 8080;
        QuizHttpServer httpServer = new QuizHttpServer(port, repository);
        httpServer.start();
        System.out.println("Java Quiz HTTP Server started on http://localhost:" + port);

        // Demonstrate Threads, Timer/TimerTask, Enums, and Wrapper Classes
        if (args.length > 0 && "--demo".equals(args[0])) {
            runConcurrencyDemo(repository);
        }
    }

    private static void runConcurrencyDemo(QuizRepository repository) throws InterruptedException {
        QuizCategory category = QuizCategory.JAVA_PROGRAMMING;
        List<Question> questions = repository.findByCategory(category);
        Integer demoDurationSeconds = Integer.valueOf(5); // 5-second demo timer

        QuizSession session = new QuizSession("DEMO-01", "Anjali Rao", "1MS22CS014", category, demoDurationSeconds);
        if (!questions.isEmpty()) {
            session.recordAnswer(questions.get(0).getId(), Integer.valueOf(1));
        }

        CountDownLatch finished = new CountDownLatch(1);
        QuizTimerManager timerManager = new QuizTimerManager(
            session,
            remaining -> System.out.println("Countdown: " + QuizTimerManager.formatSeconds(remaining)),
            expiredSession -> {
                Thread evalThread = new Thread(new QuizEvaluatorTask(expiredSession, questions, result -> {
                    System.out.println("Auto-Evaluated Score: " + result.getFinalScore() + "/" + result.getMaxScore()
                        + " (" + result.getPercentage() + "%) - Passed: " + result.isPassed());
                    repository.saveResult(result);
                    finished.countDown();
                }), "EvaluatorThread");
                evalThread.start();
            }
        );

        QuizSessionThread sessionThread = new QuizSessionThread(session, timerManager);
        sessionThread.start();
        finished.await();
        sessionThread.join();
    }
}
