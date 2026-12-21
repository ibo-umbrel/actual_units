import { loadSettings, saveSettings, type ExtensionSettings } from "../shared/settings.ts";
import { QUALITY_TIERS } from "../shared/tiers.ts";

const form = document.getElementById("form") as HTMLFormElement;
const status = document.getElementById("status") as HTMLElement;

const checkboxes = ["autoChoose", "youtubeEnabled", "patreonEnabled", "crunchyrollEnabled", "universalEnabled", "debug"] as const;
const selects = ["minResolution", "maxResolution"] as const;

const field = <T extends HTMLElement>(name: string) => form.elements.namedItem(name) as T;

function render(settings: ExtensionSettings): void {
  for (const name of checkboxes) field<HTMLInputElement>(name).checked = settings[name];
  for (const name of selects) field<HTMLSelectElement>(name).value = String(settings[name]);
}

async function init(): Promise<void> {
  for (const name of selects) {
    field<HTMLSelectElement>(name).append(
      ...QUALITY_TIERS.map((tier) => new Option(tier === 2160 ? "2160p (4K)" : tier === 4320 ? "4320p (8K)" : `${tier}p`, String(tier)))
    );
  }
  render(await loadSettings());

  form.addEventListener("change", async () => {
    const patch: Partial<ExtensionSettings> = {};
    for (const name of checkboxes) patch[name] = field<HTMLInputElement>(name).checked;
    for (const name of selects) patch[name] = Number(field<HTMLSelectElement>(name).value) as ExtensionSettings[typeof name];
    render(await saveSettings(patch)); // re-render: min/max may have been swapped
    status.textContent = "Saved.";
  });
}

void init();
