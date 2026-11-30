const globals = globalThis as { browser?: typeof chrome; chrome?: typeof chrome };

/**
 * The WebExtension API: Firefox's promise-based `browser` namespace when present, otherwise
 * Chromium's `chrome`. Read off globalThis so modules importing it still load under Node
 * (unit tests), where neither exists.
 */
export const ext = (globals.browser ?? globals.chrome) as typeof chrome;
