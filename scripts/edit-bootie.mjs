/* edit-bootie.mjs — rotate the vertical baby bootie into a horizontal
 * side-profile icon via the image-edit API (SDK, base64 input).
 * Usage: NODE_PATH=$(npm root -g) node scripts/edit-bootie.mjs */
import fs from "node:fs";
import ZAI from "z-ai-web-dev-sdk";

const b64 = fs.readFileSync("/tmp/baby-bootie.png").toString("base64");

const zai = await ZAI.create();
const res = await zai.images.generations.edit({
  prompt:
    "Keep this exact soft baby bootie illustration with its plump rounded toe and folded cuff, but rotate it so it lies flat in a horizontal side profile like a shoe lying on the ground: toe pointing to the LEFT, cuff on the right, wide horizontal composition wider than tall. Keep the solid dark charcoal black fill, thin white detail line, flat vector icon style, pure white background, no text, no shadows",
  images: [{ url: `data:image/png;base64,${b64}` }],
  size: "1344x768",
});
fs.writeFileSync("/tmp/baby-bootie-h.png", Buffer.from(res.data[0].base64, "base64"));
console.log("saved /tmp/baby-bootie-h.png");
