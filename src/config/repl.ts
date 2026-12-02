/**
 * The REPL's texts: the prompt that it shows and the commands that it takes.
 * The REPL reads them from here, so they can change here without changing the
 * REPL.
 */

export const PROMPT = "> ";

/**
 * The code point that a command starts with. A line that starts with it, after
 * any whitespace, is a command rather than an expression, so no expression can
 * start with it.
 */
export const COMMAND_PREFIX = ":";

/**
 * The commands' names, without the prefix, each mapped to what the command
 * does. Several names can do the same thing. A name is made of command
 * letters.
 */
export const COMMANDS = {
    quit: "quit",
} as const;

export type Command = (typeof COMMANDS)[keyof typeof COMMANDS];

const COMMAND_LETTER = /^\p{L}$/u;

/**
 * Error messages treat letters as visible (see `describeCodePoint`), so one can
 * show a name that is made of them as it was typed.
 */
export function isCommandLetter(codePoint: string): boolean {
    return COMMAND_LETTER.test(codePoint);
}
