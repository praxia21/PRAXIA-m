const fs = require("fs");
const zlib = require("zlib");

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const t = Buffer.from(type, "ascii");
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
}

const chevron = [
  { x: 9, y: 2 },
  { x: 27, y: 12.5 },
  { x: 9, y: 23 },
  { x: 9, y: 16 },
  { x: 17.5, y: 12.5 },
  { x: 9, y: 9 }
];

function inPoly(px, py, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i].x, yi = pts[i].y;
    const xj = pts[j].x, yj = pts[j].y;
    const hit = ((yi > py) !== (yj > py)) &&
      (px < ((xj - xi) * (py - yi)) / (yj - yi) + xi);
    if (hit) inside = !inside;
  }
  return inside;
}

function makePng(file, size) {
  const scale = (size * 0.62) / 32;
  const offsetX = (size - 28 * scale) / 2;
  const offsetY = (size - 32 * scale) / 2;
  const raw = Buffer.alloc(size * (1 + size * 4));
  let pos = 0;

  for (let y = 0; y < size; y++) {
    raw[pos++] = 0;
    const vy = (y + 0.5 - offsetY) / scale;
    for (let x = 0; x < size; x++) {
      const vx = (x + 0.5 - offsetX) / scale;
      let r = 9, g = 9, b = 20;
      if (vx >= 0 && vx <= 7 && vy >= 0 && vy <= 32) {
        r = 255; g = 255; b = 255;
      } else if (inPoly(vx, vy, chevron)) {
        r = 124; g = 58; b = 237;
      }
      raw[pos++] = r;
      raw[pos++] = g;
      raw[pos++] = b;
      raw[pos++] = 255;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const idat = zlib.deflateSync(raw, { level: 9 });
  fs.writeFileSync(
    file,
    Buffer.concat([sig, chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", Buffer.alloc(0))])
  );
}

makePng("icon-192.png", 192);
makePng("icon-512.png", 512);
console.log("Generated matching icon-192.png and icon-512.png");
