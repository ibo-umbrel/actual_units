/**
 * Wraps the page's fetch and XMLHttpRequest so a page-context filter can rewrite the text of
 * chosen responses (stream playlists and manifests) before the page's player reads them.
 */
export function interceptResponses(
  matches: (url: string, contentType: string | null) => boolean,
  rewrite: (text: string) => string
): void {
  const originalFetch = window.fetch;
  window.fetch = async function (this: unknown, ...args: Parameters<typeof fetch>) {
    const response = await originalFetch.apply(this, args);
    try {
      if (!matches(response.url, response.headers.get("content-type"))) return response;
      const text = await response.clone().text();
      const rewritten = rewrite(text);
      if (rewritten === text) return response;
      return new Response(rewritten, { status: response.status, statusText: response.statusText, headers: response.headers });
    } catch {
      return response;
    }
  };

  const xhrPrototype = XMLHttpRequest.prototype;
  const originalOpen = xhrPrototype.open;
  const requestUrls = new WeakMap<XMLHttpRequest, string>();
  xhrPrototype.open = function (this: XMLHttpRequest, method: string, url: string | URL, ...rest: unknown[]) {
    requestUrls.set(this, String(url));
    return (originalOpen as (...args: unknown[]) => void).call(this, method, url, ...rest);
  } as typeof xhrPrototype.open;

  const isMatchingRequest = (xhr: XMLHttpRequest) =>
    xhr.readyState === 4 && matches(requestUrls.get(xhr) ?? xhr.responseURL, xhr.getResponseHeader("content-type"));

  const textDescriptor = Object.getOwnPropertyDescriptor(xhrPrototype, "responseText");
  const responseDescriptor = Object.getOwnPropertyDescriptor(xhrPrototype, "response");

  if (textDescriptor?.get) {
    const read = textDescriptor.get;
    Object.defineProperty(xhrPrototype, "responseText", {
      ...textDescriptor,
      get(this: XMLHttpRequest) {
        const text = read.call(this) as string;
        return isMatchingRequest(this) ? rewrite(text) : text;
      },
    });
  }

  if (responseDescriptor?.get) {
    const read = responseDescriptor.get;
    Object.defineProperty(xhrPrototype, "response", {
      ...responseDescriptor,
      get(this: XMLHttpRequest) {
        const value = read.call(this) as unknown;
        if (!isMatchingRequest(this)) return value;
        if (typeof value === "string") return rewrite(value);
        if (value instanceof ArrayBuffer) {
          const text = new TextDecoder().decode(value);
          const rewritten = rewrite(text);
          return rewritten === text ? value : new TextEncoder().encode(rewritten).buffer;
        }
        return value;
      },
    });
  }
}
