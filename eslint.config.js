// @ts-check
import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import prettier from "eslint-config-prettier/flat";
import simpleImportSort from "eslint-plugin-simple-import-sort";
import tseslint from "typescript-eslint";
import local from "./plugins/eslint-plugin-local.ts";

export default defineConfig(
    globalIgnores(["coverage/"]),
    js.configs.recommended,
    tseslint.configs.strictTypeChecked,
    tseslint.configs.stylisticTypeChecked,
    {
        languageOptions: {
            parserOptions: {
                projectService: true,
                tsconfigRootDir: import.meta.dirname,
            },
        },
    },
    {
        plugins: { "simple-import-sort": simpleImportSort },
        rules: {
            "no-restricted-imports": [
                "error",
                {
                    patterns: [
                        {
                            regex: "^\\.\\./",
                            message:
                                'Import from parent folders through the #/ alias for src/ or the #tests/ alias for tests/, for example "#/foo.ts".',
                        },
                        {
                            regex: "^(\\.|#|#tests)/.*\\.js$",
                            message:
                                "Use the .ts extension: Node.js runs the .ts files directly.",
                        },
                    ],
                },
            ],
            "simple-import-sort/imports": [
                "error",
                { groups: [["^\\u0000", "^node:", "^@?\\w", "^", "^\\."]] },
            ],
            "no-restricted-syntax": [
                "error",
                {
                    selector: "ForStatement[test=null]",
                    message:
                        "Use `while (true)` rather than a `for` loop without a condition.",
                },
            ],
            "@typescript-eslint/no-unnecessary-condition": [
                "error",
                { allowConstantLoopConditions: "only-allowed-literals" },
            ],
        },
    },
    {
        files: ["src/**/*.ts", "tests/**/*.ts"],
        plugins: { local },
        rules: { "local/no-unused-exports": "error" },
    },
    {
        files: ["**/*.js"],
        extends: [tseslint.configs.disableTypeChecked],
    },
    prettier,
);
