import { DONATE_URL } from "../shared/messages.ts";

chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === chrome.runtime.OnInstalledReason.INSTALL) {
    void chrome.tabs.create({ url: DONATE_URL });
  }
});
