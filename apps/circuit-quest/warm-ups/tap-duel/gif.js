// Indexed, opaque GIF89a. One retained frame, one shared palette, delays in centiseconds.
window.cqGif = function cqGif(width, height, palette) {
  'use strict';
  const valid = n => Number.isInteger(n) && n >= 1 && n <= 65535;
  if (!valid(width) || !valid(height) || !palette.length || palette.length > 128 ||
      !palette.every(c => /^#[a-f\d]{6}$/i.test(c))) throw RangeError('Invalid GIF dimensions or palette');
  const count = palette.length, bits = Math.max(2, Math.ceil(Math.log2(count)));
  const clear = 1 << bits, end = clear + 1, dict = new Int32Array(8192);
  let bytes = new Uint8Array(16384), used = 0, previous = null, done = false;
  function byte(v) {
    if (used === bytes.length) {
      const more = new Uint8Array(used * 2);
      more.set(bytes);
      bytes = more;
    }
    bytes[used++] = v;
  }
  function word(n) { byte(n); byte(n >> 8); }
  function ascii(s) { for (let i = 0; i < s.length; i++) byte(s.charCodeAt(i)); }

  ascii('GIF89a');
  word(width); word(height); byte(0xf0 | (bits - 1)); word(0);
  for (let i = 0; i < clear; i++) {
    const rgb = i < count ? parseInt(palette[i].slice(1), 16) : 0;
    byte(rgb >> 16); byte(rgb >> 8); byte(rgb);
  }
  byte(0x21); byte(0xff); byte(11); ascii('NETSCAPE2.0');
  byte(3); byte(1); word(0); byte(0);

  function encode(pixels, left, top, right, bottom) {
    byte(bits);
    let next = end + 1, size = bits + 1, pending = 0, length = 0, block = -1;
    function send(code) {
      pending |= code << length;
      length += size;
      while (length >= 8) {
        if (block < 0 || bytes[block] === 255) {
          block = used;
          byte(0);
        }
        bytes[block]++;
        byte(pending);
        pending >>>= 8;
        length -= 8;
      }
      // The decoder learns each new entry one emitted code after the encoder.
      if (next === (1 << size) && size < 12) size++;
    }
    dict.fill(0);
    send(clear);
    let prefix = -1;
    for (let y = top; y <= bottom; y++) {
      const last = y * width + right;
      for (let i = y * width + left; i <= last; i++) {
        const c = pixels[i];
        if (prefix < 0) { prefix = c; continue; }
        // Store a 19-bit (prefix, color) key and its 12-bit code in one cell.
        const key = (prefix << 7) | c;
        let slot = Math.imul(key, 0x9e3779b1) >>> 19;
        while (dict[slot] && (dict[slot] >>> 12) !== key) slot = (slot + 1) & 8191;
        if (dict[slot]) { prefix = dict[slot] & 4095; continue; }
        send(prefix);
        if (next < 4096) {
          dict[slot] = (key << 12) | next++;
        } else {
          send(clear);
          dict.fill(0);
          next = end + 1;
          size = bits + 1;
        }
        prefix = c;
      }
    }
    send(prefix);
    send(end);
    if (length) { size = 8 - length; send(0); }
    byte(0);
  }

  return {
    push(pixels, delay) {
      if (done || pixels.length !== width * height || !Number.isInteger(delay) ||
          delay < 0 || delay > 65535) throw RangeError('Invalid GIF frame');
      let left = width, top = height, right = -1, bottom = -1;
      for (let y = 0, i = 0; y < height; y++) {
        let first = width, last = -1;
        for (let x = 0; x < width; x++, i++) {
          if (pixels[i] >= count) throw RangeError('Missing GIF color');
          if (previous && pixels[i] === previous[i]) continue;
          if (x < first) first = x;
          last = x;
        }
        if (last < 0) continue;
        left = Math.min(first, left); right = Math.max(last, right);
        if (y < top) top = y;
        bottom = y;
      }
      // An unchanged frame still has its own display time.
      if (right < 0) left = top = right = bottom = 0;
      byte(0x21); byte(0xf9); byte(4); byte(4); word(delay); word(0);
      byte(0x2c); word(left); word(top); word(right - left + 1); word(bottom - top + 1); byte(0);
      encode(pixels, left, top, right, bottom);
      if (!previous) previous = new Uint8Array(pixels.length);
      previous.set(pixels);
    },
    finish() {
      if (!previous || done) throw Error('No unfinished GIF');
      done = true;
      previous = null;
      byte(0x3b);
      return bytes.slice(0, used);
    }
  };
};
