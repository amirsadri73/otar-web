"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/icons";

const div = (a: number, b: number) => ~~(a / b);
const mod = (a: number, b: number) => a - ~~(a / b) * b;

const BREAKS = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];

function jalCal(jy: number) {
  let leapJ = -14;
  let jp = BREAKS[0];
  let jm = jp;
  let jump = 0;
  for (let i = 1; i < BREAKS.length; i += 1) {
    jm = BREAKS[i];
    jump = jm - jp;
    if (jy < jm) break;
    leapJ = leapJ + div(jump, 33) * 8 + div(mod(jump, 33), 4);
    jp = jm;
  }
  let n = jy - jp;
  leapJ = leapJ + div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
  if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;
  const gy = jy + 621;
  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;
  if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
  let leap = mod(mod(n + 1, 33) - 1, 4);
  if (leap === -1) leap = 4;
  return { leap, gy, march };
}

function g2d(gy: number, gm: number, gd: number) {
  let d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4)
    + div(153 * mod(gm + 9, 12) + 2, 5)
    + gd - 34840408;
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}

function d2g(jdn: number) {
  let j = 4 * jdn + 139361631;
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(j, 1461), 4) * 5 + 308;
  const gd = div(mod(i, 153), 5) + 1;
  const gm = mod(div(i, 153), 12) + 1;
  const gy = div(j, 1461) - 100100 + div(8 - gm, 6);
  return { gy, gm, gd };
}

function j2d(jy: number, jm: number, jd: number) {
  const r = jalCal(jy);
  return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
}

function d2j(jdn: number) {
  const gy = d2g(jdn).gy;
  let jy = gy - 621;
  const r = jalCal(jy);
  let k = jdn - g2d(gy, 3, r.march);
  if (k >= 0) {
    if (k <= 185) return { jy, jm: 1 + div(k, 31), jd: mod(k, 31) + 1 };
    k -= 186;
  } else {
    jy -= 1;
    k += 179;
    if (r.leap === 1) k += 1;
  }
  return { jy, jm: 7 + div(k, 30), jd: mod(k, 30) + 1 };
}

function monthLength(jy: number, jm: number) {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  return jalCal(jy).leap === 0 ? 30 : 29;
}

const MONTHS = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];
const WEEKDAYS = ["ش", "ی", "د", "س", "چ", "پ", "ج"];
const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const fa = (s: string | number) => String(s).replace(/\d/g, (d) => FA_DIGITS[+d]);

function isoToJalali(iso: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return null;
  const g = { gy: +m[1], gm: +m[2], gd: +m[3] };
  if (!g.gy || g.gm < 1 || g.gm > 12 || g.gd < 1 || g.gd > 31) return null;
  return d2j(g2d(g.gy, g.gm, g.gd));
}

function jalaliToIso(jy: number, jm: number, jd: number) {
  const g = d2g(j2d(jy, jm, jd));
  const p = (n: number) => String(n).padStart(2, "0");
  return `${g.gy}-${p(g.gm)}-${p(g.gd)}`;
}

function todayJalali() {
  const n = new Date();
  return d2j(g2d(n.getFullYear(), n.getMonth() + 1, n.getDate()));
}

