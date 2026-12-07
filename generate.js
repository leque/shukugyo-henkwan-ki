#!/usr/bin/env deno --allow-read
import { TextLineStream } from "jsr:@std/streams/text-line-stream";

const f = await Deno.open(Deno.args.at(0));
const readable = f.readable
      .pipeThrough(new TextDecoderStream())
      .pipeThrough(new TextLineStream());
const result = [];

let first = true;
for await (const line of readable) {
    if (!first) {
        const [zi, yomi] = line.split(",");
        result.push({zi, yomi});
    }
    first = false;
}

const grouped = [...Map.groupBy(result, x => x.yomi)
      .entries()
      .map(([yomi, vs]) => [yomi, vs.map(v => v.zi)])];

console.log("var zihom = ");
console.log(JSON.stringify(grouped))
console.log(";");
