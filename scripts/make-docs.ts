// Generates the sample key images used in the README (docs/images/*.svg).
// Values are fictional.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { renderModels, renderOnDemand } from "../src/render";
import type { Usage } from "../src/usage";

const base: Usage = { grokPct: 75, otherPct: 20, onDemandEnabled: false, onDemandUsed: 0, onDemandLimit: null, daysLeft: 15 };

const dir = join(__dirname, "..", "docs", "images");
mkdirSync(dir, { recursive: true });

const files: Record<string, string> = {
	"models.svg": renderModels(base),
	"models-high.svg": renderModels({ ...base, grokPct: 93, otherPct: 72 }),
	"on-demand-off.svg": renderOnDemand(base),
	"on-demand-on.svg": renderOnDemand({ ...base, onDemandEnabled: true, onDemandUsed: 12.5, onDemandLimit: 50, daysLeft: 9 }),
	"on-demand-unlimited.svg": renderOnDemand({ ...base, onDemandEnabled: true, onDemandUsed: 12.5, onDemandLimit: null, daysLeft: 9 }),
};
for (const [name, svg] of Object.entries(files)) writeFileSync(join(dir, name), svg);
console.log(`wrote ${Object.keys(files).length} images to ${dir}`);
