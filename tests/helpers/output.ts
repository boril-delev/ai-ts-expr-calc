import { Writable } from "node:stream";

/** Collects what is written to it as text. */
export class Output extends Writable {
    text = "";

    override _write(
        chunk: Buffer,
        _encoding: BufferEncoding,
        callback: () => void,
    ): void {
        this.text += chunk.toString();
        callback();
    }
}
