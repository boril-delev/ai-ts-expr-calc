#!/usr/bin/env node

import { Repl } from "#/repl/repl.ts";

await new Repl(process.stdin, process.stdout).run();
process.stdin.destroy();
