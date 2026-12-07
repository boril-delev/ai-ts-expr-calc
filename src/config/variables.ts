import type { Variable } from "#/syntax-tree/expression.ts";
import type { KeywordKind } from "./syntax.ts";

export interface VariableInfo {
    readonly keyword: KeywordKind;
    readonly description: string;
}

export const VARIABLES: Readonly<Record<Variable, VariableInfo>> = {
    result: {
        keyword: "result",
        description: "the result of the last calculation",
    },
};
