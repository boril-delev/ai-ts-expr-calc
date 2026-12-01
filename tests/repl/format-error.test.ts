import { describe, expect, it } from "vitest";
import { InputError } from "#/errors/input-error.ts";
import { formatError } from "#/repl/format-error.ts";

describe("formatError", () => {
    it("formats an error in the input with its column", () => {
        const error = new InputError('unexpected character "$"', { column: 5 });
        expect(formatError(error)).toBe(
            'error at column 5: unexpected character "$"',
        );
    });
});
