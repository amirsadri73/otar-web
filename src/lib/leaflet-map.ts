import type * as LeafletTypes from "leaflet";

export type LeafletNamespace = typeof LeafletTypes;
export type LeafletMap = LeafletTypes.Map;

const OSM_TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const OSM_ATTRIBUTION = "© OpenStreetMap";
const NESHAN_CSS_URL = "https://static.neshan.org/sdk/leaflet/v1.9.4/neshan-sdk/v1.0.8/index.css";
const NESHAN_JS_URL = "https://static.neshan.org/sdk/leaflet/v1.9.4/neshan-sdk/v1.0.8/index.js";
const NESHAN_SDK_TIMEOUT_MS = 10000;
const NESHAN_TILE_TIMEOUT_MS = 5000;

const NESHAN_WEB_KEY = process.env.NEXT_PUBLIC_NESHAN_WEB_API_KEY?.trim() ?? "";

type NeshanWindow = Window & { L?: LeafletNamespace };

let sdkPromise: Promise<LeafletNamespace> | null = null;

function loadNeshanLeaflet(): Promise<LeafletNamespace> {
  if (typeof window === "undefined") return Promise.reject(new Error("no window"));
  const win = window as NeshanWindow;
  if (win.L?.Map) return Promise.resolve(win.L);
  if (sdkPromise) return sdkPromise;

  sdkPromise = new Promise<LeafletNamespace>((resolve, reject) => {
    const fail = (message: string) => {
      window.clearTimeout(timer);
      sdkPromise = null;
      reject(new Error(message));
    };
    const done = () => {
      window.clearTimeout(timer);
      if (win.L?.Map) resolve(win.L);
      else fail("Neshan SDK missing");
    };
    const timer = window.setTimeout(() => fail("Neshan SDK timeout"), NESHAN_SDK_TIMEOUT_MS);

    if (!document.getElementById("neshan-sdk-css")) {
      const link = document.createElement("link");
      link.id = "neshan-sdk-css";
      link.rel = "stylesheet";
      link.href = NESHAN_CSS_URL;
      document.head.appendChild(link);
    }

    const existing = document.getElementById("neshan-sdk-js") as HTMLScriptElement | null;
    if (existing) {
      if (win.L?.Map) done();
      else {
        existing.addEventListener("load", done, { once: true });
        existing.addEventListener("error", () => fail("Neshan SDK load error"), { once: true });
      }
      return;
    }

    const script = document.createElement("script");
    script.id = "neshan-sdk-js";
    script.src = NESHAN_JS_URL;
    script.async = true;
    script.onload = done;
    script.onerror = () => fail("Neshan SDK load error");
    document.head.appendChild(script);
  });

  return sdkPromise;
}

function newCanvas(host: HTMLElement): HTMLDivElement {
  host.replaceChildren();
  const el = document.createElement("div");
  el.style.width = "100%";
  el.style.height = "100%";
  host.appendChild(el);
  return el;
}

export interface MapViewOptions {
  zoomControl?: boolean;
  scrollWheelZoom?: boolean;
  dragging?: boolean;
}

export interface MountedMap {
  L: LeafletNamespace;
  map: LeafletMap;
  provider: "neshan" | "osm";
}

async function mountNeshan(host: HTMLElement, center: [number, number], zoom: number, opts: MapViewOptions): Promise<MountedMap | null> {
  if (!NESHAN_WEB_KEY) return null;
  let L: LeafletNamespace;
  try {
    L = await loadNeshanLeaflet();
  } catch {
    return null;
  }

  const el = newCanvas(host);
  const options = {
    key: NESHAN_WEB_KEY,
    maptype: "dreamy",
    center,
    zoom,
    zoomControl: opts.zoomControl ?? false,
    attributionControl: false,
    dragging: opts.dragging ?? true,
    scrollWheelZoom: opts.scrollWheelZoom ?? true,
  };
  let map: LeafletMap;
  try {
    map = new L.Map(el, options as LeafletTypes.MapOptions);
  } catch {
    el.remove();
    return null;
  }

  const tilesOk = await new Promise<boolean>((resolve) => {
    let settled = false;
    let good = 0;
    let observer: MutationObserver | null = null;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      observer?.disconnect();
      resolve(ok);
    };
    const pending = () =>
      Array.from(host.querySelectorAll<HTMLImageElement>("img.leaflet-tile")).some(
        (img) => img.src && !img.complete,
      );
    const inspect = (img: HTMLImageElement) => {
      if (img.dataset.neshanTileWatch === "1") return;
      img.dataset.neshanTileWatch = "1";
      const check = () => {
        if (img.src.includes("tile-empty.png")) finish(false);
        else if (img.naturalWidth > 0) {
          good += 1;
          finish(true);
        } else if (!pending() && good === 0) finish(false);
      };
      img.addEventListener("load", check, { once: true });
      img.addEventListener("error", () => {
        if (!pending() && good === 0) finish(false);
      }, { once: true });
      if (img.complete) check();
    };
    const scan = () => {
      host.querySelectorAll<HTMLImageElement>("img.leaflet-tile").forEach(inspect);
    };
    const timer = window.setTimeout(() => finish(good > 0), NESHAN_TILE_TIMEOUT_MS);
    observer = new MutationObserver(scan);
    observer.observe(host, { childList: true, subtree: true });
    scan();
  });

  if (!tilesOk) {
    map.remove();
    el.remove();
    return null;
  }
  return { L, map, provider: "neshan" };
}

async function mountOsm(host: HTMLElement, center: [number, number], zoom: number, opts: MapViewOptions): Promise<MountedMap> {
  const mod = await import("leaflet");
  const L = mod.default;
  const el = newCanvas(host);
  const map = L.map(el, {
    zoomControl: opts.zoomControl ?? false,
    attributionControl: false,
    dragging: opts.dragging ?? true,
    scrollWheelZoom: opts.scrollWheelZoom ?? true,
  }).setView(center, zoom);
  L.tileLayer(OSM_TILE_URL, { maxZoom: 19, attribution: OSM_ATTRIBUTION }).addTo(map);
  return { L, map, provider: "osm" };
}

export async function mountMap(host: HTMLElement, center: [number, number], zoom: number, opts: MapViewOptions = {}): Promise<MountedMap> {
  const neshan = await mountNeshan(host, center, zoom, opts);
  if (neshan) return neshan;
  return mountOsm(host, center, zoom, opts);
}
