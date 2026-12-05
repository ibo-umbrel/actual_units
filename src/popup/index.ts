import { ext } from "../shared/browser-api.ts";
import { DONATE_URL, MSG_APPLY_NOW, MSG_STATUS, type PageStatus } from "../shared/messages.ts";
import { loadSettings, saveSettings } from "../shared/settings.ts";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const enabled = $<HTMLInputElement>("enabled");
const tabStatus = $("tabStatus");
const applyNow = $<HTMLButtonElement>("applyNow");

function describe(status: PageStatus | undefined): string {
  if (!status) return "No video player detected on this tab.";
  switch (status.mode) {
    case "disabled":
      return "Extension is disabled.";
    case "youtube":
      return `YouTube: set to ${status.appliedTier}p (your screen fits up to ${status.displayTier}p).`;
    case "patreon":
      return `Patreon: streams capped at ${status.appliedTier}p (your screen fits up to ${status.displayTier}p).`;
    case "universal":
      return `Video detected${status.sourceHeight ? ` (${status.sourceHeight}p source)` : ""}. Sensible target: ${status.displayTier}p — this site has no quality API to control.`;
    default:
      return "No video player detected on this tab.";
  }
}

async function sendToActiveTab(type: string): Promise<{ ok?: boolean; status?: PageStatus } | null> {
  const [tab] = await ext.tabs.query({ active: true, currentWindow: true });
  if (tab?.id === undefined) return null;
  try {
    return await ext.tabs.sendMessage(tab.id, { type });
  } catch {
    return null; // restricted page or content script not loaded
  }
}

async function refreshStatus(type = MSG_STATUS): Promise<void> {
  const response = await sendToActiveTab(type);
  tabStatus.textContent = response?.ok
    ? describe(response.status)
    : "This page can't be controlled (try reloading it).";
}

async function init(): Promise<void> {
  enabled.checked = (await loadSettings()).enabled;
  void refreshStatus();

  enabled.addEventListener("change", async () => {
    await saveSettings({ enabled: enabled.checked });
    window.setTimeout(() => void refreshStatus(), 300);
  });

  applyNow.addEventListener("click", async () => {
    applyNow.disabled = true;
    try {
      await refreshStatus(MSG_APPLY_NOW);
    } finally {
      applyNow.disabled = false;
    }
  });

  $("openOptions").addEventListener("click", () => void ext.runtime.openOptionsPage());
  $("donate").addEventListener("click", () => void ext.tabs.create({ url: DONATE_URL }));
}

void init();
