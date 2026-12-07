import type {
    BinaryOperator,
    UnaryOperator,
} from "#/syntax-tree/expression.ts";
import type { SymbolKind } from "./syntax.ts";

export type OperatorLevel = PrefixOperatorLevel | InfixOperatorLevel;

export interface PrefixOperatorLevel {
    readonly fixity: "prefix";
    readonly operators: OperatorsByKind<UnaryOperator>;
}

export interface InfixOperatorLevel {
    readonly fixity: "infix";
    readonly associativity: Associativity;
    readonly operators: OperatorsByKind<BinaryOperator>;
}

export type OperatorsByKind<Operator> = Readonly<
    Partial<Record<SymbolKind, Operator>>
>;

export type Associativity = "left" | "right";

export const OPERATOR_LEVELS: readonly OperatorLevel[] = [
    {
        fixity: "infix",
        associativity: "right",
        operators: { power: "power" },
    },
    {
        fixity: "prefix",
        operators: { plus: "plus", minus: "negate" },
    },
    {
        fixity: "infix",
        associativity: "left",
        operators: { multiply: "multiply", divide: "divide" },
    },
    {
        fixity: "infix",
        associativity: "left",
        operators: { plus: "add", minus: "subtract" },
    },
];

export const OPERATOR_NAMES: Readonly<
    Record<UnaryOperator | BinaryOperator, string>
> = {
    plus: "unary plus",
    negate: "unary minus",
    add: "addition",
    subtract: "subtraction",
    multiply: "multiplication",
    divide: "division",
    power: "exponentiation",
};
