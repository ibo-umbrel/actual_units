import { ext } from "../shared/browser-api.ts";
import { DONATE_URL } from "../shared/messages.ts";

ext.runtime.onInstalled.addListener((details) => {
  if (details.reason === "install") {
    void ext.tabs.create({ url: DONATE_URL });
  }
});
