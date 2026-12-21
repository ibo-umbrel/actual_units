import { ext } from "../shared/browser-api.ts";
import { DONATE_URL, MSG_APPLY_NOW, MSG_STATUS, type PageStatus } from "../shared/messages.ts";
import { loadSettings, saveSettings } from "../shared/settings.ts";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const autoChoose = $<HTMLInputElement>("autoChoose");
const tabStatus = $("tabStatus");
const applyNow = $<HTMLButtonElement>("applyNow");

const AUTO_OFF = "Auto Choose is off, so the player picks the quality";

function describe(status: PageStatus | undefined): string {
  if (!status) return "No video player detected on this tab.";
  const fits = `your screen fits up to ${status.displayTier}p`;
  switch (status.mode) {
    case "youtube":
    case "embedded": {
      const name = status.mode === "youtube" ? "YouTube" : "Embedded YouTube";
      if (status.selection === "off") return `${name}: ${AUTO_OFF} (${fits}).`;
      return `${name}: set to ${status.appliedTier}p (${fits}).`;
    }
    case "patreon":
      if (status.selection === "manual") return `Patreon: set to ${status.appliedTier}p in the player's quality menu (${fits}).`;
      if (status.selection === "off") return `Patreon: ${AUTO_OFF}. Use the quality button on the video to pick one.`;
      return `Patreon: streams capped at ${status.appliedTier}p (${fits}).`;
    case "crunchyroll":
      if (status.selection === "manual") return `Crunchyroll: set to ${status.appliedTier}p with the quality button (${fits}).`;
      if (status.selection === "off") return `Crunchyroll: ${AUTO_OFF}. Use the quality button on the video to pick one.`;
      return `Crunchyroll: streams capped at ${status.appliedTier}p (${fits}).`;
    case "html":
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
  autoChoose.checked = (await loadSettings()).autoChoose;
  void refreshStatus();

  autoChoose.addEventListener("change", async () => {
    await saveSettings({ autoChoose: autoChoose.checked });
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
