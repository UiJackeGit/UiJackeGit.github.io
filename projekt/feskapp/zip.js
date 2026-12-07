// Enkel zip utan externa bibliotek. Filerna lagras okomprimerade (bilder och video är redan komprimerade),
// och läses i bitar så att stora videor inte behöver ligga i minnet på en gång.
// FeskZip.make([{ name, blob }]) -> Promise<Blob>
// FeskZip.open(file) -> Promise<{ names, get(name, type) -> Promise<Blob|null> }>
(function () {
  const T = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; T[n] = c >>> 0; }
  const CHUNK = 4 << 20;
  async function crc32(blob) {
    let c = 0xFFFFFFFF;
    for (let o = 0; o < blob.size; o += CHUNK) {
      const b = new Uint8Array(await blob.slice(o, o + CHUNK).arrayBuffer());
      for (let i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8);
    }
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  function dos(d) {
    return { time: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1),
      date: ((Math.max(d.getFullYear(), 1980) - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate() };
  }

  async function make(files, onProgress) {
    const enc = new TextEncoder(), parts = [], central = [];
    const { time, date } = dos(new Date());
    let off = 0, i = 0;
    for (const f of files) {
      const name = enc.encode(f.name), blob = f.blob, crc = await crc32(blob), size = blob.size;
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); // UTF-8-namn
      h.setUint16(8, 0, true); h.setUint16(10, time, true); h.setUint16(12, date, true);
      h.setUint32(14, crc, true); h.setUint32(18, size, true); h.setUint32(22, size, true);
      h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
      parts.push(h, name, blob);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true);
      c.setUint16(10, 0, true); c.setUint16(12, time, true); c.setUint16(14, date, true);
      c.setUint32(16, crc, true); c.setUint32(20, size, true); c.setUint32(24, size, true);
      c.setUint16(28, name.length, true); c.setUint32(42, off, true);
      central.push(c, name);
      off += 30 + name.length + size;
      if (off > 0xFFFFFFF0) throw new Error('backupen blev större än 4 GB');
      onProgress && onProgress(++i, files.length);
    }
    const cdSize = central.reduce((s, p) => s + p.byteLength, 0);
    const e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true);
    e.setUint32(12, cdSize, true); e.setUint32(16, off, true);
    return new Blob([...parts, ...central, e], { type: 'application/zip' });
  }

  async function open(file) {
    const tailLen = Math.min(file.size, 65557);
    const tail = new DataView(await file.slice(file.size - tailLen).arrayBuffer());
    let e = -1;
    for (let i = tail.byteLength - 22; i >= 0; i--) if (tail.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) throw new Error('filen är ingen zip-fil');
    const n = tail.getUint16(e + 10, true), cdSize = tail.getUint32(e + 12, true), cdOff = tail.getUint32(e + 16, true);
    const cd = new DataView(await file.slice(cdOff, cdOff + cdSize).arrayBuffer());
    const dec = new TextDecoder(), entries = new Map();
    for (let i = 0, p = 0; i < n; i++) {
      if (cd.getUint32(p, true) !== 0x02014b50) throw new Error('zip-filen är skadad');
      const nl = cd.getUint16(p + 28, true), xl = cd.getUint16(p + 30, true), cl = cd.getUint16(p + 32, true);
      entries.set(dec.decode(new Uint8Array(cd.buffer, p + 46, nl)),
        { method: cd.getUint16(p + 10, true), csize: cd.getUint32(p + 20, true), lho: cd.getUint32(p + 42, true) });
      p += 46 + nl + xl + cl;
    }
    return {
      names: [...entries.keys()],
      async get(name, type = '') {
        const en = entries.get(name); if (!en) return null;
        const h = new DataView(await file.slice(en.lho, en.lho + 30).arrayBuffer());
        const start = en.lho + 30 + h.getUint16(26, true) + h.getUint16(28, true);
        const raw = file.slice(start, start + en.csize);
        if (en.method === 0) return new Blob([raw], { type });
        if (en.method === 8 && 'DecompressionStream' in window) {
          const b = await new Response(raw.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob();
          return new Blob([b], { type });
        }
        throw new Error('zip-filen använder en komprimering som inte stöds');
      },
    };
  }

  window.FeskZip = { make, open };
})();
