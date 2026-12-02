#!/usr/bin/env node

import { Repl } from "#/repl/repl.ts";

await new Repl(process.stdin, process.stdout).run();
// After `:quit`, a stdin that hasn't ended, such as a pipe that another process
// keeps open, would keep the process running until it ended.
process.stdin.destroy();
