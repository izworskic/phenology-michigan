// Run only in the scheduled worker or by explicit local command. Never import
// this file into Next.js. No SDK retries and no model-generated executable text.
import assert from "node:assert/strict";
import {
  existsSync,
  readFileSync,
  mkdirSync,
  writeFileSync,
  renameSync,
  unlinkSync,
} from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import {
  addEntry,
  checkLibrary,
  collect,
  weekOf,
} from "./weekly-illustrations.mjs";
import { noteFor } from "./field-drawing-notes.mjs";
import { stamp } from "./credit-webp.mjs";
import { subjectKey } from "../lib/field-illustrations.mjs";

export const model = "gpt-image-2.6-flare";
const ledger = "data/field-illustrations/library.json";
const base = "public/almanac/field/";
const api = "https://api.openai.com/v1/images/generations";
const runner = process.env.GITHUB_ACTIONS === "true";

export async function requestImage(prompt, key, send = fetch) {
  assert.ok(key, "The image API secret is missing.");
  const res = await send(api, {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(240000),
    headers: {
      Authorization: "Bearer " + key,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      prompt,
      n: 1,
      size: "1536x1024",
      quality: "medium",
      output_format: "png",
    }),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    // Avoid echoing a provider response which might contain private inputs.
    const code = body?.error?.code;
    const safe = [
      "invalid_api_key",
      "billing_hard_limit_reached",
      "insufficient_quota",
      "model_not_found",
      "invalid_request_error",
      "unsupported_parameter",
      "unsupported_value",
      "moderation_blocked",
      "rate_limit_exceeded",
      "organization_verification_required",
      "invalid_value",
      "billing_not_active",
    ].includes(code)
      ? code
      : "request_failed";
    throw Error(
      "Images API HTTP " + res.status + " (" + safe + "). No automatic retry.",
    );
  }
  const encoded = body?.data?.[0]?.b64_json;
  assert.ok(
    body?.data?.length === 1 &&
      typeof encoded === "string" &&
      encoded.length < 32 * 1024 * 1024,
    "Expected one image",
  );
  const bytes = Buffer.from(encoded, "base64");
  assert.ok(
    bytes.length > 1000 &&
      bytes.toString("hex", 0, 8) === "89504e470d0a1a0a" &&
      bytes.toString("ascii", 12, 16) === "IHDR" &&
      bytes.readUInt32BE(16) === 1536 &&
      bytes.readUInt32BE(20) === 1024,
    "Unexpected API image size or format",
  );
  return bytes;
}

export function encodeWebP(bytes, subject) {
  const env = { PATH: process.env.PATH, LANG: "C" };
  for (const quality of [82, 70]) {
    const result = spawnSync(
      "convert",
      [
        "-limit",
        "memory",
        "192MiB",
        "-limit",
        "disk",
        "0",
        "png:-",
        "-strip",
        "-alpha",
        "remove",
        "-quality",
        String(quality),
        "webp:-",
      ],
      { env, input: bytes, timeout: 30000, maxBuffer: 6000000 },
    );
    assert.equal(
      result.status,
      0,
      "ImageMagick could not encode the field drawing",
    );
    const image = stamp(result.stdout, subject);
    if (image.length <= 512 * 1024) return image;
  }
  throw Error("WebP exceeds the page budget");
}

export async function draw(
  brief,
  { key, send = fetch, save = publish, beforeCall = () => {} },
) {
  if (!brief.selected) return { status: brief.reason };
  const r = brief.selected;
  assert.ok(
    r.id === subjectKey(r.subject) && /^[a-z][a-z0-9-]{1,79}$/.test(r.id),
  );
  const note = noteFor(r, brief.today);
  const next = addEntry(brief, note, model);
  assert.ok(key, "No API key available");
  await beforeCall();
  const png = await requestImage(brief.prompt, key, send);
  const webp = encodeWebP(png, r.subject);
  save(r.id, webp, next);
  return {
    status: "generated",
    id: r.id,
    week: brief.week,
    model,
    bytes: webp.length,
  };
}

function publish(id, bytes, entries) {
  const dst = base + id + ".webp";
  mkdirSync(base, { recursive: true });
  const temporary = ledger + "." + process.pid + ".tmp";
  writeFileSync(dst, bytes, { flag: "wx" });
  try {
    checkLibrary(entries);
    writeFileSync(temporary, JSON.stringify(entries, null, 2) + "\n", {
      flag: "wx",
    });
    renameSync(temporary, ledger);
  } catch (e) {
    unlinkSync(dst);
    throw e;
  }
}

async function main() {
  assert.equal(
    process.argv[2],
    "--generate",
    "Pass --generate to make one billed request.",
  );
  checkLibrary();
  if (runner) {
    assert.ok(
      ["schedule", "workflow_dispatch"].includes(
        process.env.GITHUB_EVENT_NAME,
      ) &&
        process.env.GITHUB_REF === "refs/heads/main" &&
        process.env.GITHUB_REPOSITORY === "izworskic/phenology-michigan",
      "Generation restricted to the source repository main schedule or manual dispatch",
    );
  }
  const key = process.env.OPENAI_API_KEY;
  // In CI the read-only step already collected the public reports. No source
  // request is made by the step that holds the API key.
  const brief = runner
    ? JSON.parse(
        readFileSync(join(process.env.RUNNER_TEMP, "brief.json"), "utf8"),
      )
    : await collect();
  const today = new Date().toLocaleDateString("en-CA", {
    timeZone: "America/Detroit",
  });
  assert.equal(brief.today, today, "The plan is no longer current");
  if (brief.unavailable.length === 9 && brief.regionalStatus !== "current")
    throw Error("No current sources");
  if (runner)
    assert.equal(
      String(brief.week),
      process.env.RESERVED_WEEK,
      "Reservation mismatch",
    );
  if (brief.selected) {
    assert.ok(!existsSync(base + brief.selected.id + ".webp"));
    assert.equal(
      spawnSync("convert", ["-version"], { env: { PATH: process.env.PATH } })
        .status,
      0,
      "Missing WebP encoder",
    );
    console.log(
      "Selected",
      brief.selected.id,
      "in",
      brief.selected.region,
      "on",
      brief.selected.day,
    );
  }
  const result = await draw(brief, {
    key,
    beforeCall() {
      // Job runs also hold an atomic remote reservation across retries and new runners.
      const file = ".git/almanac-request-" + weekOf(brief.today);
      writeFileSync(file, brief.selected.id + "\n", {
        flag: "wx",
        mode: 0o600,
      });
    },
  });
  console.log(JSON.stringify(result));
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main().catch((e) => {
    console.error(
      e.name === "AssertionError"
        ? "Field illustration validation failed: " +
            e.message.split("\n")[0].slice(0, 125)
        : e.code === "EEXIST"
          ? "A drawing or request reservation already exists. No retry."
          : e.name === "TimeoutError"
            ? "Generation timed out. No retry."
            : e.message.slice(0, 130),
    );
    process.exitCode = 1;
  });
}
