import sharp from 'sharp';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdir } from 'node:fs/promises';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '../..');
const input = path.join(root, 'Logo_KwanzaPay.png');
const outDir = path.join(root, 'frontend', 'public', 'brand');
const outFull = path.join(outDir, 'logo-kwanzapay.png');
const outMark = path.join(outDir, 'logo-mark.png');
const outFavicon = path.join(root, 'frontend', 'public', 'favicon.png');
const outImg = path.join(root, 'img', 'logo_kwanzaPay.png');

// Pre-crop: drop decorative bottom wave + side ribbons margins
const srcMeta = await sharp(input).metadata();
const pre = await sharp(input)
  .extract({
    left: Math.round(srcMeta.width * 0.08),
    top: Math.round(srcMeta.height * 0.02),
    width: Math.round(srcMeta.width * 0.84),
    height: Math.round(srcMeta.height * 0.82),
  })
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });

const { data, info } = pre;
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

  const isMist =
    (a < 230 && sat < 0.2 && lum > 0.4) ||
    (sat < 0.1 && lum > 0.5) ||
    (sat < 0.16 && lum > 0.68) ||
    (a < 160 && sat < 0.25 && lum > 0.35);

  const isNearWhiteGray = lum > 0.78 && sat < 0.14;

  if (isMist || isNearWhiteGray || a < 28) {
    out[i + 3] = 0;
  } else if (sat > 0.28 && a < 220) {
    out[i + 3] = Math.min(255, Math.round(a * 1.15 + 20));
  }
}

// Edge cleanup
for (let y = 1; y < height - 1; y += 1) {
  for (let x = 1; x < width - 1; x += 1) {
    const i = (y * width + x) * channels;
    if (out[i + 3] === 0) continue;
    let t = 0;
    for (let dy = -1; dy <= 1; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        if (!dx && !dy) continue;
        if (out[((y + dy) * width + (x + dx)) * channels + 3] === 0) t += 1;
      }
    }
    const max = Math.max(out[i], out[i + 1], out[i + 2]);
    const min = Math.min(out[i], out[i + 1], out[i + 2]);
    const sat = max === 0 ? 0 : (max - min) / max;
    if (t >= 5 && sat < 0.38) out[i + 3] = 0;
  }
}

let minX = width;
let minY = height;
let maxX = -1;
let maxY = -1;

for (let y = 0; y < height; y += 1) {
  for (let x = 0; x < width; x += 1) {
    if (out[(y * width + x) * channels + 3] < 30) continue;
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }
}

if (maxX < 0) throw new Error('No opaque pixels found after cleanup');

const padX = Math.max(8, Math.round((maxX - minX + 1) * 0.04));
const padY = Math.max(8, Math.round((maxY - minY + 1) * 0.04));
minX = Math.max(0, minX - padX);
minY = Math.max(0, minY - padY);
maxX = Math.min(width - 1, maxX + padX);
maxY = Math.min(height - 1, maxY + padY);

const cropW = maxX - minX + 1;
const cropH = maxY - minY + 1;

const cropped = await sharp(out, { raw: { width, height, channels } })
  .extract({ left: minX, top: minY, width: cropW, height: cropH })
  .png()
  .toBuffer();

const trimmed = await sharp(cropped).trim({ threshold: 12 }).png().toBuffer();
await sharp(trimmed).png().toFile(outFull);

const meta = await sharp(trimmed).metadata();
const markH = Math.min(meta.height, Math.max(80, Math.round(meta.height * 0.64)));
const markBuf = await sharp(trimmed)
  .extract({ left: 0, top: 0, width: meta.width, height: markH })
  .trim({ threshold: 10 })
  .resize(512, 512, {
    fit: 'contain',
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  })
  .png()
  .toBuffer();

await sharp(markBuf).toFile(outMark);
await sharp(markBuf)
  .resize(64, 64, {
    fit: 'contain',
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  })
  .png()
  .toFile(outFavicon);

await mkdir(path.dirname(outImg), { recursive: true });
await sharp(trimmed).png().toFile(outImg);

console.log(
  JSON.stringify(
    {
      source: { width: srcMeta.width, height: srcMeta.height },
      bbox: { minX, minY, maxX, maxY, cropW, cropH },
      final: meta,
      outFull,
      outMark,
      outImg,
    },
    null,
    2,
  ),
);
