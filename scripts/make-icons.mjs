// Writes the app icons (PNG) from the accent colour in design/tokens.json.
// Run after a rebrand: node scripts/make-icons.mjs
// Design: accent background, five white "sound bars" inside the central safe zone (works as a maskable icon).
import { deflateSync, crc32 } from "node:zlib";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const tokens = JSON.parse(readFileSync(join(root, "design", "tokens.json"), "utf8"));
const hex = tokens.color.accent.replace("#", "");
const accent = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));

function png(size) {
  const bars = [0.35, 0.6, 0.85, 0.6, 0.35]; // bar heights as a share of the safe zone
  const zone = size * 0.5, barW = zone / 9, x0 = (size - zone) / 2;
  const px = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    px[y * (size * 4 + 1)] = 0; // filter: none
    for (let x = 0; x < size; x++) {
      let white = false;
      const i = Math.floor((x - x0) / (barW * 2));
      if (i >= 0 && i < bars.length && (x - x0) % (barW * 2) < barW) {
        const h = bars[i] * zone;
        white = Math.abs(y - size / 2) <= h / 2;
      }
      const o = y * (size * 4 + 1) + 1 + x * 4;
      const [r, g, b] = white ? [255, 255, 255] : accent;
      px[o] = r; px[o + 1] = g; px[o + 2] = b; px[o + 3] = 255;
    }
  }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr), chunk("IDAT", deflateSync(px)), chunk("IEND", Buffer.alloc(0)),
  ]);
}

mkdirSync(join(root, "public", "icons"), { recursive: true });
for (const s of [192, 512]) writeFileSync(join(root, "public", "icons", `icon-${s}.png`), png(s));
writeFileSync(join(root, "src", "app", "apple-icon.png"), png(180)); // iPhone home screen
writeFileSync(join(root, "src", "app", "icon.png"), png(64));         // browser tab

// Windows .ico = a small header wrapping a 256px PNG (supported since Windows Vista).
const big = png(256);
const ico = Buffer.alloc(22);
ico.writeUInt16LE(1, 2);            // type: icon
ico.writeUInt16LE(1, 4);            // one image
ico[6] = 0; ico[7] = 0;             // 0 means 256 px wide/high
ico.writeUInt16LE(1, 10);           // colour planes
ico.writeUInt16LE(32, 12);          // bits per pixel
ico.writeUInt32LE(big.length, 14);  // image size
ico.writeUInt32LE(22, 18);          // image offset
writeFileSync(join(root, "public", "icons", "icon.ico"), Buffer.concat([ico, big])); // Windows app + installer
writeFileSync(join(root, "public", "favicon.ico"), Buffer.concat([ico, big]));       // browsers ask for /favicon.ico
// Android launcher icons (legacy + adaptive foreground), if the Capacitor project exists.
const res = join(root, "android", "app", "src", "main", "res");
try {
  const dens = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
  for (const [d, k] of Object.entries(dens)) {
    const dir = join(res, `mipmap-${d}`);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "ic_launcher.png"), png(48 * k));
    writeFileSync(join(dir, "ic_launcher_round.png"), png(48 * k));
    writeFileSync(join(dir, "ic_launcher_foreground.png"), png(108 * k)); // bars sit inside the adaptive safe zone
  }
  writeFileSync(join(res, "values", "ic_launcher_background.xml"),
    `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#${hex}</color>\n</resources>\n`);
} catch { /* no android/ folder yet */ }
console.log("icons written");
