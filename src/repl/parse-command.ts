import {
    type Command,
    COMMAND_PREFIX,
    type CommandInfo,
    COMMANDS,
    HELP_HINT,
    isCommandLetter,
} from "#/config/repl.ts";
import { isWhitespace } from "#/config/syntax.ts";
import { InputError } from "#/errors/input-error.ts";
import { Cursor } from "#/scanning/cursor.ts";
import type { Source } from "#/source/source.ts";

const COMMANDS_BY_NAME: ReadonlyMap<string, CommandInfo> = new Map(
    Object.entries(COMMANDS),
);

export interface CommandCall {
    readonly command: Command;
}

/**
 * Parses a line that is a command, with any whitespace around it. Returns
 * `undefined` if the line is not a command, because it doesn't start with the
 * prefix.
 *
 * @throws {InputError} If no command has the name after the prefix, or if
 *     something follows the name, as no command takes an argument.
 */
export function parseCommand(line: Source): CommandCall | undefined {
    const cursor = new Cursor(line);
    cursor.skipWhile(isWhitespace);
    if (cursor.peek() !== COMMAND_PREFIX) {
        return undefined;
    }
    const start = cursor.index;
    const position = cursor.position;
    cursor.advance();
    const nameStart = cursor.index;
    cursor.skipWhile(isCommandLetter);
    const info = COMMANDS_BY_NAME.get(cursor.textFrom(nameStart));
    const text = cursor.textFrom(start);
    if (info === undefined) {
        throw new InputError(
            `unknown command "${text}"; ${HELP_HINT}`,
            position,
        );
    }
    cursor.skipWhile(isWhitespace);
    if (!cursor.isAtEnd) {
        throw new InputError(`"${text}" takes no argument`, cursor.position);
    }
    return { command: info.command };
}
