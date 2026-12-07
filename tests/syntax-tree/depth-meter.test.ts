import { describe, expect, it } from "vitest";
import { DepthMeter } from "#/syntax-tree/depth-meter.ts";
import { binary, number, unary, variable } from "#tests/helpers/syntax-tree.ts";

describe("DepthMeter", () => {
    it("measures a number as 0 levels deep", () => {
        expect(new DepthMeter().measure(number(1))).toBe(0);
    });

    it("measures a variable as 0 levels deep", () => {
        const meter = new DepthMeter();
        expect(meter.measure(variable("result"))).toBe(0);
        expect(meter.measure(unary("negate", variable("result")))).toBe(1);
    });

    it("measures an operation as one level deeper than its operand", () => {
        const meter = new DepthMeter();
        expect(meter.measure(unary("negate", number(1)))).toBe(1);
        expect(meter.measure(unary("negate", unary("plus", number(1))))).toBe(
            2,
        );
    });

    it("measures an operation as one level deeper than its deepest operand", () => {
        const meter = new DepthMeter();
        // -(1 + 2)
        const deeper = unary("negate", binary("add", number(1), number(2)));
        expect(meter.measure(binary("multiply", deeper, number(3)))).toBe(3);
        expect(meter.measure(binary("multiply", number(3), deeper))).toBe(3);
    });

    it("remembers depths, so it can measure a deep tree one operation at a time", () => {
        // Measuring each operation's operands again, all the way down, would
        // overflow the call stack.
        const meter = new DepthMeter();
        let expression = number(1);
        for (let depth = 1; depth <= 100_000; depth++) {
            expression = binary("add", expression, number(1));
            meter.measure(expression);
        }
        expect(meter.measure(expression)).toBe(100_000);
    });
});
