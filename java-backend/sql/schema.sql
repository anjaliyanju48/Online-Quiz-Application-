-- Online Quiz Application - MySQL Schema (JDBC Ready)
CREATE DATABASE IF NOT EXISTS online_quiz_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE online_quiz_db;

CREATE TABLE IF NOT EXISTS categories (
    code VARCHAR(40) PRIMARY KEY,
    short_code VARCHAR(10) NOT NULL,
    name VARCHAR(100) NOT NULL,
    description TEXT NOT NULL,
    duration_minutes INT NOT NULL DEFAULT 10
);

CREATE TABLE IF NOT EXISTS questions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    category_code VARCHAR(40) NOT NULL,
    question_text TEXT NOT NULL,
    code_snippet TEXT NULL,
    option_a VARCHAR(255) NOT NULL,
    option_b VARCHAR(255) NOT NULL,
    option_c VARCHAR(255) NOT NULL,
    option_d VARCHAR(255) NOT NULL,
    correct_index TINYINT NOT NULL CHECK (correct_index BETWEEN 0 AND 3),
    difficulty ENUM('EASY', 'MEDIUM', 'HARD') NOT NULL DEFAULT 'MEDIUM',
    question_type ENUM('MULTIPLE_CHOICE', 'CODE_OUTPUT', 'CONCEPTUAL') NOT NULL DEFAULT 'MULTIPLE_CHOICE',
    marks INT NOT NULL DEFAULT 1,
    explanation TEXT NOT NULL,
    FOREIGN KEY (category_code) REFERENCES categories(code) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS quiz_attempts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_name VARCHAR(120) NOT NULL,
    usn VARCHAR(40) NOT NULL,
    category_code VARCHAR(40) NOT NULL,
    total_questions INT NOT NULL,
    correct_answers INT NOT NULL,
    wrong_answers INT NOT NULL,
    unanswered_questions INT NOT NULL,
    score INT NOT NULL,
    percentage DECIMAL(5, 2) NOT NULL,
    auto_submitted BOOLEAN NOT NULL DEFAULT FALSE,
    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (category_code) REFERENCES categories(code) ON DELETE CASCADE
);

INSERT IGNORE INTO categories (code, short_code, name, description, duration_minutes) VALUES
('JAVA_PROGRAMMING', 'JAVA', 'Java Programming', 'Core Java, OOP, Threads, Timers, Enums, and Wrapper Classes.', 10),
('DATA_STRUCTURES', 'DSA', 'Data Structures', 'Arrays, stacks, queues, linked lists, trees, graphs, and complexity.', 10),
('GENERAL_KNOWLEDGE', 'GK', 'General Knowledge', 'Computing history, science milestones, technology, and trivia.', 10);

INSERT INTO questions
(category_code, question_text, option_a, option_b, option_c, option_d, correct_index, difficulty, question_type, marks, explanation)
VALUES
('JAVA_PROGRAMMING', 'Which method must be overridden when implementing the Runnable interface?', 'start()', 'run()', 'execute()', 'init()', 1, 'EASY', 'CONCEPTUAL', 1, 'Runnable declares a single abstract method run().'),
('JAVA_PROGRAMMING', 'Which package contains Timer and TimerTask in Java?', 'java.time', 'java.util', 'java.lang', 'java.nio', 1, 'EASY', 'MULTIPLE_CHOICE', 1, 'java.util contains Timer and TimerTask.'),
('DATA_STRUCTURES', 'Which data structure follows the LIFO principle?', 'Queue', 'Stack', 'Binary Heap', 'Hash Table', 1, 'EASY', 'CONCEPTUAL', 1, 'Stacks operate Last-In, First-Out.'),
('GENERAL_KNOWLEDGE', 'Who invented the World Wide Web in 1989?', 'Alan Turing', 'Tim Berners-Lee', 'Vint Cerf', 'Dennis Ritchie', 1, 'EASY', 'MULTIPLE_CHOICE', 1, 'Tim Berners-Lee invented the Web at CERN.');
