import sharp from 'sharp';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const fullPath = path.join(root, 'frontend', 'public', 'brand', 'logo-kwanzapay.png');
const markPath = path.join(root, 'frontend', 'public', 'brand', 'logo-mark.png');
const faviconPath = path.join(root, 'frontend', 'public', 'favicon.png');
const imgPath = path.join(root, 'img', 'logo_kwanzaPay.png');

const { data, info } = await sharp(fullPath).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width, height, channels } = info;
const out = Buffer.from(data);

for (let i = 0; i < out.length; i += channels) {
  const r = out[i];
  const g = out[i + 1];
  const b = out[i + 2];
  const a = out[i + 3];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const sat = max === 0 ? 0 : (max - min) / max;
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

  // Kill leftover mist / brown smudges / soft halo
  if (
    a < 55 ||
    (sat < 0.18 && lum > 0.35 && lum < 0.92) ||
    (sat < 0.3 && lum > 0.25 && lum < 0.55 && a < 160) ||
    (r > 80 && g > 50 && b < 70 && sat < 0.45 && a < 140) // brownish haze
  ) {
    out[i + 3] = 0;
  }
}

const cleaned = await sharp(out, { raw: { width, height, channels } })
  .trim({ threshold: 18 })
  .png()
  .toBuffer();

await sharp(cleaned).toFile(fullPath);
await sharp(cleaned).toFile(imgPath);

const meta = await sharp(cleaned).metadata();
const markH = Math.min(meta.height, Math.max(80, Math.round(meta.height * 0.63)));
const markBuf = await sharp(cleaned)
  .extract({ left: 0, top: 0, width: meta.width, height: markH })
  .trim({ threshold: 14 })
  .resize(512, 512, {
    fit: 'contain',
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  })
  .png()
  .toBuffer();

await sharp(markBuf).toFile(markPath);
await sharp(markBuf)
  .resize(64, 64, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .png()
  .toFile(faviconPath);

console.log(JSON.stringify({ meta, markH }, null, 2));
