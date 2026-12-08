import type { QualityChoice } from "../shared/quality.ts";

export interface QualityMenuView {
  /** Heights the video offers. */
  heights: readonly number[];
  choice: QualityChoice;
  /** Label of the automatic entry. */
  autoLabel: string;
}

export interface QualityMenu {
  /** Show the button over `video` with these entries, or remove it (null). */
  render(video: HTMLVideoElement | null, view?: QualityMenuView): void;
}

const HIDE_DELAY_MS = 2500;
const EDGE_OFFSET_PX = 10;
/** Keep page handlers (play/pause on click, keyboard shortcuts) from seeing the menu's events. */
const CONTAINED_EVENTS = ["click", "dblclick", "pointerdown", "pointerup", "mousedown", "mouseup", "keydown"] as const;

const STYLE = `
:host { position: absolute; z-index: 2147483647; transform: translateX(-100%); opacity: 0;
  pointer-events: none; transition: opacity 0.2s; font: 600 12px/1.3 "Segoe UI", system-ui, sans-serif; white-space: nowrap; }
:host(.visible) { opacity: 1; pointer-events: auto; }
button { appearance: none; border: 0; margin: 0; font: inherit; color: #fff; cursor: pointer; }
.toggle { display: block; margin-left: auto; padding: 6px 10px; border-radius: 999px; background: rgba(17, 24, 39, 0.82); }
.toggle:hover, .toggle:focus-visible { background: rgba(17, 24, 39, 0.95); outline: 2px solid #3b82f6; outline-offset: 1px; }
.list { margin-top: 6px; padding: 4px; min-width: 132px; border-radius: 10px; background: rgba(17, 24, 39, 0.95);
  max-height: 260px; overflow-y: auto; }
.list[hidden] { display: none; }
.item { display: flex; gap: 8px; width: 100%; padding: 6px 10px; border-radius: 6px; background: transparent; text-align: left; }
.item:hover, .item:focus-visible { background: rgba(255, 255, 255, 0.12); outline: none; }
.item::before { content: ""; width: 12px; }
.item[aria-checked="true"]::before { content: "\\2713"; color: #3b82f6; }
`;

const heightLabel = (height: number) => `${height}p`;

/**
 * A quality button drawn over a video, for players that have no quality menu of their own.
 * It lives in a closed shadow root, so page styles and scripts do not reach into it.
 */
