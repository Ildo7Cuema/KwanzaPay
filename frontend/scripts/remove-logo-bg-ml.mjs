import { removeBackground } from '@imgly/background-removal-node';
import { writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const input = path.join(root, 'Logo_KwanzaPay.png');
const outDir = path.join(root, 'frontend', 'public', 'brand');
const outFull = path.join(outDir, 'logo-kwanzapay.png');
const outMark = path.join(outDir, 'logo-mark.png');
const outFavicon = path.join(root, 'frontend', 'public', 'favicon.png');
const outImg = path.join(root, 'img', 'logo_kwanzaPay.png');

console.log('Removing background with ML model…');
const blob = await removeBackground(input, {
  output: { format: 'image/png', quality: 1, type: 'foreground' },
});
const buffer = Buffer.from(await blob.arrayBuffer());

const cleaned = await sharp(buffer)
  .trim({ threshold: 12 })
  .png()
  .toBuffer();

await sharp(cleaned).toFile(outFull);

const meta = await sharp(cleaned).metadata();
const markH = Math.max(64, Math.round(meta.height * 0.6));
await sharp(cleaned)
  .extract({ left: 0, top: 0, width: meta.width, height: Math.min(markH, meta.height) })
  .trim({ threshold: 10 })
  .resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .png()
  .toFile(outMark);

await sharp(outMark)
  .resize(64, 64, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .png()
  .toFile(outFavicon);

await mkdir(path.dirname(outImg), { recursive: true });
await sharp(cleaned).toFile(outImg);

console.log(JSON.stringify({ outFull, outMark, meta }, null, 2));
