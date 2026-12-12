import sharp from 'sharp';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const input = path.join(root, 'Logo_KwanzaPay.png');
const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width, height, channels } = info;

function sample(x, y) {
  const i = (y * width + x) * channels;
  return [data[i], data[i + 1], data[i + 2], data[i + 3]];
}

const points = [
  [10, 10],
  [width - 11, 10],
  [10, height - 11],
  [width - 11, height - 11],
  [Math.floor(width / 2), 20],
  [20, Math.floor(height / 2)],
  [Math.floor(width * 0.2), Math.floor(height * 0.2)],
  [Math.floor(width * 0.8), Math.floor(height * 0.2)],
];

console.log({ width, height });
for (const [x, y] of points) {
  const [r, g, b, a] = sample(x, y);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const sat = max === 0 ? 0 : (max - min) / max;
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  console.log({ x, y, r, g, b, a, sat: +sat.toFixed(3), lum: +lum.toFixed(3) });
}
