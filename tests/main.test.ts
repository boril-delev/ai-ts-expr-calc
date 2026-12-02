import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { INITIAL_MESSAGE } from "#/config/repl.ts";

// It runs in a child process, with Node.js itself rather than Vitest:
// importing it would start a REPL on the test runner's stdin.
const MAIN = fileURLToPath(new URL("../src/main.ts", import.meta.url));

function runMain(input: string): {
    stdout: string;
    stderr: string;
    status: number | null;
} {
    const { stdout, stderr, status } = spawnSync(process.execPath, [MAIN], {
        input,
        encoding: "utf8",
    });
    return { stdout, stderr, status };
}

describe("main", () => {
    it("runs the REPL on stdin and stdout", () => {
        expect(runMain("1 + 2 * 3\n1 + $\n:quit\n")).toEqual({
            stdout: `${INITIAL_MESSAGE}\n> 7\n> col 5: error: unexpected character "$"\n> `,
            stderr: "",
            status: 0,
        });
    });

    it("ends at the end of stdin", () => {
        expect(runMain("2 ** 3 ** 2\n")).toEqual({
            stdout: `${INITIAL_MESSAGE}\n> 512\n> \n`,
            stderr: "",
            status: 0,
        });
    });

    it("exits after quit, even if stdin stays open", async () => {
        const child = spawn(process.execPath, [MAIN]);
        // So that the test fails rather than hangs if the child doesn't exit
        const timeout = setTimeout(() => child.kill(), 3000);
        try {
            const exit = new Promise<number | null>((resolve) => {
                child.once("exit", resolve);
            });
            child.stdin.write(":quit\n");
            expect(await exit).toBe(0);
        } finally {
            clearTimeout(timeout);
        }
    });

    it("ends quietly when whatever reads its stdout closes it", async () => {
        const child = spawn(process.execPath, [MAIN]);
        // So that the test fails rather than hangs if the child doesn't exit
        const timeout = setTimeout(() => child.kill(), 3000);
        try {
            let stderr = "";
            child.stderr.on("data", (chunk: Buffer) => {
                stderr += chunk.toString();
            });
            // "close" rather than "exit", so that stderr has been read
            const exit = new Promise<number | null>((resolve) => {
                child.once("close", resolve);
            });
            // Like `head`, it stops reading after the first output. Then the
            // REPL can't write the result of the next line, and stdin stays
            // open, so only the closed stdout can end it.
            child.stdout.once("data", () => {
                child.stdout.destroy();
                child.stdin.write("1 + 1\n");
            });
            expect(await exit).toBe(0);
            expect(stderr).toBe("");
        } finally {
            clearTimeout(timeout);
        }
    });

    it("ends quietly if its stdout is closed before it starts", async () => {
        const child = spawn(process.execPath, [MAIN]);
        // So that the test fails rather than hangs if the child doesn't exit
        const timeout = setTimeout(() => child.kill(), 3000);
        try {
            let stderr = "";
            child.stderr.on("data", (chunk: Buffer) => {
                stderr += chunk.toString();
            });
            // "close" rather than "exit", so that stderr has been read
            const exit = new Promise<number | null>((resolve) => {
                child.once("close", resolve);
            });
            child.stdout.destroy();
            expect(await exit).toBe(0);
            expect(stderr).toBe("");
        } finally {
            clearTimeout(timeout);
        }
    });
});
