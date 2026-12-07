// Läser GPS-position och fotodatum ur en JPEG:s EXIF-data (utan externa bibliotek).
// readExif(file) -> Promise<{lat, lon, date} | {}>
(function () {
  function readExif(file) {
    return file.slice(0, 256 * 1024).arrayBuffer().then(parse).catch(() => ({}));
  }

  function parse(buf) {
    const v = new DataView(buf);
    if (v.byteLength < 4 || v.getUint16(0) !== 0xFFD8) return {};
    let off = 2;
    while (off + 4 < v.byteLength) {
      const marker = v.getUint16(off);
      const size = v.getUint16(off + 2);
      if (marker === 0xFFE1 && v.getUint32(off + 4) === 0x45786966) return tiff(v, off + 10);
      if ((marker & 0xFF00) !== 0xFF00) break;
      off += 2 + size;
    }
    return {};
  }

  function tiff(v, start) {
    const le = v.getUint16(start) === 0x4949;
    const u16 = o => v.getUint16(start + o, le);
    const u32 = o => v.getUint32(start + o, le);
    const ifd = o => {
      const n = u16(o), tags = {};
      for (let i = 0; i < n; i++) {
        const e = o + 2 + i * 12;
        tags[u16(e)] = { type: u16(e + 2), count: u32(e + 4), at: e + 8 };
      }
      return tags;
    };
    const rationals = t => {
      const p = u32(t.at), out = [];
      for (let i = 0; i < t.count; i++) { const d = u32(p + i * 8 + 4); out.push(d ? u32(p + i * 8) / d : 0); }
      return out;
    };
    const ascii = t => {
      const p = t.count > 4 ? u32(t.at) : t.at; let s = '';
      for (let i = 0; i < t.count - 1; i++) s += String.fromCharCode(v.getUint8(start + p + i));
      return s;
    };
    const out = {};
    const ifd0 = ifd(u32(4));
    {
      const ex = ifd0[0x8769] ? ifd(u32(ifd0[0x8769].at)) : {};
      const dt = ex[0x9003] || ifd0[0x0132];
      if (dt) {
        const m = ascii(dt).match(/(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d)/);
        if (m) out.date = `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}`;
      }
    }
    if (ifd0[0x8825]) {
      const g = ifd(u32(ifd0[0x8825].at));
      if (g[2] && g[4]) {
        const dms = a => a[0] + a[1] / 60 + a[2] / 3600;
        let lat = dms(rationals(g[2])), lon = dms(rationals(g[4]));
        if (g[1] && String.fromCharCode(v.getUint8(g[1].at)) === 'S') lat = -lat;
        if (g[3] && String.fromCharCode(v.getUint8(g[3].at)) === 'W') lon = -lon;
        if (lat || lon) { out.lat = lat; out.lon = lon; }
      }
    }
    return out;
  }

  window.readExif = readExif;
})();
