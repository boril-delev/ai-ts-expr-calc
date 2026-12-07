import { describe, expect, it } from "vitest";
import { DEPTH_LIMITS } from "#/config/limits.ts";
import { InputError } from "#/errors/input-error.ts";
import { Calculator } from "#/evaluating/calculator.ts";
import { Source } from "#/source/source.ts";
import { inputErrorOf } from "#tests/helpers/input-error.ts";
import { toSExpression } from "#tests/helpers/syntax-tree.ts";

function calculate(line: string): number {
    return new Calculator().calculate(line);
}

describe("Calculator", () => {
    it.each([
        ["1 + 2 * 3", 7],
        ["2 ** 3 ** 2", 512],
        ["-2 ** 2", -4],
        ["(-2) ** 2", 4],
        ["2 ** -1", 0.5],
        ["1 / 0", Infinity],
        ["0 / 0", NaN],
        ["0.1 + 0.2", 0.30000000000000004],
        ["10 ** 21", 1e21],
        ["00.0100", 0.01],
    ])("calculates the README's example %s as %s", (line, value) => {
        expect(calculate(line)).toBe(value);
    });

    it.each([
        ["7", 7],
        [" 1+2 *\t3 ", 7],
        ["1 - 2 - 3", -4],
        ["8 / 4 / 2", 1],
        ["(1 + 2) * 3", 9],
        ["-0", -0],
        ["0 * -1", -0],
        // A number can't be too large for a 64-bit float, but a result can.
        ["10 ** 400", Infinity],
    ])("calculates %j as %s", (line, value) => {
        expect(calculate(line)).toBe(value);
    });

    describe("errors", () => {
        it.each([
            ["", "expected an expression, but found the end of the input", 1],
            ["1 + $", 'unexpected character "$"', 5],
            [
                "1 2",
                'expected an operator or the end of the input, but found "2"',
                3,
            ],
        ])("rejects %j: %s at column %i", (line, message, column) => {
            expect(inputErrorOf(() => calculate(line))).toEqual({
                message,
                column,
            });
        });

        it("rejects an unclosed parenthesis, with a note at the parenthesis", () => {
            expect(inputErrorOf(() => calculate("(1 + 2"))).toEqual({
                message: "unclosed parenthesis",
                column: 7,
                notes: [{ message: "parenthesis opened here", column: 1 }],
            });
        });
    });

    it("calculates each line on its own", () => {
        const calculator = new Calculator();
        expect(calculator.calculate("1 + 2")).toBe(3);
        expect(() => calculator.calculate("1 +")).toThrow(InputError);
        expect(calculator.calculate("2 * 3")).toBe(6);
    });

    describe("result", () => {
        it("is the result of the last line that it calculated", () => {
            const calculator = new Calculator();
            expect(calculator.calculate("1 + 2")).toBe(3);
            expect(calculator.calculate("result + 1")).toBe(4);
            expect(calculator.calculate("result * result")).toBe(16);
            expect(calculator.calculate("-result")).toBe(-16);
        });

        it("has no value before the first line, which is an error at its column", () => {
            expect(inputErrorOf(() => calculate("1 + result"))).toEqual({
                message: '"result" has no value yet',
                column: 5,
            });
        });

        it("is left as it was by a line with an error", () => {
            const calculator = new Calculator();
            calculator.calculate("2");
            expect(() => calculator.calculate("result +")).toThrow(InputError);
            expect(() => calculator.calculate("result + $")).toThrow(
                InputError,
            );
            expect(calculator.calculate("result")).toBe(2);
        });

        it("still has no value after a first line with an error", () => {
            const calculator = new Calculator();
            expect(() => calculator.calculate("1 +")).toThrow(InputError);
            expect(inputErrorOf(() => calculator.calculate("result"))).toEqual({
                message: '"result" has no value yet',
                column: 1,
            });
        });

        it.each([
            ["0 * -1", -0],
            ["0 / 0", NaN],
            ["1 / 0", Infinity],
        ])("keeps the result of %s, %s, as it is", (line, value) => {
            const calculator = new Calculator();
            calculator.calculate(line);
            expect(calculator.calculate("result")).toBe(value);
        });

        it("is kept by each calculator for itself", () => {
            new Calculator().calculate("1");
            expect(
                inputErrorOf(() => new Calculator().calculate("result")),
            ).toMatchObject({ message: '"result" has no value yet' });
        });
    });

    describe("parse", () => {
        it("parses a source into a syntax tree", () => {
            const tree = new Calculator().parse(new Source("1 + -2"));
            expect(toSExpression(tree)).toBe("(add 1 (negate 2))");
        });

        it("parses a variable without needing its value", () => {
            const tree = new Calculator().parse(new Source("result * 2"));
            expect(toSExpression(tree)).toBe("(multiply result 2)");
        });

        it("changes no variable", () => {
            const calculator = new Calculator();
            calculator.calculate("5");
            calculator.parse(new Source("1 + 2"));
            expect(calculator.calculate("result")).toBe(5);
        });

        it("rejects a source that is not one valid expression, at its position in the line", () => {
            const source = new Source("(1 + 2", { column: 7 });
            expect(inputErrorOf(() => new Calculator().parse(source))).toEqual({
                message: "unclosed parenthesis",
                column: 13,
                notes: [{ message: "parenthesis opened here", column: 7 }],
            });
        });
    });

    describe("depth limits", () => {
        const { nesting, tree } = DEPTH_LIMITS;

        it("calculates expressions nested as deeply as the limits allow", () => {
            expect(
                calculate(`${"(".repeat(nesting)}1${")".repeat(nesting)}`),
            ).toBe(1);
            expect(calculate(`${"-".repeat(nesting)}2`)).toBe(
                (-1) ** nesting * 2,
            );
            expect(calculate(`2${" ** 1".repeat(nesting)}`)).toBe(2);
            expect(calculate(`1${" + 1".repeat(tree)}`)).toBe(tree + 1);
        });

        it.each([
            [
                "100,000 nested parentheses",
                `${"(".repeat(100_000)}1${")".repeat(100_000)}`,
                "expression is nested too deeply",
                nesting + 2,
            ],
            [
                "100,000 prefix operators in a row",
                `${"-".repeat(100_000)}1`,
                "expression is nested too deeply",
                nesting + 2,
            ],
            [
                // The 2 after the nth "**" is at column 5n + 1.
                "a chain of 100,000 **",
                `2${" ** 2".repeat(100_000)}`,
                "expression is nested too deeply",
                5 * (nesting + 1) + 1,
            ],
            [
                // The nth "+" is at column 4n - 1.
                "a chain of 100,000 +",
                `1${" + 1".repeat(100_000)}`,
                "operations are nested too deeply",
                4 * (tree + 1) - 1,
            ],
        ])(
            "rejects %s, rather than overflowing the call stack",
            (_, line, message, column) => {
                expect(inputErrorOf(() => calculate(line))).toEqual({
                    message,
                    column,
                });
            },
        );
    });
});
