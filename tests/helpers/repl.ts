import { Readable } from "node:stream";
import { Repl } from "#/repl/repl.ts";
import { Output } from "./output.ts";

/** Runs a REPL on `input`, and returns what it wrote. */
export async function session(input: string): Promise<string> {
    const output = new Output();
    await new Repl(Readable.from([input]), output).run();
    return output.text;
}
