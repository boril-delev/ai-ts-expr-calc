import { Writable } from "node:stream";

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
