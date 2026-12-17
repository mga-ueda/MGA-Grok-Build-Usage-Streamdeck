import type { Usage } from "./usage";

const color = (p: number) => (p >= 90 ? "#ff3b30" : p >= 70 ? "#ff9f0a" : "#1fe85f");

function wrap(body: string): string {
	return `<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 144 144" font-family="Segoe UI, -apple-system, Helvetica Neue, Arial, sans-serif"><rect width="144" height="144" fill="#0a1128"/>${body}</svg>`;
}

/** One ring centred at (72, 72). */
function ring(r: number, pct: number): string {
	const p = Math.max(0, Math.min(100, pct));
	const c = 2 * Math.PI * r;
	return `
<circle cx="72" cy="72" r="${r}" fill="none" stroke="#233a73" stroke-width="12"/>
<circle cx="72" cy="72" r="${r}" fill="none" stroke="${color(p)}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${((c * p) / 100).toFixed(2)} ${c.toFixed(2)}" transform="rotate(-90 72 72)"/>`;
}

const pctText = (y: number, pct: number) =>
	`<text x="72" y="${y}" font-size="26" font-weight="800" text-anchor="middle" fill="${color(pct)}">${Math.round(pct)}</text>`;

/** Button 1: concentric donut. Outer ring = Cursor models, inner ring = other models. */
export function renderModels(u: Usage): string {
	return wrap(`${ring(58, u.grokPct)}${ring(40, u.otherPct)}${pctText(67, u.grokPct)}${pctText(92, u.otherPct)}`);
}

const usd = (n: number) => `$${n.toFixed(n < 100 ? 2 : 0)}`;

/** Button 2: on-demand spend + days until reset. */
export function renderOnDemand(u: Usage): string {
	const value = u.onDemandEnabled ? usd(u.onDemandUsed) : "OFF";
	const lime = "#a3e635";
	const sub = !u.onDemandEnabled
		? "disabled"
		: u.onDemandLimit != null
			? `of <tspan font-weight="700" fill="${lime}">$${Math.round(u.onDemandLimit)}</tspan> limit`
			: "";
	// Drawn as a path (not a glyph) so it sits at the same height whatever font the renderer falls back to.
	const infinity =
		u.onDemandEnabled && u.onDemandLimit == null
			? `<path d="M72 79C78 70 88 70 88 79C88 88 78 88 72 79C66 70 56 70 56 79C56 88 66 88 72 79Z" fill="none" stroke="${lime}" stroke-width="4.5" stroke-linejoin="round"/>`
			: "";
	const days = u.daysLeft < 0 ? "--" : String(u.daysLeft);
	return wrap(`
<text x="72" y="24" font-size="17" font-weight="700" text-anchor="middle" fill="#cbd5e1">ON-DEMAND</text>
<text x="72" y="62" font-size="38" font-weight="800" text-anchor="middle" fill="${u.onDemandEnabled ? "#ff9f0a" : "#64748b"}">${value}</text>
<text x="72" y="82" font-size="15" text-anchor="middle" fill="#94a3b8">${sub}</text>${infinity}
<line x1="8" y1="94" x2="136" y2="94" stroke="#233a73"/>
<text x="72" y="130" font-size="18" font-weight="700" text-anchor="middle" fill="#e2e8f0"><tspan font-size="34" font-weight="800" fill="#38bdf8">${days}</tspan> ${days === "1" ? "day" : "days"} left</text>`);
}

export function renderMessage(line1: string, line2 = ""): string {
	return wrap(
		`<text x="72" y="64" font-size="20" font-weight="800" text-anchor="middle" fill="#ff8080">${line1}</text><text x="72" y="92" font-size="15" text-anchor="middle" fill="#94a3b8">${line2}</text>`,
	);
}

export const toDataUrl = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;
