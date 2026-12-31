package com.quiz.model;

import com.quiz.enums.DifficultyLevel;
import com.quiz.enums.QuestionType;
import com.quiz.enums.QuizCategory;

import java.util.Arrays;
import java.util.List;

/**
 * Domain model for a single multiple-choice question.
 * Uses Wrapper Classes (Integer, Boolean) and Java Enums for type safety.
 */
public class Question {
    private Integer id;
    private QuizCategory category;
    private String questionText;
    private String codeSnippet;
    private List<String> options;
    private Integer correctAnswerIndex;
    private DifficultyLevel difficulty;
    private QuestionType questionType;
    private Integer marks;
    private String explanation;

    public Question(
        Integer id,
        QuizCategory category,
        String questionText,
        String codeSnippet,
        List<String> options,
        Integer correctAnswerIndex,
        DifficultyLevel difficulty,
        QuestionType questionType,
        Integer marks,
        String explanation
    ) {
        if (options == null || options.size() != 4) {
            throw new IllegalArgumentException("Every question must contain exactly 4 options.");
        }
        if (correctAnswerIndex == null || correctAnswerIndex < 0 || correctAnswerIndex > 3) {
            throw new IllegalArgumentException("Correct answer index must be between 0 and 3.");
        }
        this.id = id;
        this.category = category;
        this.questionText = questionText;
        this.codeSnippet = codeSnippet;
        this.options = Arrays.asList(options.toArray(new String[0]));
        this.correctAnswerIndex = correctAnswerIndex;
        this.difficulty = difficulty;
        this.questionType = questionType;
        this.marks = (marks != null && marks > 0) ? marks : Integer.valueOf(1);
        this.explanation = explanation != null ? explanation : "";
    }

    public Boolean isCorrectAnswer(Integer selectedOptionIndex) {
        if (selectedOptionIndex == null) {
            return Boolean.FALSE;
        }
        return Boolean.valueOf(this.correctAnswerIndex.equals(selectedOptionIndex));
    }

    public Integer getId() { return id; }
    public QuizCategory getCategory() { return category; }
    public String getQuestionText() { return questionText; }
    public String getCodeSnippet() { return codeSnippet; }
    public List<String> getOptions() { return options; }
    public Integer getCorrectAnswerIndex() { return correctAnswerIndex; }
    public DifficultyLevel getDifficulty() { return difficulty; }
    public QuestionType getQuestionType() { return questionType; }
    public Integer getMarks() { return marks; }
    public String getExplanation() { return explanation; }
}
