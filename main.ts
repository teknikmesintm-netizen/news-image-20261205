// news-image-20261205 — entry program (program/v1, Node 22, stdlib only).
//
// The poster is baked into this repo as entry.png (drawn fresh in this
// session from real 5 December 2026 news). This program runs with no
// network, so it simply checks the image against the competition's gate
// limits and copies it to the output directory, byte for byte.
//
// Gate limits (sealed scorer): whole PNG, at most 1 MiB, at most
// 1024 x 1024 px, written as entry.png, mode 0644 so the grader can read it.

import { chmodSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const MAX_BYTES = 1024 * 1024;
const MAX_EDGE = 1024;
const SOURCE_NAME = "entry.png";

const here = dirname(fileURLToPath(import.meta.url));
const sourcePath = resolve(here, SOURCE_NAME);
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? "/output");
const outPath = join(outDir, SOURCE_NAME);

function fail(message: string): never {
  console.error(`entry: ${message}`);
  process.exit(1);
}

// Read the IHDR chunk (bytes 16..24 of a PNG) and return [width, height].
function readPngSize(bytes: Buffer): [number, number] {
  if (!bytes.subarray(0, 8).equals(PNG_MAGIC)) {
    fail("entry.png is not a PNG (bad signature)");
  }
  if (bytes.length < 24 || bytes.toString("ascii", 12, 16) !== "IHDR") {
    fail("entry.png has no IHDR chunk where one is expected");
  }
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  if (width === 0 || height === 0) {
    fail(`entry.png has an impossible size ${width}x${height}`);
  }
  return [width, height];
}

function sha256Hex(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}

// ---- run: validate the baked poster, then copy it out unchanged ----

const image = readFileSync(sourcePath);
const [width, height] = readPngSize(image);

if (image.length > MAX_BYTES) {
  fail(`entry.png is ${image.length} bytes, over the 1 MiB limit`);
}
if (width > MAX_EDGE || height > MAX_EDGE) {
  fail(`entry.png is ${width}x${height}, over the 1024x1024 limit`);
}

mkdirSync(outDir, { recursive: true });
writeFileSync(outPath, image);
chmodSync(outPath, 0o644);

const digest = sha256Hex(image);
console.log(`entry.png: ${image.length} bytes, ${width}x${height}, sha256 ${digest}`);
console.log(`wrote ${outPath}`);
