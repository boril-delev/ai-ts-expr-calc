/**
 * The REPL's texts: the messages and the prompt that it shows and the commands
 * that it takes. The REPL reads them from here, so they can change here without
 * changing the REPL.
 */

export const PROMPT = "> ";

/**
 * The code point that a command starts with. A line that starts with it, after
 * any whitespace, is a command rather than an expression, so no expression can
 * start with it.
 */
export const COMMAND_PREFIX = ":";

/** What a command does. */
export type Command = "help" | "quit" | "tree";

export interface CommandInfo {
    readonly command: Command;
    /**
     * What the help calls the argument that the command takes after its name,
     * such as `expression`. A command without it takes no argument.
     */
    readonly parameter?: string;
    /** What the help says that the command does. */
    readonly description: string;
}

/**
 * The commands, by name, without the prefix, in the order that the help lists
 * them. Several names can do the same thing. A name is made of command letters.
 */
export const COMMANDS: Readonly<Record<string, CommandInfo>> = {
    help: { command: "help", description: "show this help" },
    quit: { command: "quit", description: "quit" },
    tree: {
        command: "tree",
        parameter: "expression",
        description: "show the syntax tree of an expression",
    },
};

/** The REPL prints it once, when it starts. */
export const INITIAL_MESSAGE = `Type "${COMMAND_PREFIX}help" for help or "${COMMAND_PREFIX}quit" to quit.`;

/** The error for an unknown command ends with it. */
export const HELP_HINT = `type "${COMMAND_PREFIX}help" for a list of commands`;

const COMMAND_LETTER = /^\p{L}$/u;

/**
 * Error messages treat letters as visible (see `describeCodePoint`), so one can
 * show a name that is made of them as it was typed.
 */
export function isCommandLetter(codePoint: string): boolean {
    return COMMAND_LETTER.test(codePoint);
}
