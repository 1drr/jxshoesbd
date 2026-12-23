/* hero-wide-from-tall.mjs — recompose the approved TALL hero photo into a
 * matching WIDE banner via the image-edit API (guarantees the same sandal
 * product). Writes /tmp/heels-studio-wide3.jpg.
 * Usage: NODE_PATH=$(npm root -g) node scripts/hero-wide-from-tall.mjs */
import fs from "node:fs";

const ZAI = (await import("z-ai-web-dev-sdk")).default;
const b64 = fs.readFileSync("/tmp/heels-studio-tall.jpg").toString("base64");
const zai = await ZAI.create();
const res = await zai.images.generations.edit({
  prompt:
    "Same exact women's strappy tan block-heel sandal from this reference photo, same warm terracotta studio backdrop and glossy dark reflective surface, but recompose as a WIDE horizontal banner: the sandal placed on the right side of the frame, the left side mostly dark empty terracotta backdrop. Keep the cinematic spotlight mood, product only, no person, no text, no watermark.",
  images: [{ url: "data:image/jpeg;base64," + b64 }],
  size: "1344x768",
});
fs.writeFileSync("/tmp/heels-studio-wide3.jpg", Buffer.from(res.data[0].base64, "base64"));
console.log("saved /tmp/heels-studio-wide3.jpg");
