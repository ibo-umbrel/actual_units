import { ext } from "../shared/browser-api.ts";
import { DONATE_URL, MSG_RELOAD_TAB } from "../shared/messages.ts";

ext.runtime.onInstalled.addListener((details) => {
  if (details.reason === "install") {
    void ext.tabs.create({ url: DONATE_URL });
  }
});

ext.runtime.onMessage.addListener((message: { type?: string }, sender) => {
  if (message?.type === MSG_RELOAD_TAB && sender.tab?.id !== undefined) void ext.tabs.reload(sender.tab.id);
  return false;
});
