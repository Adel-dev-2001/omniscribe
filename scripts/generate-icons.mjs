import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import sharp from 'sharp';

const PUBLIC_DIR = resolve(process.cwd(), 'public');
const FAVICON_PATH = resolve(PUBLIC_DIR, 'favicon.svg');
const ICON_BG = '#0B0F19';

async function renderStandardIcon(svgBuffer, size, outFile) {
  await sharp(svgBuffer, { density: 600 })
    .resize(size, size)
    .png()
    .toFile(resolve(PUBLIC_DIR, outFile));
}

async function renderPaddedOpaqueIcon(svgBuffer, size, padRatio, outFile) {
  const innerSize = Math.round(size * (1 - padRatio * 2));
  const padStart = Math.floor((size - innerSize) / 2);
  const padEnd = size - innerSize - padStart;

  await sharp(svgBuffer, { density: 600 })
    .resize(innerSize, innerSize)
    .extend({
      top: padStart,
      bottom: padEnd,
      left: padStart,
      right: padEnd,
      background: ICON_BG
    })
    .flatten({ background: ICON_BG })
    .png()
    .toFile(resolve(PUBLIC_DIR, outFile));
}

async function renderOgImage(svgBuffer) {
  const logoOverlay = await sharp(svgBuffer, { density: 600 }).resize(248, 248).png().toBuffer();

  const canvasSvg = Buffer.from(`
    <svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="accentBar" x1="468" y1="406" x2="648" y2="406" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#38BDF8" />
          <stop offset="50%" stop-color="#6366F1" />
          <stop offset="100%" stop-color="#A855F7" />
        </linearGradient>
      </defs>
      <rect width="1200" height="630" fill="#070A11" />
      <rect x="36" y="36" width="1128" height="558" rx="28" fill="#090D16" stroke="#1E293B" stroke-width="2" />
      <circle cx="330" cy="300" r="220" fill="#0EA5E9" fill-opacity="0.09" />
      <circle cx="910" cy="350" r="230" fill="#6366F1" fill-opacity="0.12" />
      <text x="470" y="320" font-family="Segoe UI, Inter, DejaVu Sans, Arial, sans-serif" font-size="92" font-weight="800" fill="#F8FAFC">OmniScribe</text>
      <text x="472" y="378" font-family="Segoe UI, Inter, DejaVu Sans, Arial, sans-serif" font-size="34" font-weight="400" fill="#94A3B8">Browser OCR &amp; Unicode Extractor</text>
      <rect x="472" y="406" width="180" height="6" rx="3" fill="url(#accentBar)" />
    </svg>
  `);

  await sharp(canvasSvg)
    .composite([{ input: logoOverlay, left: 162, top: 191 }])
    .flatten({ background: '#070A11' })
    .png()
    .toFile(resolve(PUBLIC_DIR, 'og-image.png'));
}

async function main() {
  const svgBuffer = await readFile(FAVICON_PATH);

  await renderStandardIcon(svgBuffer, 192, 'icon-192.png');
  await renderStandardIcon(svgBuffer, 512, 'icon-512.png');
  await renderPaddedOpaqueIcon(svgBuffer, 512, 0.14, 'icon-512-maskable.png');
  await renderPaddedOpaqueIcon(svgBuffer, 180, 0.14, 'apple-touch-icon.png');
  await renderOgImage(svgBuffer);

  console.log(
    'Generated icon-192.png, icon-512.png, icon-512-maskable.png, apple-touch-icon.png, og-image.png'
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
