/**
 * The REPL's texts: the prompt that it shows and the commands that it takes.
 * The REPL reads them from here, so they can change here without changing the
 * REPL.
 */

export const PROMPT = "> ";

/**
 * The commands, each mapped to what it does. Several texts can do the same
 * thing. A line that is a command's text, with any whitespace around it, runs
 * the command instead of being calculated.
 */
export const COMMANDS = {
    quit: "quit",
} as const;

export type Command = (typeof COMMANDS)[keyof typeof COMMANDS];
