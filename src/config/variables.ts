import type { Variable } from "#/syntax-tree/expression.ts";
import type { KeywordKind } from "./syntax.ts";

/**
 * The calculator's variables: the keyword that refers to each one, and what
 * the help says that it holds. The parser and the help read them from here,
 * and the calculator gives them their values.
 */

export interface VariableInfo {
    /** The kind of keyword token that refers to the variable. */
    readonly keyword: KeywordKind;
    /** What the help says that the variable holds. */
    readonly description: string;
}

/**
 * The variables, in the order that the help lists them. It is a record over
 * every variable, so TypeScript rejects a variable without a keyword.
 */
export const VARIABLES: Readonly<Record<Variable, VariableInfo>> = {
    result: {
        keyword: "result",
        description: "the result of the last calculation",
    },
};
