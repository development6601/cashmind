import sharp from "sharp";
import fs from "fs";

const svg = fs.readFileSync("public/brand/mark.svg");

function icoFromPngs(pngBuffers, sizes) {
  const count = pngBuffers.length;
  const headerSize = 6 + 16 * count;
  let offset = headerSize;
  const entries = [];
  for (let i = 0; i < count; i++) {
    entries.push({ size: sizes[i], data: pngBuffers[i], offset });
    offset += pngBuffers[i].length;
  }
  const buf = Buffer.alloc(offset);
  buf.writeUInt16LE(0, 0);
  buf.writeUInt16LE(1, 2);
  buf.writeUInt16LE(count, 4);
  for (let i = 0; i < count; i++) {
    const e = entries[i];
    const o = 6 + i * 16;
    buf.writeUInt8(e.size >= 256 ? 0 : e.size, o);
    buf.writeUInt8(e.size >= 256 ? 0 : e.size, o + 1);
    buf.writeUInt8(0, o + 2);
    buf.writeUInt8(0, o + 3);
    buf.writeUInt16LE(1, o + 4);
    buf.writeUInt16LE(32, o + 6);
    buf.writeUInt32LE(e.data.length, o + 8);
    buf.writeUInt32LE(e.offset, o + 12);
    e.data.copy(buf, e.offset);
  }
  return buf;
}

const sizes = [16, 32, 48];
const pngs = [];
for (const s of sizes) {
  pngs.push(await sharp(svg).resize(s, s).png().toBuffer());
}
fs.writeFileSync("src/app/favicon.ico", icoFromPngs(pngs, sizes));
await sharp(svg).resize(512, 512).png().toFile("public/brand/mark.png");
await sharp(svg).resize(180, 180).png().toFile("src/app/apple-icon.png");
await sharp(svg).resize(180, 180).png().toFile("public/brand/apple-touch-icon.png");
fs.copyFileSync("public/brand/mark.svg", "src/app/icon.svg");

const markInner = fs
  .readFileSync("public/brand/mark.svg", "utf8")
  .replace(/<svg[^>]*>/, "")
  .replace("</svg>", "")
  .trim();

const logo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 248 64" fill="none" role="img" aria-label="Cashmind">
  ${markInner}
  <text x="80" y="42" fill="#0F2C44" font-family="Syne, Manrope, Avenir Next, Segoe UI, sans-serif" font-size="30" font-weight="700" letter-spacing="-0.045em">Cash<tspan fill="#1F8A96">mind</tspan></text>
</svg>
`;
fs.writeFileSync("public/brand/logo.svg", logo);
console.log("refreshed brand icons");
