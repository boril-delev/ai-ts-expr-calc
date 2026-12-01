import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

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
        expect(runMain("1 + 2 * 3\n1 + $\nquit\n")).toEqual({
            stdout: '> 7\n> error at column 5: unexpected character "$"\n> ',
            stderr: "",
            status: 0,
        });
    });

    it("ends at the end of stdin", () => {
        expect(runMain("2 ** 3 ** 2\n")).toEqual({
            stdout: "> 512\n> \n",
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
            child.stdin.write("quit\n");
            expect(await exit).toBe(0);
        } finally {
            clearTimeout(timeout);
        }
    });
});
