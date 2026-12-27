// Balanced brackets checker for make.fun's first-to-pass bounty.
// Reads the single /input/<id>.in file as raw bytes and writes one
// "true" or "false" line per input line to /output/<id>.out.
// Only the six ASCII bracket bytes count; every other byte (including
// UTF-8 continuation bytes, NUL, BOM and separator characters) is
// ignored. Lines end at LF (0x0A) and nowhere else, so splitting is
// done on bytes, never on decoded text.
const fs = require("fs");

const inputDir = "/input";
const name = fs.readdirSync(inputDir).find((entry) => entry.endsWith(".in"));
const data = fs.readFileSync(inputDir + "/" + name);

// kind[byte]: 1/2/3 for the openers ( [ {, -1/-2/-3 for the closers
// ) ] }, 0 for everything else.
const kind = new Int8Array(256);
kind[0x28] = 1; // (
kind[0x5b] = 2; // [
kind[0x7b] = 3; // {
kind[0x29] = -1; // )
kind[0x5d] = -2; // ]
kind[0x7d] = -3; // }

const verdicts = [];
// Open brackets as a fixed typed-array stack: the brief caps a line at
// 40,000 bracket characters, and the buffer grows if a line ever holds
// more openers than that, so depth is never the failure mode.
let stack = new Uint8Array(40000);
let depth = 0;
let balanced = true;
let lineHasBytes = false;

for (let i = 0; i < data.length; i++) {
  const byte = data[i];
  if (byte === 0x0a) {
    // LF ends the line: it passes only if nothing failed and every
    // opener was closed.
    verdicts.push(balanced && depth === 0 ? "true" : "false");
    depth = 0;
    balanced = true;
    lineHasBytes = false;
    continue;
  }
  lineHasBytes = true;
  if (!balanced) continue; // verdict already false; skip to the LF
  const k = kind[byte];
  if (k > 0) {
    if (depth === stack.length) {
      const grown = new Uint8Array(stack.length * 2);
      grown.set(stack);
      stack = grown;
    }
    stack[depth++] = k;
  } else if (k < 0) {
    if (depth === 0 || stack[depth - 1] !== -k) {
      balanced = false;
      depth = 0;
    } else {
      depth--;
    }
  }
}
// The brief promises a trailing LF, so this only fires on a final
// partial line; judge it the same way rather than dropping it.
if (lineHasBytes) {
  verdicts.push(balanced && depth === 0 ? "true" : "false");
}

fs.mkdirSync("/output", { recursive: true });
fs.writeFileSync(
  "/output/" + name.slice(0, -3) + ".out",
  verdicts.length === 0 ? "" : verdicts.join("\n") + "\n"
);
