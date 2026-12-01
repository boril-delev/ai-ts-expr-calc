import { describe, expect, it } from "vitest";
import { formatResult } from "#/repl/format-result.ts";

describe("formatResult", () => {
    it.each([
        [7, "7"],
        [-4, "-4"],
        [0.5, "0.5"],
        [0, "0"],
        [0.30000000000000004, "0.30000000000000004"],
        [1e21, "1e+21"],
        [1e-7, "1e-7"],
        [Infinity, "Infinity"],
        [-Infinity, "-Infinity"],
        [NaN, "NaN"],
    ])("formats %s as %j, as JavaScript does", (value, text) => {
        expect(formatResult(value)).toBe(text);
    });

    it("formats negative zero as -0, unlike JavaScript", () => {
        expect(formatResult(-0)).toBe("-0");
    });
});
