import {
    OPERATOR_LEVELS,
    OPERATOR_NAMES,
    type OperatorLevel,
} from "#/config/operators.ts";
import { COMMAND_PREFIX, type CommandInfo, COMMANDS } from "#/config/repl.ts";
import {
    type KeywordKind,
    KEYWORDS,
    keywordsOf,
    type SymbolKind,
    symbolOf,
    SYMBOLS,
} from "#/config/syntax.ts";
import { type VariableInfo, VARIABLES } from "#/config/variables.ts";
import type { Variable } from "#/syntax-tree/expression.ts";

type Symbols = Readonly<Record<string, SymbolKind>>;

type Keywords = Readonly<Record<string, KeywordKind>>;

type Row = readonly [usage: string, meaning: string];

export function formatHelp(
    commands: Readonly<Record<string, CommandInfo>> = COMMANDS,
    levels: readonly OperatorLevel[] = OPERATOR_LEVELS,
    symbols: Symbols = SYMBOLS,
    variables: Readonly<Record<Variable, VariableInfo>> = VARIABLES,
    keywords: Keywords = KEYWORDS,
): string {
    return [
        "Commands:",
        ...formatTable(commandRows(commands)),
        "",
        "Operators, from the lowest priority to the highest:",
        ...formatTable([
            ...levels.toReversed().map((level) => levelRow(level, symbols)),
            parenthesesRow(symbols),
        ]),
        "",
        "Variables:",
        ...formatTable(
            Object.values(variables).map((info) => variableRow(info, keywords)),
        ),
    ].join("\n");
}

function commandRows(commands: Readonly<Record<string, CommandInfo>>): Row[] {
    return Object.entries(commands).map(([name, info]) => [
        commandUsage(name, info),
        info.description,
    ]);
}

function commandUsage(name: string, { parameter }: CommandInfo): string {
    const text = `${COMMAND_PREFIX}${name}`;
    return parameter === undefined ? text : `${text} <${parameter}>`;
}

function parenthesesRow(symbols: Symbols): Row {
    const open = symbolOf("open-paren", symbols);
    const close = symbolOf("close-paren", symbols);
    return [`${open}a${close}`, "parentheses"];
}

function levelRow(level: OperatorLevel, symbols: Symbols): Row {
    const usages: string[] = [];
    const names = new Set<string>();
    for (const [symbol, kind] of Object.entries(symbols)) {
        const operator = level.operators[kind];
        if (operator !== undefined) {
            usages.push(
                level.fixity === "prefix" ? `${symbol}a` : `a ${symbol} b`,
            );
            names.add(OPERATOR_NAMES[operator]);
        }
    }
    return [usages.join(", "), Array.from(names).join(", ")];
}

function variableRow(
    { keyword, description }: VariableInfo,
    keywords: Keywords,
): Row {
    return [keywordsOf(keyword, keywords).join(", "), description];
}

function formatTable(rows: readonly Row[]): string[] {
    const width = Math.max(0, ...rows.map(([usage]) => usage.length));
    return rows.map(
        ([usage, meaning]) => `  ${usage.padEnd(width)}  ${meaning}`,
    );
}
