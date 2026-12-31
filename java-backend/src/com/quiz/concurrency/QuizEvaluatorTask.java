package com.quiz.concurrency;

import com.quiz.model.Question;
import com.quiz.model.QuizResult;
import com.quiz.model.QuizSession;

import java.util.List;
import java.util.Map;
import java.util.function.Consumer;

/**
 * Runnable worker task that evaluates a student's submitted answers off the main thread
 * using Wrapper Classes (Integer, Double, Boolean) for score calculation.
 */
public class QuizEvaluatorTask implements Runnable {
    private final QuizSession session;
    private final List<Question> questions;
    private final Consumer<QuizResult> onResultReady;

    public QuizEvaluatorTask(
        QuizSession session,
        List<Question> questions,
        Consumer<QuizResult> onResultReady
    ) {
        this.session = session;
        this.questions = questions;
        this.onResultReady = onResultReady;
    }

    @Override
    public void run() {
        Integer correct = Integer.valueOf(0);
        Integer wrong = Integer.valueOf(0);
        Integer unanswered = Integer.valueOf(0);
        Integer finalScore = Integer.valueOf(0);
        Integer maxScore = Integer.valueOf(0);

        Map<Integer, Integer> answers = session.getStudentAnswers();

        for (Question q : questions) {
            maxScore = Integer.valueOf(maxScore + q.getMarks());
            Integer selected = answers.get(q.getId());

            if (selected == null) {
                unanswered = Integer.valueOf(unanswered + 1);
            } else if (Boolean.TRUE.equals(q.isCorrectAnswer(selected))) {
                correct = Integer.valueOf(correct + 1);
                finalScore = Integer.valueOf(finalScore + q.getMarks());
            } else {
                wrong = Integer.valueOf(wrong + 1);
            }
        }

        QuizResult result = new QuizResult(
            session.getStudentName(),
            session.getUsn(),
            session.getCategory(),
            Integer.valueOf(questions.size()),
            correct,
            wrong,
            unanswered,
            finalScore,
            maxScore,
            session.isAutoSubmitted()
        );

        if (onResultReady != null) {
            onResultReady.accept(result);
        }
    }
}
