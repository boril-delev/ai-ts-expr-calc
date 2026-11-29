import { defineConfig } from "vitest/config";

export default defineConfig({
    test: {
        include: ["src/**/*.test.ts"],
        // The scaffold has no tests yet. Remove this once the first test exists,
        // so that a misplaced or misnamed test file cannot go unnoticed.
        passWithNoTests: true,
        coverage: {
            include: ["src/**/*.ts"],
        },
    },
});
