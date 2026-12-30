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

function makePng(file, size) {
  const raw = Buffer.alloc(size * (1 + size * 4));
  let offset = 0;
  for (let y = 0; y < size; y++) {
    raw[offset++] = 0;
    const ny = y / size;
    for (let x = 0; x < size; x++) {
      const nx = x / size;
            let r = 11, g = 16, b = 38; // #0B1026 background
      if (nx >= 0.24 && nx <= 0.40 && ny >= 0.19 && ny <= 0.81) {
        r = 248; g = 250; b = 252; // #F8FAFC stem
      } else if (nx >= 0.45 && nx <= 0.78 && ny >= 0.23 && ny <= 0.62) {
        const relY = Math.abs(ny - 0.425) / 0.195;
        if ((nx - 0.45) / 0.33 <= 1.0 - relY) {
          r = 34; g = 211; b = 238; // #22D3EE chevron
        }
      }

      raw[offset++] = r;
      raw[offset++] = g;
      raw[offset++] = b;
      raw[offset++] = 255;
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
console.log("Created icon-192.png and icon-512.png");
