import { defineConfig } from "vitest/config";

export default defineConfig({
    test: {
        include: ["tests/**/*.test.ts"],
        coverage: {
            include: ["src/**/*.ts"],
            // tests/main.test.ts runs main.ts in a child process, which
            // coverage doesn't see.
            exclude: ["src/main.ts"],
            // Fail unless every statement, branch, function and line is
            // covered.
            thresholds: { 100: true },
        },
    },
});
