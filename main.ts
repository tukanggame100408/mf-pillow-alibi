/** make.fun — The Pillow's Alibi: One Funny Line
 *
 * Writes the fixed pillow alibi line to /output/entry.txt as UTF-8.
 * The scorer reads one line of text; length and encoding are the only
 * things we control, so both are asserted before and after the write.
 */

// @ts-nocheck — repo ships no tsconfig/@types/node; keep this one file standalone.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const ENTRY: string =
  "I'm sorry I made you late. But between us: I have never once seen you set an alarm, and I am the only one who stayed with you until the very end.";

const MAX_CHARS = 160;
const MIN_CHARS = 1;

interface EntryCheck {
  readonly ok: boolean;
  readonly chars: number;
  readonly bytes: number;
  readonly reason: string;
}

/** Count Unicode code points, matching how the scorer counts visible text. */
function countChars(text: string): number {
  return Array.from(text).length;
}

function validate(text: string): EntryCheck {
  const chars = countChars(text);
  const bytes = Buffer.byteLength(text, "utf8");

  if (chars < MIN_CHARS) {
    return { ok: false, chars, bytes, reason: "entry is empty" };
  }
  if (chars > MAX_CHARS) {
    return { ok: false, chars, bytes, reason: `entry exceeds ${MAX_CHARS} chars` };
  }
  if (text.trim().length === 0) {
    return { ok: false, chars, bytes, reason: "entry is whitespace only" };
  }
  return { ok: true, chars, bytes, reason: "entry is valid" };
}

/** Single trailing newline: readers that strip EOL still see the exact line. */
function payload(text: string): string {
  return `${text}
`;
}

function main(): number {
  const target = resolve(process.argv[2] ?? "/output/entry.txt");
  const check = validate(ENTRY);

  if (!check.ok) {
    process.stderr.write(`invalid entry: ${check.reason}\n`);
    return 1;
  }

  mkdirSync(dirname(target), { recursive: true, mode: 0o755 });
  writeFileSync(target, payload(ENTRY), { encoding: "utf8", mode: 0o644 });

  // Read back and prove the on-disk line is exactly ENTRY (trailing EOL aside).
  const onDisk = readFileSync(target, { encoding: "utf8" });
  const diskLine = onDisk.replace(/\r?\n$/, "");
  const diskCheck = validate(diskLine);

  if (diskLine !== ENTRY || !diskCheck.ok) {
    process.stderr.write(
      `verification failed: on-disk entry mismatch (${diskCheck.chars} chars, ${diskCheck.reason})\n`,
    );
    return 1;
  }

  process.stdout.write(
    [
      `wrote ${target}`,
      `chars=${check.chars}/${MAX_CHARS}`,
      `bytes=${check.bytes}`,
      check.reason,
      "verified=on-disk match",
      "",
    ].join("\n"),
  );

  return 0;
}

process.exitCode = main();
