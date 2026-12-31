package com.quiz.db;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

/**
 * JDBC connection helper for MySQL storage.
 * Reads credentials from environment variables so no secrets are hardcoded.
 */
public class DatabaseConfig {
    private static final String DEFAULT_URL = "jdbc:mysql://localhost:3306/online_quiz_db?useSSL=false&serverTimezone=UTC";
    private static final String DB_URL = System.getenv().getOrDefault("QUIZ_DB_URL", DEFAULT_URL);
    private static final String DB_USER = System.getenv().getOrDefault("QUIZ_DB_USER", "root");
    private static final String DB_PASSWORD = System.getenv().getOrDefault("QUIZ_DB_PASSWORD", "");

    public static Connection getConnection() throws SQLException {
        return DriverManager.getConnection(DB_URL, DB_USER, DB_PASSWORD);
    }

    public static Boolean isDatabaseAvailable() {
        try {
            Class.forName("com.mysql.cj.jdbc.Driver");
            try (Connection conn = getConnection()) {
                return Boolean.valueOf(conn != null && !conn.isClosed());
            }
        } catch (ClassNotFoundException | SQLException ex) {
            return Boolean.FALSE;
        }
    }
}
