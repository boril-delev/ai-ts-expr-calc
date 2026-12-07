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
    readonly argument: Source;
}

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
    if (info.parameter === undefined && !cursor.isAtEnd) {
        throw new InputError(`"${text}" takes no argument`, cursor.position);
    }
    return { command: info.command, argument: cursor.rest() };
}