export default function JalaliDatePicker({ value, onChange, inputClassName, placeholder = "تاریخ تولد", className }: {
  value: string;
  onChange: (iso: string) => void;
  inputClassName?: string;
  placeholder?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = isoToJalali(value);
  const today = useMemo(() => todayJalali(), []);
  const [view, setView] = useState(() => selected ?? today);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function toggle() {
    if (!open) setView(selected ?? today);
    setOpen((o) => !o);
  }

  const firstWeekday = useMemo(() => {
    const g = d2g(j2d(view.jy, view.jm, 1));
    return (new Date(Date.UTC(g.gy, g.gm - 1, g.gd)).getUTCDay() + 1) % 7;
  }, [view]);
  const daysInMonth = monthLength(view.jy, view.jm);
  const years: number[] = [];
  for (let y = today.jy; y >= today.jy - 100; y -= 1) years.push(y);

  function move(delta: number) {
    setView((v) => {
      let jm = v.jm + delta;
      let jy = v.jy;
      if (jm < 1) { jm = 12; jy -= 1; }
      if (jm > 12) { jm = 1; jy += 1; }
      if (jy < 1300 || jy > today.jy + 1) return v;
      return { jy, jm, jd: v.jd };
    });
  }

  function pick(jd: number) {
    onChange(jalaliToIso(view.jy, view.jm, jd));
    setOpen(false);
  }

  function clear() {
    onChange("");
    setOpen(false);
  }

  const btnCls = `flex items-center justify-between gap-2 text-right outline-none transition-colors ${inputClassName ?? ""}`;

  return (
    <div ref={boxRef} className={`relative ${className ?? ""}`}>
      <button type="button" onClick={toggle} aria-haspopup="dialog" aria-expanded={open} className={btnCls}>
        <span className={`truncate ${selected ? "" : "text-gray-400"}`}>
          {selected ? fa(`${selected.jy}/${String(selected.jm).padStart(2, "0")}/${String(selected.jd).padStart(2, "0")}`) : placeholder}
        </span>
        <Icon name="calendar" className="pointer-events-none h-5 w-5 shrink-0 text-gray-400" />
      </button>

      {open && (
        <div role="dialog" aria-label="انتخاب تاریخ" className="absolute right-0 top-full z-50 mt-2 w-[292px] rounded-2xl border border-gray-200 bg-white p-3 shadow-xl dark:border-[#3a3a42] dark:bg-[#1c1c22]">
          <div className="mb-3 flex items-center justify-between gap-1">
            <button type="button" aria-label="ماه قبل" onClick={() => move(-1)} className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-white/10">
              <Icon name="chevron-right" className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-1 text-sm font-bold">
              <select aria-label="ماه" value={view.jm} onChange={(e) => setView((v) => ({ ...v, jm: +e.target.value }))}
                className="cursor-pointer rounded-lg bg-transparent px-1 py-1 outline-none hover:bg-gray-100 dark:hover:bg-white/10">
                {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
              </select>
              <select aria-label="سال" value={view.jy} onChange={(e) => setView((v) => ({ ...v, jy: +e.target.value }))}
                className="cursor-pointer rounded-lg bg-transparent px-1 py-1 outline-none hover:bg-gray-100 dark:hover:bg-white/10">
                {years.map((y) => <option key={y} value={y}>{fa(y)}</option>)}
              </select>
            </div>
            <button type="button" aria-label="ماه بعد" onClick={() => move(1)} className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-white/10">
              <Icon name="chevron-left" className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-xs text-gray-400">
            {WEEKDAYS.map((w) => <span key={w} className="py-1">{w}</span>)}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-1 text-center text-sm">
            {Array.from({ length: firstWeekday }).map((_, i) => <span key={`b${i}`} />)}
            {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((d) => {
              const isSelected = !!selected && selected.jy === view.jy && selected.jm === view.jm && selected.jd === d;
              const isToday = today.jy === view.jy && today.jm === view.jm && today.jd === d;
              return (
                <button key={d} type="button" onClick={() => pick(d)}
                  className={`flex h-9 items-center justify-center rounded-full transition-colors ${
                    isSelected ? "bg-[#7c3aed] font-bold text-white"
                      : isToday ? "font-bold text-[#7c3aed] hover:bg-[#ede9fe] dark:hover:bg-[#2a2140]"
                        : "hover:bg-gray-100 dark:hover:bg-white/10"
                  }`}>
                  {fa(d)}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-2 text-xs dark:border-white/10">
            <button type="button" onClick={() => setView(today)} className="rounded-lg px-2 py-1.5 font-medium text-[#7c3aed] hover:bg-[#ede9fe] dark:hover:bg-[#2a2140]">امروز</button>
            {value && <button type="button" onClick={clear} className="rounded-lg px-2 py-1.5 font-medium text-gray-500 hover:bg-gray-100 dark:hover:bg-white/10">پاک کردن</button>}
          </div>
        </div>
      )}
    </div>
  );
}
