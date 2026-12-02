import { describe, expect, it } from "vitest";
import { Cursor } from "#/scanning/cursor.ts";
import { EndScanner } from "#/scanning/token-scanners/end-scanner.ts";
import { Source } from "#/source/source.ts";

describe("EndScanner", () => {
    it("scans the end of an empty source", () => {
        const cursor = new Cursor(new Source(""));
        expect(new EndScanner().scan(cursor)).toEqual({
            kind: "end",
            text: "",
            position: { column: 1 },
        });
    });

    it("scans the end just past the last code point, without moving", () => {
        const cursor = new Cursor(new Source("1🙂"));
        cursor.advance(2);
        expect(new EndScanner().scan(cursor)).toEqual({
            kind: "end",
            text: "",
            position: { column: 3 },
        });
        expect(cursor.index).toBe(2);
    });

    it("scans nothing before the end, without moving", () => {
        const cursor = new Cursor(new Source("1"));
        expect(new EndScanner().scan(cursor)).toBeUndefined();
        expect(cursor.index).toBe(0);
    });
});
