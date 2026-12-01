// Renders the Liftlog dumbbell mark to PNG with no dependencies (4x4 supersampling for smooth corners).
// Usage: node tools/make-icons.js .   (writes apple-touch-icon.png and icon-512.png into the given folder)
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const BG = [0x0a, 0x0a, 0x0c], FG = [0xc6, 0xf1, 0x35];
// Shapes on a 64-unit grid, matching icon.svg: [x, y, w, h, radius]
const SHAPES = [[8, 22, 6, 20, 2], [15, 17, 7, 30, 2], [42, 17, 7, 30, 2], [50, 22, 6, 20, 2], [22, 29, 20, 6, 2]];
function inRR(px, py, [x, y, w, h, r]) {
  if (px < x || px > x + w || py < y || py > y + h) return false;
  const cx = Math.min(Math.max(px, x + r), x + w - r), cy = Math.min(Math.max(py, y + r), y + h - r);
  return (px - cx) ** 2 + (py - cy) ** 2 <= r * r;
}
const crcT = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc = (b) => { let c = ~0; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]), c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
}
function png(size, pad) {
  const raw = Buffer.alloc((size * 3 + 1) * size), SS = 4;
  const scale = (64 - 2 * pad) / size; // icon units per pixel, keeping a margin of `pad` units
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      let hit = 0;
      for (let sy = 0; sy < SS; sy++) for (let sx = 0; sx < SS; sx++) {
        const ux = pad + (x + (sx + 0.5) / SS) * scale, uy = pad + (y + (sy + 0.5) / SS) * scale;
        if (SHAPES.some((s) => inRR(ux, uy, s))) hit++;
      }
      const a = hit / (SS * SS), o = y * (size * 3 + 1) + 1 + x * 3;
      for (let k = 0; k < 3; k++) raw[o + k] = Math.round(BG[k] * (1 - a) + FG[k] * a);
    }
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
const out = process.argv[2];
// iOS rounds the corners itself, so the square is filled edge to edge; a little extra margin keeps the mark clear.
fs.writeFileSync(path.join(out, 'apple-touch-icon.png'), png(180, 4));
fs.writeFileSync(path.join(out, 'icon-512.png'), png(512, 6));
console.log('icons written');
