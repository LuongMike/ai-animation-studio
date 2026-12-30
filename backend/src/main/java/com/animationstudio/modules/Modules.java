package com.animationstudio.modules;

/**
 * Marker for business modules.
 *
 * <p>Each future module (assets, scripts, storyboards, generation, workspace,
 * marketplace) gets its own package beneath com.animationstudio.modules with
 * web/application/domain/persistence layers internal to that package.
 * Cross-module calls go through published application interfaces, never
 * directly into another module's repositories or entities.
 */
public final class Modules {
    private Modules() {
    }
}
