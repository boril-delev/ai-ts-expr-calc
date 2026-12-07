export const PROMPT = "> ";

export const COMMAND_PREFIX = ":";

export type Command = "help" | "quit" | "tree";

export interface CommandInfo {
    readonly command: Command;
    readonly parameter?: string;
    readonly description: string;
}

export const COMMANDS: Readonly<Record<string, CommandInfo>> = {
    help: { command: "help", description: "show this help" },
    quit: { command: "quit", description: "quit" },
    tree: {
        command: "tree",
        parameter: "expression",
        description: "show the syntax tree of an expression",
    },
};

export const INITIAL_MESSAGE = `Type "${COMMAND_PREFIX}help" for help or "${COMMAND_PREFIX}quit" to quit.`;

export const HELP_HINT = `type "${COMMAND_PREFIX}help" for a list of commands`;

const COMMAND_LETTER = /^\p{L}$/u;

export function isCommandLetter(codePoint: string): boolean {
    return COMMAND_LETTER.test(codePoint);
}
