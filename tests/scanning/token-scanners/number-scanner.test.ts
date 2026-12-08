import { describe, expect, it } from "vitest";
import { Cursor } from "#/scanning/cursor.ts";
import type { NumberToken } from "#/scanning/token.ts";
import { NumberScanner } from "#/scanning/token-scanners/number-scanner.ts";
import { Source } from "#/source/source.ts";
import { inputErrorOf } from "#tests/helpers/input-error.ts";

function scan(
    text: string,
    scanner = new NumberScanner(),
): { token: NumberToken | undefined; index: number } {
    const cursor = new Cursor(new Source(text));
    const token = scanner.scan(cursor);
    return { token, index: cursor.index };
}

describe("NumberScanner", () => {
    it.each([
        ["7", 7],
        ["3.14", 3.14],
        ["00.0100", 0.01],
        ["0", 0],
        ["0.0", 0],
    ])("scans %s", (text, value) => {
        expect(scan(text).token).toEqual({
            kind: "number",
            text,
            value,
            position: { column: 1 },
        });
    });

    it("stops at the first code point that cannot continue the number", () => {
        expect(scan("12.5+3")).toMatchObject({
            token: { text: "12.5" },
            index: 4,
        });
        expect(scan("1.2.3")).toMatchObject({
            token: { text: "1.2" },
            index: 3,
        });
        expect(scan("12 3")).toMatchObject({ token: { text: "12" }, index: 2 });
    });

    it.each(["", "-2", "+2", ".5", " 1", "x"])(
        "scans nothing in %j, without moving",
        (text) => {
            expect(scan(text)).toEqual({ token: undefined, index: 0 });
        },
    );

    it("rounds to the nearest 64-bit float", () => {
        expect(scan("9007199254740993").token?.value).toBe(2 ** 53);
        expect(scan(`0.${"0".repeat(400)}1`).token?.value).toBe(0);
    });

    it("accepts a number that rounds to the largest 64-bit float", () => {
        const { token } = scan(`17976931348623158${"0".repeat(292)}`);
        expect(token?.value).toBe(Number.MAX_VALUE);
    });

    it("rejects a number too large for a 64-bit float, at its first digit", () => {
        expect(
            inputErrorOf(() => scan(`17976931348623159${"0".repeat(292)}`)),
        ).toEqual({
            message: "number is too large",
            column: 1,
        });
        expect(inputErrorOf(() => scan("9".repeat(400)))).toEqual({
            message: "number is too large",
            column: 1,
        });
    });

    it.each([
        ["5.", 2],
        ["5.x", 2],
        ["5..1", 2],
        ["123.", 4],
    ])(
        "rejects %j, which has no digit after the decimal point",
        (text, column) => {
            expect(inputErrorOf(() => scan(text))).toEqual({
                message: 'expected a digit after "."',
                column,
            });
        },
    );

    it.each([
        ["1a", 2],
        ["12ab", 3],
        ["3.14x", 5],
        ["1_000", 2],
        ["2result", 2],
        ["1e3", 2],
        ["0x10", 2],
        ["7é", 2],
        ["7𝐱", 2],
    ])(
        "rejects %j, which has identifier code points right after the number",
        (text, column) => {
            expect(inputErrorOf(() => scan(text))).toEqual({
                message: "unexpected trailing characters after number",
                column,
            });
        },
    );

    it("skips all the identifier code points after the number", () => {
        const cursor = new Cursor(new Source("12ab3_𝐱+4"));
        expect(() => new NumberScanner().scan(cursor)).toThrow(
            "unexpected trailing characters after number",
        );
        expect(cursor.index).toBe(7);
    });

    it("reads the identifier code points that it is given", () => {
        const scanner = new NumberScanner(
            undefined,
            undefined,
            (codePoint) => codePoint === "#",
        );
        expect(scan("1a", scanner)).toMatchObject({
            token: { text: "1" },
            index: 1,
        });
        expect(inputErrorOf(() => scan("1#", scanner))).toEqual({
            message: "unexpected trailing characters after number",
            column: 2,
        });
    });

    it("reads the digits and decimal point that it is given", () => {
        const scanner = new NumberScanner("abcdefghij", ",");
        expect(scan("bc,d+", scanner)).toEqual({
            token: {
                kind: "number",
                text: "bc,d",
                value: 12.3,
                position: { column: 1 },
            },
            index: 4,
        });
        expect(scan("12", scanner)).toEqual({ token: undefined, index: 0 });
        expect(inputErrorOf(() => scan("b,", scanner))).toEqual({
            message: 'expected a digit after ","',
            column: 2,
        });
    });
});
