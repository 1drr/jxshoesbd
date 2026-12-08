/*
 * gen-hero-models.mjs — generate the 3 model-led campaign slides added 2026-12-08
 * (client request: professional model photography like shoe-brand ads, separate
 * mobile/PC art direction). Writes raw PNGs to /tmp/hero-gen/.
 *
 * Backend size rule (verified 2026-12-07, overrides the CLI's documented list):
 * both sides multiples of 32, 512–2880px, ≤ 2^22 px total → 1536x768 / 768x1536 OK.
 *
 * Run:  node /home/z/my-project/scripts/gen-hero-models.mjs
 * Needs z-ai-web-dev-sdk resolvable from this script's directory.
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ZAI = require("z-ai-web-dev-sdk").default ?? require("z-ai-web-dev-sdk");

const OUT = "/tmp/hero-gen";
fs.mkdirSync(OUT, { recursive: true });

/* hard no-typography clause is mandatory: "negative space for text" phrasing
   invites baked-in lettering (lesson learned from the 2026-12-07 batch) */
const NO_TEXT =
  "No text, no typography, no lettering, no numbers, no logos, no brand marks, no watermarks, no collage, single coherent scene, unbranded shoes.";

const SHOTS = [
  {
    id: "campaign-street",
    wide: `Photorealistic professional footwear advertising campaign photograph, premium sports-lifestyle brand look. A stylish young South Asian man in his mid-20s with a confident relaxed stride, walking along a clean modern city plaza with minimalist concrete architecture. He wears cropped dark denim jeans, an oversized plain white t-shirt under an open sand-colored overshirt, and chunky white-and-red retro running sneakers in crisp focus on his feet, mid-step. Composition: he stands on the right third of the wide horizontal frame walking toward the left; the entire left half of the frame is calm empty sunlit pavement and softly blurred minimal architecture, plain and uncluttered. Warm late-afternoon golden sunlight, gentle long shadows, shallow depth of field, crisp commercial fashion photography, high quality, detailed. ${NO_TEXT}`,
    tall: `Photorealistic professional footwear advertising campaign photograph, premium sports-lifestyle brand look, vertical portrait composition. A stylish young South Asian man in his mid-20s with a confident relaxed stride, walking along a clean modern city plaza with minimalist concrete architecture behind him. He wears cropped dark denim jeans, an oversized plain white t-shirt under an open sand-colored overshirt, and chunky white-and-red retro running sneakers in crisp focus on his feet, mid-step. Composition: his full-length figure occupies the upper two thirds of the tall vertical frame; the lower third is plain darker sunlit pavement fading gently toward shadow, simple and uncluttered. Warm late-afternoon golden sunlight, shallow depth of field, crisp commercial fashion photography, high quality, detailed. ${NO_TEXT}`,
  },
  {
    id: "campaign-heels",
    wide: `Photorealistic professional footwear advertising campaign photograph, elegant editorial fashion look. A graceful South Asian woman in her late 20s, poised mid-stride through a bright minimalist gallery space with warm beige walls and soft daylight from tall windows. She wears a flowing terracotta midi dress with a light dupatta draped over one shoulder, and tan block-heeled sandals in crisp focus on her feet. Composition: she stands on the right third of the wide horizontal frame walking toward the left; the left half is a clean soft-focus beige wall and polished floor, plain and uncluttered. Soft premium lighting, gentle warm tones, shallow depth of field, high quality, detailed. ${NO_TEXT}`,
    tall: `Photorealistic professional footwear advertising campaign photograph, elegant editorial fashion look, vertical portrait composition. A graceful South Asian woman in her late 20s, poised mid-stride through a bright minimalist gallery space with warm beige walls and soft daylight from tall windows. She wears a flowing terracotta midi dress with a light dupatta draped over one shoulder, and tan block-heeled sandals in crisp focus on her feet. Composition: her full-length figure occupies the upper two thirds of the tall vertical frame; the lower third is plain darker polished floor fading gently toward shadow, simple and uncluttered. Soft premium lighting, gentle warm tones, high quality, detailed. ${NO_TEXT}`,
  },
  {
    id: "campaign-formal",
    wide: `Photorealistic professional footwear advertising campaign photograph, premium menswear corporate look. A confident South Asian businessman in his mid-30s, sharply dressed in a tailored charcoal suit with a tie, walking through a sleek modern corporate lobby with polished stone floor and floor-to-ceiling glass. Polished dark-brown leather oxford shoes in crisp focus mid-step. Composition: he stands on the right third of the wide horizontal frame walking toward the left; the left half is calm empty polished stone floor with softly blurred lobby architecture, plain and uncluttered. Cool clean corporate daylight, refined muted palette, shallow depth of field, crisp commercial photography, high quality, detailed. ${NO_TEXT}`,
    tall: `Photorealistic professional footwear advertising campaign photograph, premium menswear corporate look, vertical portrait composition. A confident South Asian businessman in his mid-30s, sharply dressed in a tailored charcoal suit with a tie, walking through a sleek modern corporate lobby with floor-to-ceiling glass behind him. Polished dark-brown leather oxford shoes in crisp focus mid-step. Composition: his full-length figure occupies the upper two thirds of the tall vertical frame; the lower third is plain darker polished stone floor fading gently toward shadow, simple and uncluttered. Cool clean corporate daylight, refined muted palette, shallow depth of field, crisp commercial photography, high quality, detailed. ${NO_TEXT}`,
  },
];

async function genOne(zai, prompt, size, outPath, tries = 3) {
  for (let attempt = 1; attempt <= tries; attempt++) {
    try {
      const res = await zai.images.generations.create({ prompt, size });
      const b64 = res?.data?.[0]?.base64;
      if (!b64) throw new Error("empty response");
      const buf = Buffer.from(b64, "base64");
      if (buf.length < 20_000) throw new Error(`suspiciously small (${buf.length}B)`);
      fs.writeFileSync(outPath, buf);
      return { ok: true, bytes: buf.length, attempt };
    } catch (e) {
      console.error(`  attempt ${attempt} failed: ${e.message}`);
      if (attempt < tries) await new Promise((r) => setTimeout(r, 1500 * attempt));
      else return { ok: false, error: e.message, attempt };
    }
  }
}

const jobs = [];
for (const s of SHOTS) {
  for (const orient of ["wide", "tall"]) {
    jobs.push({ id: s.id, orient, size: orient === "wide" ? "1536x768" : "768x1536", prompt: s[orient], out: path.join(OUT, `${s.id}-${orient}.png`) });
  }
}

const zai = await ZAI.create();
const results = [];
for (const j of jobs) {
  process.stdout.write(`Generating ${j.id}-${j.orient} (${j.size}) ... `);
  const r = await genOne(zai, j.prompt, j.size, j.out);
  console.log(r.ok ? `ok ${r.bytes}B (attempt ${r.attempt})` : `FAILED: ${r.error}`);
  results.push({ ...j, ...r });
}

fs.writeFileSync(path.join(OUT, "status.json"), JSON.stringify(results, null, 2));
const failed = results.filter((r) => !r.ok);
console.log(`\nDone. ${results.length - failed.length}/${results.length} ok, out dir: ${OUT}`);
if (failed.length) { console.log("FAILED:", failed.map((f) => `${f.id}-${f.orient}`).join(", ")); process.exit(1); }
