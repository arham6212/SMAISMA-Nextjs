// Builds every icon and brand export from the SVGs in public/brand.
// Usage: node scripts/build-icons.mjs  (re-run after editing a source SVG)
import { mkdir, readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const GOLD = "#C9A062";
const DARK = "#211810";
// The cup from the top of the logo, redrawn as a vector (14.5 x 13.5 units).
const CUP = "M0.3 0.6H14.1L12.85 7.3A5.75 5.75 0 0 1 1.35 7.3ZM4.4 7.75H10A2.8 2.8 0 0 1 4.4 7.75Z";

// Cup centred on a square of `size` units, `share` of its width.
const cupOn = (size, share, fill) => {
  const scale = (size * share) / 14.5;
  const x = (size - 14.5 * scale) / 2, y = (size - 13.5 * scale) / 2;
  return `<path fill="${fill}" fill-rule="evenodd" transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${scale.toFixed(4)})" d="${CUP}"/>`;
};
const svg = (body, size = 512) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}"><title>Smaisma</title>${body}</svg>\n`;

const mark = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 14.5 13.5"><title>Smaisma</title><path fill="${GOLD}" fill-rule="evenodd" d="${CUP}"/></svg>\n`;
const tile = svg(`<rect width="512" height="512" rx="112" fill="${DARK}"/>${cupOn(512, 0.62, GOLD)}`); // rounded, for tabs
const square = svg(`<rect width="512" height="512" fill="${DARK}"/>${cupOn(512, 0.56, GOLD)}`); // iOS rounds it itself
const maskable = svg(`<rect width="512" height="512" fill="${DARK}"/>${cupOn(512, 0.46, GOLD)}`); // inside the 80% safe zone

// Render at twice the output size, whatever the SVG's own units.
const png = (source, width, height = width) => sharp(Buffer.from(source), {
  density: Math.min(72 * 2 * width / Number(source.match(/viewBox="0 0 ([\d.]+)/)[1]), 100000),
})
  .resize(width, height, { fit: "contain", background: "#0000" }).png({ compressionLevel: 9 }).toBuffer();

// ICO holding PNG images (supported by every current browser).
const ico = (images) => {
  const header = Buffer.alloc(6 + 16 * images.length);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach(({ size, data }, i) => {
    const entry = 6 + 16 * i;
    header.writeUInt8(size % 256, entry);
    header.writeUInt8(size % 256, entry + 1);
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(data.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += data.length;
  });
  return Buffer.concat([header, ...images.map(({ data }) => data)]);
};

await mkdir("public/brand/png", { recursive: true });
const logo = await readFile("public/brand/smaisma-logo.svg", "utf8");
const files = {
  "public/brand/smaisma-mark.svg": mark,
  "public/brand/smaisma-icon.svg": tile,
  "app/icon.svg": tile,
  "app/apple-icon.png": await png(square, 180),
  "app/favicon.ico": ico(await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await png(tile, size) })))),
  "public/icon-192.png": await png(tile, 192),
  "public/icon-512.png": await png(tile, 512),
  "public/icon-maskable-512.png": await png(maskable, 512),
  "public/brand/png/smaisma-icon-1024.png": await png(tile, 1024),
};
for (const size of [32, 64, 128, 256, 512]) files[`public/brand/png/smaisma-mark-${size}.png`] = await png(mark, size, Math.round(size * 13.5 / 14.5));
for (const scale of [2, 4, 8]) files[`public/brand/png/smaisma-logo@${scale}x.png`] = await png(logo, 182 * scale, 74 * scale);

for (const [path, content] of Object.entries(files)) await writeFile(path, content);
console.log(Object.keys(files).join("\n"));
