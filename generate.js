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
        const [kanji, reading] = line.split(",");
        result.push({kanji, reading});
    }
    first = false;
}

const grouped = [...Map.groupBy(result, x => x.reading)
      .entries()
      .map(([reading, vs]) => [reading, [...new Set(vs.map(v => v.kanji))]])];

console.log("var readingTable = ");
console.log(JSON.stringify(grouped))
console.log(";");
