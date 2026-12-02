import { describe, expect, it } from "vitest";
import { Cursor } from "#/scanning/cursor.ts";
import { Source } from "#/source/source.ts";

function cursorAt(text: string): Cursor {
    return new Cursor(new Source(text));
}

describe("Cursor", () => {
    it("starts at the first code point", () => {
        const cursor = cursorAt("1🙂2");
        expect(cursor.index).toBe(0);
        expect(cursor.position).toEqual({ column: 1 });
        expect(cursor.peek()).toBe("1");
        expect(cursor.isAtEnd).toBe(false);
    });

    it("moves by code points, not UTF-16 code units", () => {
        const cursor = cursorAt("1🙂2");
        cursor.advance();
        expect(cursor.peek()).toBe("🙂");
        cursor.advance();
        expect(cursor.peek()).toBe("2");
        expect(cursor.index).toBe(2);
        expect(cursor.position).toEqual({ column: 3 });
    });

    it("advances by several code points at once", () => {
        const cursor = cursorAt("1🙂2");
        cursor.advance(2);
        expect(cursor.peek()).toBe("2");
        cursor.advance(0);
        expect(cursor.peek()).toBe("2");
    });

    it("ends just past the last code point", () => {
        const cursor = cursorAt("1🙂");
        cursor.advance(2);
        expect(cursor.isAtEnd).toBe(true);
        expect(cursor.peek()).toBeUndefined();
        expect(cursor.position).toEqual({ column: 3 });
    });

    it("starts at the end of an empty source", () => {
        const cursor = cursorAt("");
        expect(cursor.isAtEnd).toBe(true);
        expect(cursor.position).toEqual({ column: 1 });
    });

    it.each([-1, 4, 1.5])(
        "cannot advance by %s over 3 code points",
        (count) => {
            expect(() => {
                cursorAt("1🙂2").advance(count);
            }).toThrow(RangeError);
        },
    );

    describe("nextIs", () => {
        it("tests the next code point", () => {
            const cursor = cursorAt("a");
            expect(cursor.nextIs((codePoint) => codePoint === "a")).toBe(true);
            expect(cursor.nextIs((codePoint) => codePoint === "b")).toBe(false);
        });

        it("is false at the end", () => {
            expect(cursorAt("").nextIs(() => true)).toBe(false);
        });
    });

    describe("lookahead", () => {
        it("returns the next code points without consuming them", () => {
            const cursor = cursorAt("🙂**");
            expect(cursor.lookahead(2)).toBe("🙂*");
            expect(cursor.lookahead(0)).toBe("");
            expect(cursor.index).toBe(0);
        });

        it("returns undefined if fewer code points are left", () => {
            expect(cursorAt("🙂*").lookahead(3)).toBeUndefined();
        });
    });

    describe("skipWhile", () => {
        it("consumes code points while they satisfy the predicate", () => {
            const cursor = cursorAt("  1 ");
            cursor.skipWhile((codePoint) => codePoint === " ");
            expect(cursor.index).toBe(2);
        });

        it("stops at the end", () => {
            const cursor = cursorAt("   ");
            cursor.skipWhile((codePoint) => codePoint === " ");
            expect(cursor.isAtEnd).toBe(true);
        });
    });

    describe("textFrom", () => {
        it("returns the text from an index up to the cursor", () => {
            const cursor = cursorAt("1🙂23");
            cursor.advance(3);
            expect(cursor.textFrom(1)).toBe("🙂2");
            expect(cursor.textFrom(3)).toBe("");
        });
    });

    describe("rest", () => {
        it("returns what is left as a source with the same positions, without consuming it", () => {
            const cursor = cursorAt("1🙂23");
            cursor.advance(2);
            const rest = cursor.rest();
            expect(rest.slice(0, rest.length)).toBe("23");
            expect(rest.positionAt(0)).toEqual({ column: 3 });
            expect(rest.positionAt(2)).toEqual({ column: 5 });
            expect(cursor.index).toBe(2);
        });

        it("keeps the positions of a source that is itself the rest of one", () => {
            const first = cursorAt("123");
            first.advance();
            const second = new Cursor(first.rest());
            second.advance();
            expect(second.rest().positionAt(0)).toEqual({ column: 3 });
        });

        it("is empty at the end", () => {
            const cursor = cursorAt("12");
            cursor.advance(2);
            expect(cursor.rest().length).toBe(0);
            expect(cursor.rest().positionAt(0)).toEqual({ column: 3 });
        });
    });
});
