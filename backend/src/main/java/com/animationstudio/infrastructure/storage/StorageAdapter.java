package com.animationstudio.infrastructure.storage;

/** Vendor-neutral binary storage boundary for user media (ADR-003: local dev fallback, R2/MinIO later). */
public interface StorageAdapter {

    void store(String key, byte[] content);

    byte[] read(String key);

    void delete(String key);
}
