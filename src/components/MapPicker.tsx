"use client";
// Leaflet + OpenStreetMap picker (the Flutter app uses a Neshan map).
// Reverse-geocoding tries Neshan first when NEXT_PUBLIC_NESHAN_API_KEY is set,
// otherwise falls back to OSM Nominatim — see lib/api.ts reverseGeocode().
import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import { reverseGeocode } from "@/lib/api";
import { Icon } from "./icons";

const SAVEH: [number, number] = [35.0245, 50.3536];

export function MiniMap({ lat, lng, onOpen }: { lat: number | null; lng: number | null; onOpen: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let map: import("leaflet").Map | null = null;
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !ref.current) return;
      map = L.map(ref.current, { zoomControl: false, attributionControl: false, dragging: true, scrollWheelZoom: false }).setView(lat && lng ? [lat, lng] : SAVEH, 14);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19 }).addTo(map);
      const pin = L.divIcon({ className: "", html: `<div style="width:26px;height:26px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:${lat && lng ? "#7c3aed" : "#16a34a"};border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.3)"></div>`, iconSize: [26, 26], iconAnchor: [13, 26] });
      L.marker(lat && lng ? [lat, lng] : SAVEH, { icon: pin, interactive: false }).addTo(map);
      setTimeout(() => map?.invalidateSize(), 100);
    })();
    return () => { cancelled = true; map?.remove(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lat, lng]);
  return (
    <div className="relative h-[110px] cursor-pointer overflow-hidden rounded-2xl" onClick={onOpen}>
      <div ref={ref} className="h-full w-full" />
      <span className="absolute left-2 top-2 rounded-full bg-white/90 p-1.5 shadow"><Icon name="grid" className="h-4 w-4 text-gray-500" /></span>
    </div>
  );
}

export function FullMapPicker({ initial, onConfirm, onClose }: {
  initial: [number, number]; onConfirm: (lat: number, lng: number, address: string | null) => void; onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const [center, setCenter] = useState<[number, number]>(initial);
  const [address, setAddress] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !ref.current) return;
      const map = L.map(ref.current, { zoomControl: false, attributionControl: false }).setView(initial, 15);
      mapRef.current = map;
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap © Neshan" }).addTo(map);
      const pin = L.divIcon({ className: "", html: `<div style="width:34px;height:34px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#7c3aed;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.35)"></div>`, iconSize: [34, 34], iconAnchor: [17, 34] });
      const marker = L.marker(initial, { icon: pin, interactive: false }).addTo(map);
      map.on("move", () => { const c = map.getCenter(); marker.setLatLng(c); setCenter([c.lat, c.lng]); });
      map.on("moveend", async () => {
        const c = map.getCenter();
        const a = await reverseGeocode(c.lat, c.lng);
        setAddress(a);
      });
      const a = await reverseGeocode(initial[0], initial[1]);
      setAddress(a);
      setTimeout(() => map.invalidateSize(), 100);
    })();
    return () => { cancelled = true; mapRef.current?.remove(); mapRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const locateMe = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => { mapRef.current?.setView([p.coords.latitude, p.coords.longitude], 16); setLocating(false); },
      () => setLocating(false),
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-white dark:bg-[#101014]">
      <div className="flex items-center gap-2 border-b border-[#ececf1] px-4 py-3">
        <Icon name="location" className="h-6 w-6 shrink-0 text-[#7c3aed]" />
        <p className="flex-1 truncate text-sm font-bold">{address ?? "در حال دریافت آدرس..."}</p>
        <button onClick={onClose} aria-label="بستن"><Icon name="close" className="h-6 w-6" /></button>
      </div>
      <div className="relative flex-1">
        <div ref={ref} className="h-full w-full" />
        <button onClick={locateMe} aria-label="مکان من" className="absolute bottom-24 right-4 z-[500] flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-lg">
          <Icon name="location" className="h-6 w-6 text-gray-700" />
        </button>
        <p className="absolute bottom-4 left-4 z-[500] rounded-full bg-black/60 px-3 py-1 text-xs text-white" dir="ltr">
          {locating ? "در حال مکان‌یابی..." : `${center[0].toFixed(6)}, ${center[1].toFixed(6)}`}
        </p>
      </div>
      <div className="p-4">
        <button className="btn-primary" onClick={() => onConfirm(center[0], center[1], address)}>✓ تأیید مکان</button>
      </div>
    </div>
  );
}
