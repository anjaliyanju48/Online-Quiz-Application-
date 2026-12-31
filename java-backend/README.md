# Online Quiz Application — Java Backend & VS Code Guide

This folder contains the complete, object-oriented Java backend demonstrating:

- **Threads**: `QuizSessionThread` (extends `Thread`) and `QuizEvaluatorTask` (implements `Runnable`).
- **Timers**: `QuizTimerManager` using `java.util.Timer` and `java.util.TimerTask` for the 10-minute countdown and automatic submission on timeout.
- **Enums**: `QuizCategory`, `DifficultyLevel`, and `QuestionType`.
- **Wrapper Classes**: `Integer`, `Double`, and `Boolean` across `Question`, `QuizSession`, and `QuizResult`.
- **JDBC & MySQL**: `DatabaseConfig`, `QuizRepository`, and `sql/schema.sql` (automatically falls back to pre-seeded in-memory storage if MySQL is not connected).

## Prerequisites

- JDK 17 or higher (`java -version` and `javac -version`).
- VS Code with **Extension Pack for Java** (optional, IntelliJ IDEA or Eclipse also work).
- MySQL 8+ and MySQL Connector/J JAR (optional, only if you want database persistence).

## Quick Run (In-Memory Mode, Zero Setup)

From the `java-backend` directory:

```bash
mkdir -p out
javac -d out $(find src -name "*.java")
java -cp out com.quiz.Main --demo
```

This starts the embedded Java HTTP server on `http://localhost:8080` and runs a 5-second live demo showing `QuizSessionThread`, `TimerTask` countdown ticks, automatic timeout submission, and `QuizEvaluatorTask` scoring using wrapper classes.

On **Windows PowerShell**:

```powershell
mkdir out -Force
$files = Get-ChildItem -Recurse src -Filter *.java | ForEach-Object { $_.FullName }
javac -d out $files
java -cp out com.quiz.Main --demo
```

## Optional: Run with MySQL + JDBC

1. Start MySQL and run `sql/schema.sql`.
2. Download `mysql-connector-j-*.jar` and place it in `java-backend/lib/`.
3. Set environment variables:
   - `QUIZ_DB_URL="jdbc:mysql://localhost:3306/online_quiz_db?useSSL=false&serverTimezone=UTC"`
   - `QUIZ_DB_USER="root"`
   - `QUIZ_DB_PASSWORD="your_password"`
4. Compile and run with the driver on the classpath:

```bash
java -cp "out:lib/*" com.quiz.Main
```

*(On Windows, use `;` instead of `:` in the classpath: `"out;lib/*"`.)*
