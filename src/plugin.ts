import streamDeck, { action, KeyAction, SingletonAction, WillAppearEvent, WillDisappearEvent, KeyDownEvent } from "@elgato/streamdeck";
import { fetchUsage, Usage } from "./usage";
import { renderMessage, renderModels, renderOnDemand, toDataUrl } from "./render";

type Global = { cookie?: string };
const REFRESH_MS = 5 * 60 * 1000;

const keys = new Map<string, { key: KeyAction<any>; render: (u: Usage) => string }>();
let timer: NodeJS.Timeout | undefined;
let inflight: Promise<void> | undefined;

/** Fetch once, then repaint every visible key. */
function refresh(): Promise<void> {
	inflight ??= doRefresh().finally(() => (inflight = undefined));
	return inflight;
}

async function doRefresh(): Promise<void> {
	const { cookie } = await streamDeck.settings.getGlobalSettings<Global>();
	let usage: Usage | undefined;
	let err: string | undefined;
	if (!cookie) {
		err = "NOCOOKIE";
	} else {
		try {
			usage = await fetchUsage(cookie);
		} catch (e) {
			err = e instanceof Error ? e.message : String(e);
			streamDeck.logger.error(`fetch failed: ${err}`);
		}
	}
	await Promise.all(
		[...keys.values()].map(({ key, render }) => {
			const svg = usage
				? render(usage)
				: err === "NOCOOKIE"
					? renderMessage("No cookie", "Set it in settings")
					: err === "AUTH"
						? renderMessage("Re-login", "Cookie expired")
						: renderMessage("Error", (err ?? "").slice(0, 18));
			return key.setImage(toDataUrl(svg));
		}),
	);
}

abstract class UsageKey extends SingletonAction {
	protected abstract render(u: Usage): string;

	override onWillAppear(ev: WillAppearEvent): void {
		if (ev.action.isKey()) keys.set(ev.action.id, { key: ev.action, render: (u) => this.render(u) });
		timer ??= setInterval(() => void refresh(), REFRESH_MS);
		void refresh();
	}

	override onWillDisappear(ev: WillDisappearEvent): void {
		keys.delete(ev.action.id);
		if (keys.size === 0 && timer) {
			clearInterval(timer);
			timer = undefined;
		}
	}

	override onKeyDown(_ev: KeyDownEvent): void {
		void refresh();
	}
}

@action({ UUID: "io.github.mga-ueda.grok-build-usage.usage" })
class ModelsKey extends UsageKey {
	protected render = renderModels;
}

@action({ UUID: "io.github.mga-ueda.grok-build-usage.ondemand" })
class OnDemandKey extends UsageKey {
	protected render = renderOnDemand;
}

streamDeck.actions.registerAction(new ModelsKey());
streamDeck.actions.registerAction(new OnDemandKey());
streamDeck.settings.onDidReceiveGlobalSettings(() => void refresh());
streamDeck.connect();
