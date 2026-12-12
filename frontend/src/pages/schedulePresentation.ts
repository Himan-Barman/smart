import type { ScheduleSlot } from "../types";

export const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

export function timeToMinutes(value: string): number | null {
  if (!/^\d{2}:\d{2}$/.test(value)) return null;
  const [hours, minutes] = value.split(":").map(Number);
  return hours < 24 && minutes < 60 ? hours * 60 + minutes : null;
}

export function slotDuration(
  slot: Pick<ScheduleSlot, "startTime" | "endTime">,
): number {
  const start = timeToMinutes(slot.startTime);
  const end = timeToMinutes(slot.endTime);
  return start !== null && end !== null ? Math.max(0, end - start) : 0;
}

export function formatHours(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  if (!hours) return `${remainder}m`;
  return remainder ? `${hours}h ${remainder}m` : `${hours}h`;
}

export function currentDay(now: Date) {
  return DAYS[now.getDay() - 1];
}

export function slotStatus(
  slot: ScheduleSlot,
  now: Date,
): "live" | "finished" | "upcoming" | null {
  if (slot.day !== currentDay(now)) return null;
  const start = timeToMinutes(slot.startTime);
  const end = timeToMinutes(slot.endTime);
  if (start === null || end === null || start >= end) return null;
  const minutes = now.getHours() * 60 + now.getMinutes();
  if (minutes >= end) return "finished";
  return minutes >= start ? "live" : "upcoming";
}
