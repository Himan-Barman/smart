import type { UserRole } from "../types";
import { buildDemoBootstrap } from "./umsInstitutionalData";

export function getDemoNotifications(role: UserRole) {
  let read: string[] = [];
  try {
    const stored: unknown = JSON.parse(
      sessionStorage.getItem(`campus-demo-read-${role}`) ?? "[]",
    );
    if (Array.isArray(stored))
      read = stored.filter((id): id is string => typeof id === "string");
  } catch {
    /* A preview also works when storage is unavailable. */
  }
  return buildDemoBootstrap(role).notifications.map((item) => ({
    ...item,
    unread: item.unread && !read.includes(item.id),
  }));
}

export function markDemoNotificationsRead(role: UserRole, id?: string) {
  const items = getDemoNotifications(role);
  const read = items
    .filter((item) => !item.unread || !id || item.id === id)
    .map((item) => item.id);
  try {
    sessionStorage.setItem(`campus-demo-read-${role}`, JSON.stringify(read));
  } catch {
    /* Optional preview persistence. */
  }
}
