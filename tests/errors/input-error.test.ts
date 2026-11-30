import { describe, expect, it } from "vitest";
import { InputError } from "#/errors/input-error.ts";

describe("InputError", () => {
    it("is an Error with a name, a message and a position", () => {
        const error = new InputError('unexpected character "$"', { column: 3 });
        expect(error).toBeInstanceOf(Error);
        expect(error.name).toBe("InputError");
        expect(error.message).toBe('unexpected character "$"');
        expect(error.position).toEqual({ column: 3 });
        expect(String(error)).toBe('InputError: unexpected character "$"');
    });
});