export function createQualityMenu(onSelect: (choice: QualityChoice) => void): QualityMenu {
  const host = document.createElement("div");
  const root = host.attachShadow({ mode: "closed" });
  root.innerHTML = `<style>${STYLE}</style>
    <button class="toggle" type="button" aria-haspopup="menu" aria-expanded="false"></button>
    <div class="list" role="menu" aria-label="Video quality" hidden></div>`;
  const toggle = root.querySelector(".toggle") as HTMLButtonElement;
  const list = root.querySelector(".list") as HTMLElement;

  let video: HTMLVideoElement | null = null;
  let container: HTMLElement | null = null;
  let view: QualityMenuView | null = null;
  let drawnList = "";
  let hideTimer: number | undefined;
  const resizeObserver = new ResizeObserver(() => position());

  const isOpen = () => !list.hidden;

  /** Put the host at the video's top-right corner, in its containing block's coordinates. */
  function position(): void {
    if (!video || !host.isConnected) return;
    const box = video.getBoundingClientRect();
    const parent = host.offsetParent;
    let top = box.top + window.scrollY;
    let left = box.right + window.scrollX;
    if (parent instanceof HTMLElement && parent !== document.body) {
      const base = parent.getBoundingClientRect();
      top = box.top - base.top - parent.clientTop + parent.scrollTop;
      left = box.right - base.left - parent.clientLeft + parent.scrollLeft;
    }
    host.style.top = `${Math.round(top + EDGE_OFFSET_PX)}px`;
    host.style.left = `${Math.round(left - EDGE_OFFSET_PX)}px`;
  }

  function show(): void {
    window.clearTimeout(hideTimer);
    if (!host.classList.contains("visible")) {
      position();
      host.classList.add("visible");
    }
    hideTimer = window.setTimeout(hide, HIDE_DELAY_MS);
  }

  function hide(): void {
    window.clearTimeout(hideTimer);
    if (isOpen() || root.activeElement) return; // stay while the user is using it
    host.classList.remove("visible");
  }

  function setOpen(open: boolean): void {
    list.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    if (open) {
      drawList();
      position();
      (list.querySelector('[aria-checked="true"]') as HTMLElement | null)?.focus();
    }
    show();
  }

  function drawToggle(): void {
    if (!view) return;
    const playing = video?.videoHeight ? ` · ${heightLabel(video.videoHeight)}` : "";
    const label = view.choice === "auto" ? `${view.autoLabel}${playing}` : heightLabel(view.choice);
    toggle.textContent = label;
    toggle.setAttribute("aria-label", `Video quality: ${label}`);
  }

  function drawList(): void {
    if (!view) return;
    const entries: { choice: QualityChoice; label: string }[] = [
      { choice: "auto", label: view.autoLabel },
      ...[...view.heights].sort((a, b) => b - a).map((height) => ({ choice: height, label: heightLabel(height) })),
    ];
    const key = JSON.stringify([entries, view.choice]);
    if (key === drawnList) return;
    drawnList = key;
    list.replaceChildren(
      ...entries.map((entry) => {
        const item = document.createElement("button");
        item.type = "button";
        item.className = "item";
        item.setAttribute("role", "menuitemradio");
        item.setAttribute("aria-checked", String(entry.choice === view?.choice));
        item.textContent = entry.label;
        item.addEventListener("click", () => {
          setOpen(false);
          toggle.focus();
          onSelect(entry.choice);
        });
        return item;
      })
    );
  }

  function moveFocus(step: number): void {
    const items = Array.from(list.querySelectorAll<HTMLElement>(".item"));
    const index = items.indexOf(root.activeElement as HTMLElement);
    items[(index + step + items.length) % items.length]?.focus();
  }

  toggle.addEventListener("click", () => setOpen(!isOpen()));
  root.addEventListener("keydown", (event) => {
    const key = (event as KeyboardEvent).key;
    if (key === "Escape" && isOpen()) {
      setOpen(false);
      toggle.focus();
    } else if (isOpen() && (key === "ArrowDown" || key === "ArrowUp")) {
      event.preventDefault();
      moveFocus(key === "ArrowDown" ? 1 : -1);
    }
  });
  for (const type of CONTAINED_EVENTS) host.addEventListener(type, (event) => event.stopPropagation());
  host.addEventListener("focusin", show);
  host.addEventListener("focusout", () => window.setTimeout(hide));
  document.addEventListener("pointerdown", (event) => {
    if (isOpen() && !event.composedPath().includes(host)) setOpen(false);
  }, true);

  const onVideoResize = () => drawToggle(); // the playing height changed

  function detach(): void {
    if (isOpen()) setOpen(false);
    container?.removeEventListener("pointermove", show);
    container?.removeEventListener("pointerleave", hide);
    video?.removeEventListener("resize", onVideoResize);
    resizeObserver.disconnect();
    host.classList.remove("visible");
    host.remove();
    video = null;
    container = null;
  }

  function attach(next: HTMLVideoElement): void {
    if (next === video && host.isConnected && host.parentElement === next.parentElement) return;
    detach();
    const parent = next.parentElement;
    if (!parent) return;
    video = next;
    container = parent;
    parent.insertBefore(host, next.nextSibling);
    parent.addEventListener("pointermove", show);
    parent.addEventListener("pointerleave", hide);
    next.addEventListener("resize", onVideoResize);
    resizeObserver.observe(next);
  }

  return {
    render(next, nextView) {
      if (!next || !nextView) {
        detach();
        return;
      }
      attach(next);
      view = nextView;
      drawToggle();
      if (isOpen()) drawList();
    },
  };
}
