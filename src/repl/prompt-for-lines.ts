import { createInterface } from "node:readline";

export type LineHandler = (line: string) => LineOutcome;

/** Whether to prompt for another line or stop. */
export type LineOutcome = "continue" | "stop";

type Ending =
    | { readonly kind: "stopped" }
    | { readonly kind: "input-ended" }
    | { readonly kind: "output-closed" }
    | { readonly kind: "failed"; readonly error: unknown };

/**
 * Writes `prompt` to `output`, reads a line from `input` and hands it to
 * `handleLine`, and repeats, until `handleLine` returns "stop", the input
 * ends or the output is closed. In a terminal, readline lets the user edit
 * the line and go back through earlier ones, and Ctrl+D (on an empty line)
 * and Ctrl+C end the input.
 *
 * When the input ends, it writes a newline, so that what comes next, such as
 * the shell's prompt, starts on a line of its own rather than after the
 * prompt.
 *
 * The output is closed when whatever reads it, such as `head`, stops reading
 * it: writing to it then fails with EPIPE (a broken pipe). It stops quietly
 * then, since nothing that it writes can be read. It leaves its listener for
 * the errors of `output` in place, and ignores those that come after it has
 * stopped.
 *
 * If `handleLine` throws, or the output fails with another error, it stops,
 * and the promise rejects with the error once readline is closed (which, in
 * a terminal, restores its mode).
 */
export async function promptForLines(
    input: NodeJS.ReadableStream,
    output: NodeJS.WritableStream,
    prompt: string,
    handleLine: LineHandler,
): Promise<void> {
    const ending = await handleLines(input, output, prompt, handleLine);
    switch (ending.kind) {
    case "stopped":
    case "output-closed":
        return;
    case "input-ended":
        output.write("\n");
        return;
    case "failed":
        throw ending.error;
    }
}

function handleLines(
    input: NodeJS.ReadableStream,
    output: NodeJS.WritableStream,
    prompt: string,
    handleLine: LineHandler,
): Promise<Ending> {
    return new Promise((resolve) => {
        const lines = createInterface({ input, output, prompt });
        let isClosed = false;
        const end = (ending: Ending): void => {
            // Resolving before closing keeps the "close" listener from
            // making the ending "input-ended".
            resolve(ending);
            lines.close();
        };
        // Each line is handled here, as soon as readline reads it, rather
        // than with `for await`, which lets readline read ahead: at the end
        // of the input, readline then closes with lines still waiting, and
        // prompting for them throws.
        lines.on("line", (line) => {
            // readline still emits the lines that it had read when it was
            // closed.
            if (isClosed) {
                return;
            }
            try {
                if (handleLine(line) === "stop") {
                    end({ kind: "stopped" });
                } else {
                    lines.prompt();
                }
            } catch (error) {
                end({ kind: "failed", error });
            }
        });
        lines.on("close", () => {
            isClosed = true;
            resolve({ kind: "input-ended" });
        });
        // Node.js reports a write's error after the write, so it can come
        // once the lines have ended, such as for the newline at the end of
        // the input. And process.stdout, unlike other streams, carries on
        // after an error, so each later write fails with an error of its
        // own. So the listener stays, as an error without one would end the
        // program with a stack trace.
        output.on("error", (error: NodeJS.ErrnoException) => {
            if (isClosed) {
                return;
            }
            end(
                error.code === "EPIPE"
                    ? { kind: "output-closed" }
                    : { kind: "failed", error },
            );
        });
        lines.prompt();
    });
}
