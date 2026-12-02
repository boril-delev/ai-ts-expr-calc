import { describe, expect, it } from "vitest";
import { Source } from "#/source/source.ts";

describe("Source", () => {
    it("splits the text into code points, not UTF-16 code units", () => {
        const source = new Source("1🙂2");
        expect(source.length).toBe(3);
        expect([source.at(0), source.at(1), source.at(2)]).toEqual([
            "1",
            "🙂",
            "2",
        ]);
    });

    it("counts a lone surrogate as one code point", () => {
        const source = new Source("1\uD800+");
        expect(source.length).toBe(3);
        expect(source.at(1)).toBe("\uD800");
    });

    it("counts a combining mark as a code point of its own", () => {
        // "é" written as "e" and a combining acute accent
        const source = new Source("é");
        expect(source.length).toBe(2);
        expect(source.at(1)).toBe("́");
    });

    it("is empty for an empty text", () => {
        const source = new Source("");
        expect(source.length).toBe(0);
        expect(source.at(0)).toBeUndefined();
    });

    describe("at", () => {
        it("returns undefined for an index without a code point", () => {
            const source = new Source("12");
            expect(source.at(2)).toBeUndefined();
            expect(source.at(-1)).toBeUndefined();
        });
    });

    describe("slice", () => {
        it("returns the text of a range of code points", () => {
            const source = new Source("1🙂23");
            expect(source.slice(1, 3)).toBe("🙂2");
            expect(source.slice(0, 4)).toBe("1🙂23");
            expect(source.slice(2, 2)).toBe("");
        });

        it.each([
            [-1, 1],
            [2, 1],
            [0, 5],
            [0.5, 1],
        ])("throws a RangeError for %s..%s", (start, end) => {
            const source = new Source("1🙂23");
            expect(() => source.slice(start, end)).toThrow(RangeError);
        });

        it("says which range is wrong", () => {
            const source = new Source("1🙂23");
            expect(() => source.slice(2, 1)).toThrow(
                "2..1 is not a range within 0..4",
            );
        });
    });

    describe("positionAt", () => {
        it("gives the column, counting code points from 1", () => {
            const source = new Source("1🙂2");
            expect(source.positionAt(0)).toEqual({ column: 1 });
            expect(source.positionAt(1)).toEqual({ column: 2 });
            // The "2" comes after "🙂", which is two UTF-16 code units.
            expect(source.positionAt(2)).toEqual({ column: 3 });
        });

        it("gives the end position, just past the last code point", () => {
            expect(new Source("1🙂2").positionAt(3)).toEqual({ column: 4 });
            expect(new Source("").positionAt(0)).toEqual({ column: 1 });
        });

        it("counts from the position that the text starts at", () => {
            const source = new Source("1🙂2", { column: 7 });
            expect(source.positionAt(0)).toEqual({ column: 7 });
            expect(source.positionAt(2)).toEqual({ column: 9 });
            expect(source.positionAt(3)).toEqual({ column: 10 });
        });

        it.each([-1, 4, 1.5])("throws a RangeError for %s", (index) => {
            const source = new Source("1🙂2");
            expect(() => source.positionAt(index)).toThrow(RangeError);
        });
    });
});
