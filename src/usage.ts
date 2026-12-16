export type Usage = {
	grokPct: number; // "Grok Models" (auto) percent used
	otherPct: number; // "Other Models" (api) percent used
	onDemandEnabled: boolean;
	onDemandUsed: number; // USD
	onDemandLimit: number | null; // USD
	daysLeft: number;
};

const URL_SUMMARY = "https://cursor.com/api/usage-summary";

/** Accepts a bare token value or a full "name=value" cookie string. */
function toCookie(raw: string): string {
	const v = raw.trim().replace(/^cookie:\s*/i, "");
	return v.includes("=") ? v : `WorkosCursorSessionToken=${v}`;
}

export async function fetchUsage(cookie: string): Promise<Usage> {
	const res = await fetch(URL_SUMMARY, { headers: { Cookie: toCookie(cookie), Accept: "application/json" } });
	if (res.status === 401 || res.status === 403) throw new Error("AUTH");
	if (!res.ok) throw new Error(`HTTP ${res.status}`);
	const j: any = await res.json();
	const plan = j?.individualUsage?.plan ?? {};
	const od = j?.individualUsage?.onDemand ?? {};
	const end = Date.parse(j?.billingCycleEnd ?? "");
	return {
		grokPct: Number(plan.autoPercentUsed ?? 0),
		otherPct: Number(plan.apiPercentUsed ?? 0),
		onDemandEnabled: !!od.enabled,
		onDemandUsed: Number(od.used ?? 0) / 100, // cents -> USD
		onDemandLimit: od.limit == null ? null : Number(od.limit) / 100,
		daysLeft: Number.isFinite(end) ? Math.max(0, Math.ceil((end - Date.now()) / 86_400_000)) : -1,
	};
}
