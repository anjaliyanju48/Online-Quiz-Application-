package com.quiz.db;

import com.quiz.enums.DifficultyLevel;
import com.quiz.enums.QuestionType;
import com.quiz.enums.QuizCategory;
import com.quiz.model.Question;
import com.quiz.model.QuizResult;

import java.sql.*;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.stream.Collectors;

/**
 * Data Access Object supporting both MySQL (via JDBC PreparedStatements)
 * and thread-safe in-memory fallback storage for instant local execution.
 */
public class QuizRepository {
    private final Boolean useMySql;
    private final List<Question> memoryQuestions = new CopyOnWriteArrayList<>();
    private final AtomicInteger idGenerator = new AtomicInteger(100);

    public QuizRepository() {
        this.useMySql = DatabaseConfig.isDatabaseAvailable();
        if (Boolean.TRUE.equals(useMySql)) {
            System.out.println("[QuizRepository] Connected to MySQL via JDBC.");
        } else {
            System.out.println("[QuizRepository] MySQL not configured; running with pre-seeded in-memory repository.");
            seedMemoryQuestions();
        }
    }

    private void seedMemoryQuestions() {
        memoryQuestions.add(new Question(
            idGenerator.incrementAndGet(),
            QuizCategory.JAVA_PROGRAMMING,
            "Which method must be overridden when implementing the Runnable interface?",
            null,
            Arrays.asList("start()", "run()", "execute()", "init()"),
            1,
            DifficultyLevel.EASY,
            QuestionType.CONCEPTUAL,
            1,
            "Runnable declares a single abstract method run()."
        ));
        memoryQuestions.add(new Question(
            idGenerator.incrementAndGet(),
            QuizCategory.JAVA_PROGRAMMING,
            "Which package contains Timer and TimerTask in Java?",
            null,
            Arrays.asList("java.time", "java.util", "java.lang", "java.nio"),
            1,
            DifficultyLevel.EASY,
            QuestionType.MULTIPLE_CHOICE,
            1,
            "Timer and TimerTask reside in java.util."
        ));
        memoryQuestions.add(new Question(
            idGenerator.incrementAndGet(),
            QuizCategory.DATA_STRUCTURES,
            "Which data structure follows the Last-In, First-Out (LIFO) principle?",
            null,
            Arrays.asList("Queue", "Stack", "Binary Heap", "Hash Table"),
            1,
            DifficultyLevel.EASY,
            QuestionType.CONCEPTUAL,
            1,
            "A Stack pushes and pops from the same top end."
        ));
        memoryQuestions.add(new Question(
            idGenerator.incrementAndGet(),
            QuizCategory.GENERAL_KNOWLEDGE,
            "Who invented the World Wide Web in 1989?",
            null,
            Arrays.asList("Alan Turing", "Tim Berners-Lee", "Vint Cerf", "Dennis Ritchie"),
            1,
            DifficultyLevel.EASY,
            QuestionType.MULTIPLE_CHOICE,
            1,
            "Tim Berners-Lee invented the Web at CERN in 1989."
        ));
    }

    public List<Question> findByCategory(QuizCategory category) {
        if (Boolean.FALSE.equals(useMySql)) {
            return memoryQuestions.stream()
                .filter(q -> q.getCategory() == category)
                .collect(Collectors.toList());
        }

        List<Question> results = new ArrayList<>();
        String sql = "SELECT id, category_code, question_text, code_snippet, option_a, option_b, option_c, option_d, "
            + "correct_index, difficulty, question_type, marks, explanation FROM questions WHERE category_code = ?";

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, category.name());
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    results.add(new Question(
                        Integer.valueOf(rs.getInt("id")),
                        QuizCategory.fromName(rs.getString("category_code")),
                        rs.getString("question_text"),
                        rs.getString("code_snippet"),
                        Arrays.asList(
                            rs.getString("option_a"),
                            rs.getString("option_b"),
                            rs.getString("option_c"),
                            rs.getString("option_d")
                        ),
                        Integer.valueOf(rs.getInt("correct_index")),
                        DifficultyLevel.fromString(rs.getString("difficulty")),
                        QuestionType.fromString(rs.getString("question_type")),
                        Integer.valueOf(rs.getInt("marks")),
                        rs.getString("explanation")
                    ));
                }
            }
        } catch (SQLException ex) {
            System.err.println("[QuizRepository] SQL read error: " + ex.getMessage());
        }
        return results;
    }

    public void saveQuestion(Question question) {
        if (Boolean.FALSE.equals(useMySql)) {
            memoryQuestions.add(question);
            return;
        }
        String sql = "INSERT INTO questions (category_code, question_text, code_snippet, option_a, option_b, option_c, option_d, "
            + "correct_index, difficulty, question_type, marks, explanation) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, question.getCategory().name());
            ps.setString(2, question.getQuestionText());
            ps.setString(3, question.getCodeSnippet());
            ps.setString(4, question.getOptions().get(0));
            ps.setString(5, question.getOptions().get(1));
            ps.setString(6, question.getOptions().get(2));
            ps.setString(7, question.getOptions().get(3));
            ps.setInt(8, question.getCorrectAnswerIndex());
            ps.setString(9, question.getDifficulty().name());
            ps.setString(10, question.getQuestionType().name());
            ps.setInt(11, question.getMarks());
            ps.setString(12, question.getExplanation());
            ps.executeUpdate();
        } catch (SQLException ex) {
            System.err.println("[QuizRepository] SQL insert error: " + ex.getMessage());
        }
    }

    public void saveResult(QuizResult result) {
        if (Boolean.FALSE.equals(useMySql)) {
            return;
        }
        String sql = "INSERT INTO quiz_attempts (student_name, usn, category_code, total_questions, correct_answers, "
            + "wrong_answers, unanswered_questions, score, percentage, auto_submitted) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, result.getStudentName());
            ps.setString(2, result.getUsn());
            ps.setString(3, result.getCategory().name());
            ps.setInt(4, result.getTotalQuestions());
            ps.setInt(5, result.getCorrectAnswers());
            ps.setInt(6, result.getWrongAnswers());
            ps.setInt(7, result.getUnansweredQuestions());
            ps.setInt(8, result.getFinalScore());
            ps.setDouble(9, result.getPercentage());
            ps.setBoolean(10, result.isAutoSubmitted());
            ps.executeUpdate();
        } catch (SQLException ex) {
            System.err.println("[QuizRepository] SQL result save error: " + ex.getMessage());
        }
    }
}
