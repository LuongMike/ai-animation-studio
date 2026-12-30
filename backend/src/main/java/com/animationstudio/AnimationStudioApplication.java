package com.animationstudio;

import java.nio.file.Files;
import java.nio.file.Path;

import io.github.cdimascio.dotenv.Dotenv;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class AnimationStudioApplication {

    public static void main(String[] args) {
        loadDotenv();
        SpringApplication.run(AnimationStudioApplication.class, args);
    }

    /**
     * Allows `mvn spring-boot:run` / `java -jar` to work directly without manually
     * exporting variables. Process/system env always takes precedence over .env,
     * and .env is never committed to git.
     */
    private static void loadDotenv() {
        Path current = Path.of("").toAbsolutePath();
        Path envFile = null;
        for (Path dir = current; dir != null; dir = dir.getParent()) {
            Path candidate = dir.resolve(".env");
            if (Files.isRegularFile(candidate)) {
                envFile = candidate;
                break;
            }
        }
        if (envFile == null) {
            return;
        }
        Dotenv dotenv = Dotenv.configure()
                .directory(envFile.getParent().toString())
                .filename(envFile.getFileName().toString())
                .ignoreIfMissing()
                .load();
        for (io.github.cdimascio.dotenv.DotenvEntry entry : dotenv.entries()) {
            if (System.getProperty(entry.getKey()) == null
                    && System.getenv(entry.getKey()) == null) {
                System.setProperty(entry.getKey(), entry.getValue());
            }
        }
    }
}
