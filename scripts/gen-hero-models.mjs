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

const OUT = "/tmp/hero-gen-v2";
fs.mkdirSync(OUT, { recursive: true });

/* hard no-typography clause is mandatory: "negative space for text" phrasing
   invites baked-in lettering (lesson learned 2026-12-07, re-confirmed 2026-12-08:
   even raw-photo wording leaks posters/signage in tall frames without the
   "no signage/posters/graphic design" spell-out) */
const NO_TEXT =
  "Pure unedited raw photograph only: absolutely no text, no typography, no lettering, no numbers, no logos, no brand marks, no signage, no posters, no billboards, no banners, no wall art, no graphic design overlays, no watermarks, no borders, single coherent scene, completely unbranded plain shoes with blank panels.";

/* v2 (2026-12-08, client: "আরো প্রফেশনাল আরো দারুণ") — cinematic dark-studio
   campaign look: charcoal/plum/ink seamless backdrops, dramatic rim + gel
   lighting, haze, reflective floor; model on the right third (wide) / upper
   two thirds (tall), opposite side clean dark negative space for HTML copy */
const SHOTS = [
  {
    id: "campaign-street",
    wide: `Cinematic premium footwear campaign photograph shot in a dark professional studio. A stylish athletic young South Asian man in his mid-20s captured mid-stride in a powerful dynamic step, one heel lifted off the ground, wearing cropped dark denim jeans, an oversized plain white t-shirt under an open sand-colored overshirt, and chunky white-and-red retro running sneakers with completely blank logo-free panels, sneakers in razor-sharp focus. The model is brightly lit and emerging from darkness: deep charcoal seamless studio backdrop, dramatic rim lighting outlining his silhouette, a subtle deep-red gel light glowing from one side, thin atmospheric haze catching the light beams, glossy dark studio floor with a faint reflection of the model. One single continuous photograph with exactly one pair of sneakers, worn on his feet — no extra shoes, no floating objects, no duplicates anywhere. Composition: his complete full figure stands on the right third of the wide horizontal frame walking toward the left; the top of his head and his hair are fully visible with clear dark empty studio space above them, and his feet stay well inside the bottom edge; the left two thirds of the frame are clean dark empty studio space with soft light falloff. High contrast cinematic color grade, crisp commercial sports campaign photography, high quality, detailed. ${NO_TEXT}`,
    tall: `Cinematic premium footwear campaign photograph shot in a dark professional studio, vertical portrait composition. A stylish athletic young South Asian man in his mid-20s captured mid-stride in a powerful dynamic step, one heel lifted off the ground, wearing cropped dark denim jeans, an oversized plain white t-shirt under an open sand-colored overshirt, and chunky white-and-red retro running sneakers with completely blank logo-free panels, sneakers in razor-sharp focus. The model is brightly lit and emerging from darkness: deep charcoal seamless studio backdrop behind him, dramatic rim lighting outlining his silhouette, a subtle deep-red gel light glowing from one side, thin atmospheric haze catching the light beams. Composition: his full-length figure from head to feet occupies the upper two thirds of the tall vertical frame with generous headroom; the lower third is plain dark glossy studio floor fading to near-black, simple and uncluttered. High contrast cinematic color grade, crisp commercial sports campaign photography, high quality, detailed. ${NO_TEXT}`,
  },
  {
    id: "campaign-heels",
    wide: `Cinematic premium footwear campaign photograph shot in a dark professional studio. An elegant South Asian woman in her late 20s captured mid-turn in graceful motion, her flowing terracotta midi dress with a light dupatta sweeping through the air, tan block-heeled sandals in razor-sharp focus, one foot stepping elegantly. The model is brightly lit and emerging from darkness: deep plum-charcoal seamless studio backdrop, a single dramatic spotlight from above, soft rim light outlining her silhouette, thin atmospheric haze, polished dark floor with a subtle reflection of her figure. Composition: her full figure from head to feet stands on the right third of the wide horizontal frame, generous headroom above; the left two fifths are clean dark empty studio space with gentle light falloff. Editorial fashion campaign photography, cinematic color grade, high quality, detailed. ${NO_TEXT}`,
    tall: `Cinematic premium footwear campaign photograph shot in a dark professional studio, vertical portrait composition. An elegant South Asian woman in her late 20s captured mid-turn in graceful motion, her flowing terracotta midi dress with a light dupatta sweeping through the air, tan block-heeled sandals in razor-sharp focus, one foot stepping elegantly. The model is brightly lit and emerging from darkness: deep plum-charcoal seamless studio backdrop behind her, a single dramatic spotlight from above, soft rim light outlining her silhouette, thin atmospheric haze. One single continuous photograph from the top edge to the bottom edge — her figure and the floor continue seamlessly into the dark lower third, with no insets, no close-up panels, no second scene, no split composition. Composition: her full-length figure from head to feet occupies the upper two thirds of the tall vertical frame with generous headroom; the lower third is the same plain dark polished studio floor fading to near-black, simple and uncluttered. Editorial fashion campaign photography, cinematic color grade, high quality, detailed. ${NO_TEXT}`,
  },
  {
    id: "campaign-formal",
    wide: `Cinematic premium footwear campaign photograph shot in a dark professional studio. A confident South Asian businessman in his mid-30s, sharply dressed in a tailored charcoal three-piece suit with a tie, captured mid-stride stepping forward with assured posture, polished dark-brown leather oxford shoes in razor-sharp focus mid-step. The model is brightly lit and emerging from darkness: deep ink-charcoal seamless studio backdrop, a single dramatic overhead spotlight pooling light on the floor around him, subtle cool rim light, thin atmospheric haze, plain polished dark floor showing only his own faint soft reflection. Composition: his full figure from head to feet stands on the right third of the wide horizontal frame walking toward the left, generous headroom above; the left two fifths are clean dark empty studio space with soft light falloff. Luxury menswear campaign photography, cinematic color grade, high quality, detailed. ${NO_TEXT}`,
    tall: `Cinematic premium footwear campaign photograph shot in a dark professional studio, vertical portrait composition. A confident South Asian businessman in his mid-30s, sharply dressed in a tailored charcoal three-piece suit with a tie, captured mid-stride stepping forward with assured posture, polished dark-brown leather oxford shoes in razor-sharp focus mid-step. The model is brightly lit and emerging from darkness: deep ink-charcoal seamless studio backdrop behind him, a single dramatic overhead spotlight, subtle cool rim light, thin atmospheric haze. One single continuous photograph from the top edge to the bottom edge — his figure and the floor continue seamlessly into the dark lower third, with no insets, no close-up product shots, no loose shoes standing on the floor, no second scene, no split composition; the lower third contains nothing but the plain dark floor and his own faint reflection. Composition: his full-length figure from head to feet occupies the upper two thirds of the tall vertical frame with generous headroom; the lower third is the same plain dark reflective studio floor fading to near-black, simple and uncluttered. Luxury menswear campaign photography, cinematic color grade, high quality, detailed. ${NO_TEXT}`,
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

/* optional filter: node gen-hero-models.mjs --only campaign-street,campaign-formal --orient tall,wide */
const onlyArg = process.argv.indexOf("--only");
const orientArg = process.argv.indexOf("--orient");
const onlyIds = onlyArg > -1 ? process.argv[onlyArg + 1].split(",").map((s) => s.trim()) : null;
const onlyOrients = orientArg > -1 ? process.argv[orientArg + 1].split(",").map((s) => s.trim()) : null;

const jobs = [];
for (const s of SHOTS) {
  for (const orient of ["wide", "tall"]) {
    if (onlyIds && !onlyIds.includes(s.id)) continue;
    if (onlyOrients && !onlyOrients.includes(orient)) continue;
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
