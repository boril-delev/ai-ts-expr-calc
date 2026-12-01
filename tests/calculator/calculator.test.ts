import { describe, expect, it } from "vitest";
import { Calculator } from "#/calculator/calculator.ts";
import { InputError } from "#/errors/input-error.ts";

function calculate(line: string): number {
    return new Calculator().calculate(line);
}

function calculationError(line: string): { message: string; column: number } {
    try {
        calculate(line);
    } catch (error) {
        if (error instanceof InputError) {
            return { message: error.message, column: error.position.column };
        }
        throw error;
    }
    throw new Error(`Calculating ${JSON.stringify(line)} did not throw`);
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
            ["1 2", 'expected the end of the input, but found "2"', 3],
            ["(1 + 2", 'expected ")", but found the end of the input', 7],
        ])("rejects %j: %s at column %i", (line, message, column) => {
            expect(calculationError(line)).toEqual({ message, column });
        });
    });

    it("calculates each line on its own", () => {
        const calculator = new Calculator();
        expect(calculator.calculate("1 + 2")).toBe(3);
        expect(() => calculator.calculate("1 +")).toThrow(InputError);
        expect(calculator.calculate("2 * 3")).toBe(6);
    });
});
