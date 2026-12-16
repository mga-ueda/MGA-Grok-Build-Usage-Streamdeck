// Generates PNG icons (no dependencies): concentric donut rings, matching the key design.
const zlib = require("zlib"), fs = require("fs"), path = require("path");
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

// Geometry in a 144-unit design space (same as the key image).
const RINGS = [
	{ r: 58, pct: 75, color: "#ff9f0a" }, // outer: Cursor models
	{ r: 40, pct: 20, color: "#1fe85f" }, // inner: other models
];
const W = 12;

// Minimal PNG decoder (8-bit RGBA, non-interlaced) for assets/logo.png.
function decodePng(buf) {
	let p = 8, w = 0, h = 0; const idat = [];
	while (p < buf.length) {
		const len = buf.readUInt32BE(p), type = buf.toString("latin1", p + 4, p + 8), data = buf.subarray(p + 8, p + 8 + len);
		if (type === "IHDR") { w = data.readUInt32BE(0); h = data.readUInt32BE(4); if (data[8] !== 8 || data[9] !== 6 || data[12] !== 0) throw new Error("logo.png must be 8-bit RGBA, non-interlaced"); }
		if (type === "IDAT") idat.push(data);
		p += 12 + len;
	}
	const raw = zlib.inflateSync(Buffer.concat(idat)), stride = w * 4, px = Buffer.alloc(stride * h);
	for (let y = 0; y < h; y++) {
		const f = raw[y * (stride + 1)];
		for (let i = 0; i < stride; i++) {
			const x = raw[y * (stride + 1) + 1 + i];
			const a = i >= 4 ? px[y * stride + i - 4] : 0, b = y ? px[(y - 1) * stride + i] : 0, c = i >= 4 && y ? px[(y - 1) * stride + i - 4] : 0;
			let v = x;
			if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
			else if (f === 4) { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
			px[y * stride + i] = v & 255;
		}
	}
	return { w, h, px };
}
const LOGO = decodePng(fs.readFileSync(path.join(__dirname, "..", "assets", "logo.png")));
/** Bilinear sample of the logo at (u,v) in 0..1; returns [r,g,b,a(0..1)] (straight alpha). */
function logoAt(u, v) {
	const { w, h, px } = LOGO, fx = Math.min(Math.max(u, 0), 1) * (w - 1), fy = Math.min(Math.max(v, 0), 1) * (h - 1);
	const x0 = Math.floor(fx), y0 = Math.floor(fy), x1 = Math.min(x0 + 1, w - 1), y1 = Math.min(y0 + 1, h - 1), tx = fx - x0, ty = fy - y0;
	let r = 0, g = 0, b = 0, a = 0;
	for (const [x, y, wt] of [[x0, y0, (1 - tx) * (1 - ty)], [x1, y0, tx * (1 - ty)], [x0, y1, (1 - tx) * ty], [x1, y1, tx * ty]]) {
		const o = (y * w + x) * 4, al = px[o + 3] / 255;
		r += px[o] * al * wt; g += px[o + 1] * al * wt; b += px[o + 2] * al * wt; a += al * wt;
	}
	return a > 0 ? [r / a, g / a, b / a, a] : [0, 0, 0, 0];
}

/** style: "tile" = dark rounded tile with colour rings, "glyph" = white rings on transparent, "logo" = dark tile with assets/logo.png. */
function sample(x, y, style) {
	// x,y in 0..144. Returns [r,g,b,a] with a in 0..1.
	let out = [0, 0, 0, 0];
	const over = (c, a) => { // composite colour c with alpha a over out
		const oa = out[3], na = a + oa * (1 - a);
		if (na === 0) return;
		out = [0, 1, 2].map((i) => (c[i] * a + out[i] * oa * (1 - a)) / na).concat(na);
	};
	if (style === "tile" || style === "logo") {
		const rr = 28, dx = Math.max(Math.abs(x - 72) - (72 - rr), 0), dy = Math.max(Math.abs(y - 72) - (72 - rr), 0);
		if (dx * dx + dy * dy <= rr * rr) over(hex("#0a1128"), 1);
		else return out;
	}
	if (style === "logo") {
		const m = 20, s = 144 - 2 * m; // logo occupies the middle of the tile
		if (x >= m && x < m + s && y >= m && y < m + s) {
			const l = logoAt((x - m) / s, (y - m) / s);
			if (l[3] > 0) over([l[0], l[1], l[2]], l[3]);
		}
		return out;
	}
	const d = Math.hypot(x - 72, y - 72);
	let ang = Math.atan2(x - 72, -(y - 72)); // 0 at 12 o'clock, clockwise
	if (ang < 0) ang += 2 * Math.PI;
	for (const { r, pct, color } of RINGS) {
		if (Math.abs(d - r) > W / 2) continue;
		const track = style === "tile" ? [hex("#233a73"), 1] : [[255, 255, 255], 0.28];
		over(track[0], track[1]);
		const end = (pct / 100) * 2 * Math.PI;
		const inArc = ang <= end;
		// round caps
		const cap = (a) => { const cx = 72 + r * Math.sin(a), cy = 72 - r * Math.cos(a); return Math.hypot(x - cx, y - cy) <= W / 2; };
		if (inArc || cap(0) || cap(end)) over(style === "tile" ? hex(color) : [255, 255, 255], 1);
	}
	return out;
}

function png(size, style) {
	const SS = 4;
	const raw = Buffer.alloc((size * 4 + 1) * size);
	for (let py = 0; py < size; py++) {
		raw[py * (size * 4 + 1)] = 0;
		for (let px = 0; px < size; px++) {
			let r = 0, g = 0, b = 0, a = 0;
			for (let sy = 0; sy < SS; sy++) for (let sx = 0; sx < SS; sx++) {
				const s = sample(((px + (sx + 0.5) / SS) / size) * 144, ((py + (sy + 0.5) / SS) / size) * 144, style);
				r += s[0] * s[3]; g += s[1] * s[3]; b += s[2] * s[3]; a += s[3];
			}
			const o = py * (size * 4 + 1) + 1 + px * 4;
			if (a > 0) { raw[o] = Math.round(r / a); raw[o + 1] = Math.round(g / a); raw[o + 2] = Math.round(b / a); }
			raw[o + 3] = Math.round((a / (SS * SS)) * 255);
		}
	}
	const ih = Buffer.alloc(13); ih.writeUInt32BE(size, 0); ih.writeUInt32BE(size, 4); ih[8] = 8; ih[9] = 6;
	return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ih), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}

const dir = path.join(__dirname, "..", "io.github.mga-ueda.grok-build-usage.sdPlugin", "imgs");
for (const [name, s, style] of [["plugin-icon", 256, "logo"], ["action-icon", 20, "glyph"], ["key", 72, "tile"]]) {
	fs.writeFileSync(path.join(dir, name + ".png"), png(s, style));
	fs.writeFileSync(path.join(dir, name + "@2x.png"), png(s * 2, style));
}
