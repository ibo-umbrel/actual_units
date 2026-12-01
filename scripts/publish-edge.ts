// Upload the Chromium zip to Microsoft Edge Add-ons and submit it for certification (Update REST API v1.1).
// Usage: node scripts/publish-edge.ts [--zip <path>] [--notes-file <path>]
// Needs EDGE_CLIENT_ID, EDGE_API_KEY and EDGE_PRODUCT_ID (Partner Center → Microsoft Edge → Publish API).
// The product must already exist and have been published once by hand in Partner Center.
// Docs: https://learn.microsoft.com/en-us/microsoft-edge/extensions/update/api/using-addons-api
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const API_BASE = "https://api.addons.microsoftedge.microsoft.com/v1";
const POLL_INTERVAL_MS = 5_000;
const POLL_TIMEOUT_MS = 10 * 60_000;
const MAX_NOTES_LENGTH = 2_000;

const root = resolve(import.meta.dirname, "..");
const { version } = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8")) as { version: string };

interface OperationStatus {
  status?: string;
  message?: string | null;
  errorCode?: string | null;
  errors?: unknown[] | null;
}

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    console.error(`${name} is not set`);
    process.exit(1);
  }
  return value;
}

function argValue(flag: string): string | undefined {
  const index = process.argv.indexOf(flag);
  return index === -1 ? undefined : process.argv[index + 1];
}

const clientId = requireEnv("EDGE_CLIENT_ID");
const apiKey = requireEnv("EDGE_API_KEY");
const productId = requireEnv("EDGE_PRODUCT_ID");
const zipPath = resolve(root, argValue("--zip") ?? `release/actual-units-v${version}-chrome.zip`);
const notesFile = argValue("--notes-file");
const notes = (notesFile ? readFileSync(resolve(root, notesFile), "utf8").trim() : "") || `Release v${version}`;

const authHeaders = { Authorization: `ApiKey ${apiKey}`, "X-ClientID": clientId };
const productUrl = `${API_BASE}/products/${encodeURIComponent(productId)}`;

/** The Location header carries the operation ID, either bare or as the last segment of a URL. */
function operationIdFrom(response: Response): string {
  const location = response.headers.get("Location")?.trim();
  const id = location?.split("/").filter(Boolean).pop();
  if (!id) throw new Error(`no operation ID in Location header (HTTP ${response.status})`);
  return id;
}

async function startOperation(url: string, init: RequestInit, label: string): Promise<string> {
  const response = await fetch(url, { method: "POST", ...init });
  if (response.status !== 202) {
    throw new Error(`${label} failed: HTTP ${response.status} ${await response.text()}`);
  }
  return operationIdFrom(response);
}

async function waitForOperation(url: string, label: string): Promise<void> {
  const deadline = Date.now() + POLL_TIMEOUT_MS;
  while (Date.now() < deadline) {
    const response = await fetch(url, { headers: authHeaders });
    if (!response.ok) throw new Error(`${label} status check failed: HTTP ${response.status} ${await response.text()}`);
    const result = (await response.json()) as OperationStatus;
    if (result.status === "Succeeded") {
      console.log(`${label} succeeded${result.message ? `: ${result.message}` : ""}`);
      return;
    }
    if (result.status !== "InProgress") {
      throw new Error(`${label} ${result.status ?? "returned no status"}: ${JSON.stringify(result)}`);
    }
    await new Promise((done) => setTimeout(done, POLL_INTERVAL_MS));
  }
  throw new Error(`${label} still in progress after ${POLL_TIMEOUT_MS / 60_000} minutes`);
}

try {
  console.log(`uploading ${zipPath} to Edge Add-ons product ${productId}`);
  const uploadId = await startOperation(
    `${productUrl}/submissions/draft/package`,
    { headers: { ...authHeaders, "Content-Type": "application/zip" }, body: readFileSync(zipPath) },
    "upload",
  );
  await waitForOperation(`${productUrl}/submissions/draft/package/operations/${uploadId}`, "upload");

  const publishId = await startOperation(
    `${productUrl}/submissions`,
    {
      headers: { ...authHeaders, "Content-Type": "application/json" },
      body: JSON.stringify({ notes: notes.slice(0, MAX_NOTES_LENGTH) }),
    },
    "publish",
  );
  await waitForOperation(`${productUrl}/submissions/operations/${publishId}`, "publish");
  console.log(`v${version} submitted for Edge Add-ons certification`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
