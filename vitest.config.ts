import { defineConfig } from "vitest/config";

export default defineConfig({
    test: {
        include: ["tests/**/*.test.ts", "plugins/**/*.test.ts"],
        coverage: {
            include: ["src/**/*.ts"],
            exclude: ["src/main.ts"],
            thresholds: { 100: true },
        },
    },
});
