import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function generateId(prefix = "id"): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Parse a YYYY-MM-DD string as local midnight to avoid UTC off-by-one shifts.
 */
export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function formatDateRange(startDate: string, endDate: string): string {
  const start = parseLocalDate(startDate);
  const end = parseLocalDate(endDate);
  const sameYear = start.getFullYear() === end.getFullYear();
  const sameMonth = sameYear && start.getMonth() === end.getMonth();

  const startFmt = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  }).format(start);

  const endFmt = new Intl.DateTimeFormat("en-US", {
    ...(sameMonth ? {} : { month: "short" }),
    day: "numeric",
    year: "numeric",
  }).format(end);

  return `${startFmt} – ${endFmt}`;
}

export function formatShortDate(dateStr: string): string {
  const date = dateStr.includes("T") ? new Date(dateStr) : parseLocalDate(dateStr);
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(date);
}

export function formatTime(isoStr: string): string {
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return "--:--";
  return new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);
}

export function formatDateTimeReadable(isoStr: string): string {
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);
}

/**
 * Convert an ISO timestamp to `YYYY-MM-DDTHH:mm` in local time for `<input type="datetime-local">`.
 */
export function toDateTimeLocalValue(isoStr: string): string {
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function fromDateTimeLocalValue(localVal: string): string {
  if (!localVal) return new Date().toISOString();
  const d = new Date(localVal);
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

export interface CountdownInfo {
  label: string;
  tone: "upcoming" | "active" | "past";
  daysUntilStart: number;
}

export function getTripCountdown(startDate: string, endDate: string): CountdownInfo {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const start = parseLocalDate(startDate);
  const end = parseLocalDate(endDate);

  const msPerDay = 86_400_000;
  const diffStart = Math.round((start.getTime() - today.getTime()) / msPerDay);
  const diffEnd = Math.round((end.getTime() - today.getTime()) / msPerDay);

  if (diffStart <= 0 && diffEnd >= 0) {
    return { label: "Active Now", tone: "active", daysUntilStart: 0 };
  }
  if (diffStart === 1) {
    return { label: "Tomorrow", tone: "upcoming", daysUntilStart: 1 };
  }
  if (diffStart > 1) {
    return { label: `In ${diffStart} days`, tone: "upcoming", daysUntilStart: diffStart };
  }
  const daysAgo = Math.abs(diffEnd);
  return {
    label: daysAgo === 1 ? "1 day ago" : `${daysAgo} days ago`,
    tone: "past",
    daysUntilStart: diffStart,
  };
}

export function getTripDaysCount(startDate: string, endDate: string): number {
  const start = parseLocalDate(startDate);
  const end = parseLocalDate(endDate);
  const diff = Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1;
  return Math.max(1, diff);
}

export function formatDurationMinutes(totalMinutes: number): string {
  if (totalMinutes <= 0) return "0m";
  const hours = Math.floor(totalMinutes / 60);
  const mins = Math.round(totalMinutes % 60);
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

export function calculateFlightDuration(departureIso: string, arrivalIso: string): string {
  const dep = new Date(departureIso).getTime();
  const arr = new Date(arrivalIso).getTime();
  const mins = Math.max(0, Math.round((arr - dep) / 60_000));
  return formatDurationMinutes(mins);
}

/**
 * Returns formatted layover duration if the gap between previous arrival and next departure
 * is positive and under 24 hours; otherwise null.
 */
export function calculateLayover(
  prevArrivalIso: string,
  nextDepartureIso: string
): { label: string; minutes: number } | null {
  const prevArr = new Date(prevArrivalIso).getTime();
  const nextDep = new Date(nextDepartureIso).getTime();
  const diffMins = Math.round((nextDep - prevArr) / 60_000);
  if (diffMins <= 0 || diffMins > 24 * 60) return null;
  return {
    label: formatDurationMinutes(diffMins),
    minutes: diffMins,
  };
}

export function calculateNights(checkInIso: string, checkOutIso: string): number {
  const inDate = new Date(checkInIso);
  const outDate = new Date(checkOutIso);
  const inDay = new Date(inDate.getFullYear(), inDate.getMonth(), inDate.getDate());
  const outDay = new Date(outDate.getFullYear(), outDate.getMonth(), outDate.getDate());
  const nights = Math.round((outDay.getTime() - inDay.getTime()) / 86_400_000);
  return Math.max(1, nights);
}

export function getGoogleMapsDirectionsUrl(options: {
  lat?: number | null;
  lng?: number | null;
  address?: string | null;
  name?: string | null;
}): string {
  const { lat, lng, address, name } = options;
  if (lat != null && lng != null) {
    return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
  }
  const query = encodeURIComponent(address || name || "");
  return `https://www.google.com/maps/dir/?api=1&destination=${query}`;
}

export function formatLocalClock(timezone: string): {
  time: string;
  date: string;
} {
  try {
    const now = new Date();
    const time = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone || "UTC",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(now);
    const date = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone || "UTC",
      weekday: "short",
      month: "short",
      day: "numeric",
    }).format(now);
    return { time, date };
  } catch {
    const now = new Date();
    return {
      time: now.toISOString().slice(11, 16),
      date: now.toDateString().slice(0, 10),
    };
  }
}

export interface TripDayItem {
  dayNumber: number;
  dateStr: string; // YYYY-MM-DD
  label: string; // e.g. "Day 1"
  shortDate: string; // e.g. "Thu, Dec 24"
}

export function getTripDayList(startDate: string, endDate: string): TripDayItem[] {
  const start = parseLocalDate(startDate);
  const end = parseLocalDate(endDate);
  const days: TripDayItem[] = [];
  const total = Math.min(60, getTripDaysCount(startDate, endDate));

  for (let i = 0; i < total; i++) {
    const current = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    if (current.getTime() > end.getTime()) break;
    const y = current.getFullYear();
    const m = String(current.getMonth() + 1).padStart(2, "0");
    const d = String(current.getDate()).padStart(2, "0");
    const dateStr = `${y}-${m}-${d}`;
    days.push({
      dayNumber: i + 1,
      dateStr,
      label: `Day ${i + 1}`,
      shortDate: new Intl.DateTimeFormat("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
      }).format(current),
    });
  }
  return days;
}

