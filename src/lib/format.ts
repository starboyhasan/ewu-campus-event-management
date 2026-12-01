const TZ = "Asia/Dhaka";

export function fmtDate(v: string | Date | null | undefined) {
  if (!v) return "—";
  return new Intl.DateTimeFormat("en-GB", { timeZone: TZ, day: "2-digit", month: "short", year: "numeric" }).format(new Date(v));
}

export function fmtDateTime(v: string | Date | null | undefined) {
  if (!v) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ, day: "2-digit", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true,
  }).format(new Date(v));
}

export function fmtTime(v: string | Date | null | undefined) {
  if (!v) return "—";
  return new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(v));
}

export function fmtRange(start: string, end: string) {
  const sameDay = fmtDate(start) === fmtDate(end);
  return sameDay ? `${fmtDateTime(start)} – ${fmtTime(end)}` : `${fmtDateTime(start)} – ${fmtDateTime(end)}`;
}

/** ISO string -> value for <input type="datetime-local"> in Dhaka time. */
export function toDhakaInput(v: string | null | undefined) {
  if (!v) return "";
  const d = new Date(new Date(v).getTime() + 6 * 3600 * 1000);
  return d.toISOString().slice(0, 16);
}

/** <input type="datetime-local"> value (Dhaka wall clock) -> ISO with +06:00 offset. */
export function fromDhakaInput(v: string) {
  return v ? `${v.length === 16 ? `${v}:00` : v}+06:00` : v;
}

export function initials(name: string) {
  return name
    .replace(/^(Dr\.|Md\.|Mr\.|Ms\.)\s*/i, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

/** Current time in ms (kept outside components so render functions stay pure). */
export function nowMs() {
  return Date.now();
}

