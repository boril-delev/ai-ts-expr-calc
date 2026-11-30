import { describe, expect, it } from "vitest";
import { Cursor } from "#/scanning/cursor.ts";
import type { SymbolToken } from "#/scanning/token.ts";
import { Source } from "#/source/source.ts";
import { SymbolScanner } from "#/scanning/token-scanners/symbol-scanner.ts";

/** Scans `text` and returns the token and the index that the cursor moved to. */
function scan(
    text: string,
    scanner = new SymbolScanner(),
): { token: SymbolToken | undefined; index: number } {
    const cursor = new Cursor(new Source(text));
    const token = scanner.scan(cursor);
    return { token, index: cursor.index };
}

describe("SymbolScanner", () => {
    it.each([
        ["+", "plus"],
        ["-", "minus"],
        ["*", "multiply"],
        ["/", "divide"],
        ["**", "power"],
        ["(", "open-paren"],
        [")", "close-paren"],
    ])("scans %s as %s", (text, kind) => {
        expect(scan(text).token).toEqual({
            kind,
            text,
            position: { column: 1 },
        });
    });

    it("scans the longest symbol that matches", () => {
        expect(scan("**2")).toMatchObject({
            token: { kind: "power" },
            index: 2,
        });
        expect(scan("***")).toMatchObject({
            token: { kind: "power" },
            index: 2,
        });
        expect(scan("* *")).toMatchObject({
            token: { kind: "multiply" },
            index: 1,
        });
    });

    it.each(["", "1", " +", "x", "🙂"])(
        "scans nothing in %j, without moving",
        (text) => {
            expect(scan(text)).toEqual({ token: undefined, index: 0 });
        },
    );

    it("scans the symbols that it is given, counting code points", () => {
        const scanner = new SymbolScanner({
            "×": "multiply",
            "🙂": "plus",
            "🙂🙂🙂": "power",
        });
        expect(scan("×2", scanner)).toEqual({
            token: { kind: "multiply", text: "×", position: { column: 1 } },
            index: 1,
        });
        // "🙂🙂" is not a symbol, so the longest symbol that matches is "🙂".
        expect(scan("🙂🙂", scanner)).toMatchObject({
            token: { kind: "plus", text: "🙂" },
            index: 1,
        });
        expect(scan("🙂🙂🙂🙂", scanner)).toMatchObject({
            token: { kind: "power", text: "🙂🙂🙂" },
            index: 3,
        });
        expect(scan("*", scanner)).toEqual({ token: undefined, index: 0 });
    });
});
