import { TextDecoder, TextEncoder } from "node:util";
import { ReadableStream, TransformStream, WritableStream } from "node:stream/web";
import { BroadcastChannel } from "node:worker_threads";
import "whatwg-fetch";
import "@testing-library/jest-dom";

Object.defineProperty(globalThis, "TextEncoder", {
  value: TextEncoder,
});

Object.defineProperty(globalThis, "TextDecoder", {
  value: TextDecoder,
});

Object.defineProperty(globalThis, "ReadableStream", {
  value: ReadableStream,
});

Object.defineProperty(globalThis, "TransformStream", {
  value: TransformStream,
});

Object.defineProperty(globalThis, "WritableStream", {
  value: WritableStream,
});

Object.defineProperty(globalThis, "BroadcastChannel", {
  value: BroadcastChannel,
});
