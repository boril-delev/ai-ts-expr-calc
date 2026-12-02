// @ts-check
import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import prettier from "eslint-config-prettier/flat";
import simpleImportSort from "eslint-plugin-simple-import-sort";
import tseslint from "typescript-eslint";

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
                            // TypeScript and Vitest accept `.js` for a `.ts`
                            // file, but Node.js does not.
                            regex: "^(\\.|#|#tests)/.*\\.js$",
                            message:
                                "Use the .ts extension: Node.js runs the .ts files directly.",
                        },
                    ],
                },
            ],
            // Sorts imports by group, then by path, and the names in their
            // braces. The groups are the plugin's default ones (side effects,
            // `node:` built-ins, packages, other imports such as `#/`, then
            // relative imports), but in one list, so that no blank lines
            // separate them.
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
            // Allows `while (true)`. ESLint's `no-constant-condition` still
            // rejects the other constant loop conditions, such as `while (1)`.
            "@typescript-eslint/no-unnecessary-condition": [
                "error",
                { allowConstantLoopConditions: "only-allowed-literals" },
            ],
        },
    },
    {
        // JavaScript files (such as this one) are not part of tsconfig.json.
        files: ["**/*.js"],
        extends: [tseslint.configs.disableTypeChecked],
    },
    // Turns off the rules that conflict with Prettier, so it must come last.
    prettier,
);
