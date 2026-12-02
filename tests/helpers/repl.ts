import { Readable } from "node:stream";
import { INITIAL_MESSAGE } from "#/config/repl.ts";
import { Repl } from "#/repl/repl.ts";
import { Output } from "./output.ts";

/** Runs a REPL on `input`, and returns everything that it wrote. */
export async function wholeSession(input: string): Promise<string> {
    const output = new Output();
    await new Repl(Readable.from([input]), output).run();
    return output.text;
}

/**
 * Runs a REPL on `input`, and returns what it wrote after its initial message.
 *
 * @throws {Error} If it didn't write the initial message first.
 */
export async function session(input: string): Promise<string> {
    const text = await wholeSession(input);
    const start = `${INITIAL_MESSAGE}\n`;
    if (!text.startsWith(start)) {
        throw new Error("The REPL did not write its initial message first");
    }
    return text.slice(start.length);
}
