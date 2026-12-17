import streamDeck, {
	action,
	DidReceiveSettingsEvent,
	KeyAction,
	KeyDownEvent,
	KeyUpEvent,
	SingletonAction,
	WillAppearEvent,
	WillDisappearEvent,
} from "@elgato/streamdeck";
import { fetchUsage, Usage } from "./usage";
import { renderMessage, renderModels, renderOnDemand, toDataUrl } from "./render";

type Global = { cookie?: string };
type Mode = "models" | "ondemand";
type Settings = { defaultMode?: Mode };
const REFRESH_MS = 5 * 60 * 1000;
const LONG_PRESS_MS = 600;

const keys = new Map<string, { key: KeyAction<Settings>; mode: Mode }>();
const holds = new Map<string, { long: boolean; timer: NodeJS.Timeout }>();
let timer: NodeJS.Timeout | undefined;
let inflight: Promise<void> | undefined;
let last: { usage?: Usage; err?: string } = {};

const modeOf = (s: Settings): Mode => (s.defaultMode === "ondemand" ? "ondemand" : "models");

function svgFor(mode: Mode): string {
	const { usage, err } = last;
	if (usage) return mode === "models" ? renderModels(usage) : renderOnDemand(usage);
	if (err === "NOCOOKIE") return renderMessage("No cookie", "Set it in settings");
	if (err === "AUTH") return renderMessage("Re-login", "Cookie expired");
	return renderMessage(err ? "Error" : "Loading", (err ?? "").slice(0, 18));
}

function paint(id: string): Promise<void> {
	const k = keys.get(id);
	return k ? k.key.setImage(toDataUrl(svgFor(k.mode))) : Promise.resolve();
}

const paintAll = () => Promise.all([...keys.keys()].map(paint));

/** Fetch once, then repaint every visible key. */
function refresh(): Promise<void> {
	inflight ??= doRefresh().finally(() => (inflight = undefined));
	return inflight;
}

async function doRefresh(): Promise<void> {
	const { cookie } = await streamDeck.settings.getGlobalSettings<Global>();
	if (!cookie) {
		last = { err: "NOCOOKIE" };
	} else {
		try {
			last = { usage: await fetchUsage(cookie) };
		} catch (e) {
			const err = e instanceof Error ? e.message : String(e);
			streamDeck.logger.error(`fetch failed: ${err}`);
			last = { err };
		}
	}
	await paintAll();
}

@action({ UUID: "io.github.mga-ueda.grok-build-usage.usage" })
class UsageKey extends SingletonAction<Settings> {
	override onWillAppear(ev: WillAppearEvent<Settings>): void {
		if (!ev.action.isKey()) return;
		keys.set(ev.action.id, { key: ev.action, mode: modeOf(ev.payload.settings) });
		timer ??= setInterval(() => void refresh(), REFRESH_MS);
		void paint(ev.action.id);
		void refresh();
	}

	override onWillDisappear(ev: WillDisappearEvent<Settings>): void {
		keys.delete(ev.action.id);
		if (keys.size === 0 && timer) {
			clearInterval(timer);
			timer = undefined;
		}
	}

	/** Changing the default mode in the settings applies it to the key right away. */
	override onDidReceiveSettings(ev: DidReceiveSettingsEvent<Settings>): void {
		const k = keys.get(ev.action.id);
		if (!k) return;
		k.mode = modeOf(ev.payload.settings);
		void paint(ev.action.id);
	}

	/** Press: toggle between the two views using the data already fetched. Long press: refresh. */
	override onKeyDown(ev: KeyDownEvent<Settings>): void {
		const id = ev.action.id;
		clearTimeout(holds.get(id)?.timer);
		const hold = {
			long: false,
			timer: setTimeout(() => {
				hold.long = true;
				void refresh().then(() => ev.action.showOk());
			}, LONG_PRESS_MS),
		};
		holds.set(id, hold);
	}

	override onKeyUp(ev: KeyUpEvent<Settings>): void {
		const id = ev.action.id;
		const hold = holds.get(id);
		holds.delete(id);
		if (!hold) return;
		clearTimeout(hold.timer);
		if (hold.long) return;
		const k = keys.get(id);
		if (!k) return;
		k.mode = k.mode === "models" ? "ondemand" : "models";
		void paint(id);
		if (!last.usage) void refresh();
	}
}

streamDeck.actions.registerAction(new UsageKey());
streamDeck.settings.onDidReceiveGlobalSettings(() => void refresh());
streamDeck.connect();
