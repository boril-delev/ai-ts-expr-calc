import { createInterface } from "node:readline";

export type LineHandler = (line: string) => LineOutcome;

export type LineOutcome = "continue" | "stop";

type Ending =
    | { readonly kind: "stopped" }
    | { readonly kind: "input-ended" }
    | { readonly kind: "output-closed" }
    | { readonly kind: "failed"; readonly error: unknown };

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
            resolve(ending);
            lines.close();
        };
        lines.on("line", (line) => {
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
