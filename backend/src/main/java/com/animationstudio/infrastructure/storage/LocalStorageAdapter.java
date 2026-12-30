package com.animationstudio.infrastructure.storage;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.InvalidPathException;
import java.nio.file.Path;
import java.util.Locale;
import java.util.regex.Pattern;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import static org.springframework.http.HttpStatus.BAD_REQUEST;
import static org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR;

/**
 * Local filesystem storage adapter. The configured root MUST reside on drive D:
 * nothing is ever written to C: by this adapter.
 */
@Component
@ConditionalOnProperty(name = "app.storage.local.enabled", havingValue = "true", matchIfMissing = true)
public class LocalStorageAdapter implements StorageAdapter {

    private static final Pattern KEY_PATTERN = Pattern.compile("[A-Za-z0-9_\\-.]+(/[A-Za-z0-9_\\-.]+)*");
    private static final String DRIVE_PREFIX = "D:";

    private final Path root;

    public LocalStorageAdapter(@Value("${app.storage.local.root:}") String rootPath) {
        if (rootPath == null || rootPath.isBlank()) {
            throw new IllegalStateException(
                    "app.storage.local.root (ASSET_LOCAL_DIR) must be set and must reside on drive D:");
        }
        String normalized = rootPath.trim().replace('\\', '/');
        if (!normalized.toUpperCase(Locale.ROOT).startsWith(DRIVE_PREFIX)
                || (normalized.length() > 2 && normalized.charAt(2) != '/')) {
            throw new IllegalStateException(
                    "ASSET_LOCAL_DIR must reside on drive D:; refusing to write to " + rootPath);
        }
        this.root = Path.of(normalized).toAbsolutePath().normalize();
        if (!this.root.toString().toUpperCase(Locale.ROOT).startsWith(DRIVE_PREFIX)) {
            throw new IllegalStateException("ASSET_LOCAL_DIR must resolve to drive D:");
        }
        try {
            Files.createDirectories(this.root);
        } catch (IOException ex) {
            throw new IllegalStateException("Unable to create local asset directory on D:", ex);
        }
    }

    @Override
    public void store(String key, byte[] content) {
        Path target = resolve(key);
        try {
            Files.createDirectories(target.getParent());
            Files.write(target, content);
        } catch (IOException ex) {
            throw new ResponseStatusException(INTERNAL_SERVER_ERROR, "ASSET_STORAGE_WRITE_FAILED");
        }
    }

    @Override
    public byte[] read(String key) {
        Path target = resolve(key);
        try {
            return Files.readAllBytes(target);
        } catch (IOException ex) {
            throw new ResponseStatusException(INTERNAL_SERVER_ERROR, "ASSET_STORAGE_READ_FAILED");
        }
    }

    @Override
    public void delete(String key) {
        Path target = resolve(key);
        try {
            Files.deleteIfExists(target);
        } catch (IOException ex) {
            throw new ResponseStatusException(INTERNAL_SERVER_ERROR, "ASSET_STORAGE_DELETE_FAILED");
        }
    }

    private Path resolve(String key) {
        if (key == null || !KEY_PATTERN.matcher(key).matches() || key.contains("..")
                || key.startsWith("/") || key.startsWith("\\")) {
            throw new ResponseStatusException(BAD_REQUEST, "INVALID_STORAGE_KEY");
        }
        try {
            Path target = root.resolve(key).normalize();
            if (!target.startsWith(root)) {
                throw new ResponseStatusException(BAD_REQUEST, "INVALID_STORAGE_KEY");
            }
            return target;
        } catch (InvalidPathException ex) {
            throw new ResponseStatusException(BAD_REQUEST, "INVALID_STORAGE_KEY");
        }
    }
}