export function extractLocalDateStr(isoStr: string): string {
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function formatDistanceFromStay(km: number): string {
  if (km < 1) {
    return `${Math.round(km * 1000)} m from stay`;
  }
  return `${km.toFixed(1)} km from stay`;
}

export const STAY_PIN_COLOR = "#1D3557";

export const PLACE_CATEGORY_META: Record<
  "Food" | "Sights" | "Nature" | "Museum" | "Nightlife" | "Shopping",
  { color: string; bgTint: string }
> = {
  Food: { color: "#E76F51", bgTint: "rgba(231, 111, 81, 0.14)" },
  Sights: { color: "#E63946", bgTint: "rgba(230, 57, 70, 0.14)" },
  Nature: { color: "#2D6A4F", bgTint: "rgba(45, 106, 79, 0.14)" },
  Museum: { color: "#0077B6", bgTint: "rgba(0, 119, 182, 0.14)" },
  Nightlife: { color: "#7C3AED", bgTint: "rgba(124, 58, 237, 0.14)" },
  Shopping: { color: "#D97706", bgTint: "rgba(217, 119, 6, 0.14)" },
};

/**
 * Smart-split spoken dictation on commas, semicolons, newlines, and "and".
 */
export function splitVoiceTranscript(transcript: string): string[] {
  if (!transcript.trim()) return [];
  const rawParts = transcript
    .replace(/\r?\n/g, ",")
    .split(/(?:,|;|\s+and\s+)/i);

  const seen = new Set<string>();
  const items: string[] = [];

  for (const part of rawParts) {
    const cleaned = part
      .trim()
      .replace(/^[-•\d.)\s]+/, "")
      .replace(/[.!?]+$/, "")
      .trim();
    if (!cleaned) continue;
    const formatted = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
    const key = formatted.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      items.push(formatted);
    }
  }
  return items;
}

export function describeWmoWeatherCode(code: number): {
  label: string;
  kind: "clear" | "partly" | "cloudy" | "rain" | "snow" | "storm";
} {
  if (code === 0) return { label: "Clear sky", kind: "clear" };
  if (code <= 2) return { label: "Partly cloudy", kind: "partly" };
  if (code === 3) return { label: "Overcast", kind: "cloudy" };
  if (code === 45 || code === 48) return { label: "Foggy", kind: "cloudy" };
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
    return { label: "Rain", kind: "rain" };
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return { label: "Snow", kind: "snow" };
  }
  if (code >= 95) return { label: "Thunderstorm", kind: "storm" };
  return { label: "Fair", kind: "partly" };
}
