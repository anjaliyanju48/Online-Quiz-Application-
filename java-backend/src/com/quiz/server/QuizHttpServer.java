package com.quiz.server;

import com.quiz.enums.QuizCategory;
import com.quiz.model.Question;
import com.quiz.db.QuizRepository;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.Executors;

/**
 * Embedded JDK HTTP server exposing JSON endpoints without external frameworks.
 * Uses a thread pool executor to handle concurrent student requests.
 */
public class QuizHttpServer {
    private final HttpServer server;
    private final QuizRepository repository;

    public QuizHttpServer(int port, QuizRepository repository) throws IOException {
        this.repository = repository;
        this.server = HttpServer.create(new InetSocketAddress(port), 0);
        this.server.setExecutor(Executors.newFixedThreadPool(8));
        registerRoutes();
    }

    private void registerRoutes() {
        server.createContext("/api/categories", this::handleCategories);
        server.createContext("/api/questions", this::handleQuestions);
        server.createContext("/api/health", exchange -> {
            sendJson(exchange, 200, "{\"status\":\"UP\",\"runtime\":\"Java HttpServer\"}");
        });
    }

    private void handleCategories(HttpExchange exchange) throws IOException {
        if (!"GET".equalsIgnoreCase(exchange.getRequestMethod())) {
            sendJson(exchange, 405, "{\"error\":\"Method not allowed\"}");
            return;
        }
        StringBuilder json = new StringBuilder("[");
        QuizCategory[] values = QuizCategory.values();
        for (int i = 0; i < values.length; i++) {
            QuizCategory c = values[i];
            if (i > 0) json.append(",");
            json.append(String.format(
                "{\"id\":\"%s\",\"code\":\"%s\",\"name\":\"%s\",\"description\":\"%s\",\"durationMinutes\":%d}",
                c.name(),
                c.getCode(),
                escape(c.getDisplayName()),
                escape(c.getDescription()),
                c.getDefaultDurationMinutes()
            ));
        }
        json.append("]");
        sendJson(exchange, 200, json.toString());
    }

    private void handleQuestions(HttpExchange exchange) throws IOException {
        String query = exchange.getRequestURI().getQuery();
        QuizCategory category = QuizCategory.JAVA_PROGRAMMING;
        if (query != null && query.startsWith("category=")) {
            try {
                category = QuizCategory.fromName(query.substring("category=".length()));
            } catch (IllegalArgumentException ignored) {
                sendJson(exchange, 400, "{\"error\":\"Invalid quiz category\"}");
                return;
            }
        }
        List<Question> list = repository.findByCategory(category);
        StringBuilder json = new StringBuilder("[");
        for (int i = 0; i < list.size(); i++) {
            Question q = list.get(i);
            if (i > 0) json.append(",");
            json.append(String.format(
                "{\"id\":%d,\"category\":\"%s\",\"difficulty\":\"%s\",\"type\":\"%s\",\"questionText\":\"%s\",\"marks\":%d}",
                q.getId(),
                q.getCategory().name(),
                q.getDifficulty().name(),
                q.getQuestionType().name(),
                escape(q.getQuestionText()),
                q.getMarks()
            ));
        }
        json.append("]");
        sendJson(exchange, 200, json.toString());
    }

    private void sendJson(HttpExchange exchange, int status, String body) throws IOException {
        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json; charset=UTF-8");
        exchange.getResponseHeaders().set("Access-Control-Allow-Origin", "*");
        exchange.sendResponseHeaders(status, bytes.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(bytes);
        }
    }

    private String escape(String text) {
        return text.replace("\\", "\\\\").replace("\"", "\\\"");
    }

    public void start() {
        server.start();
    }
}
