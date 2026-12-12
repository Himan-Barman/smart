import { useEffect, useRef } from "react";

const activeDialogs: HTMLElement[] = [];
let originalOverflow = "";

/** Keep keyboard focus inside an open overlay and return it to its trigger. */
export function useDialogFocus(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    if (!activeDialogs.length) originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const dialog = ref.current;
    if (dialog) activeDialogs.push(dialog);
    const focusable = () =>
      Array.from(
        ref.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]',
        ) ?? [],
      ).filter((node) => node.getClientRects().length > 0);
    (
      ref.current?.querySelector<HTMLElement>("[data-dialog-autofocus]") ??
      focusable()[0] ??
      ref.current
    )?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (activeDialogs.at(-1) !== dialog) return;
      if (event.key === "Escape") {
        event.preventDefault();
        closeRef.current();
      }
      if (event.key !== "Tab") return;
      const items = focusable();
      const first = items[0];
      const last = items[items.length - 1];
      if (!first) {
        event.preventDefault();
        ref.current?.focus();
        return;
      }
      if (
        event.shiftKey &&
        (document.activeElement === first ||
          !ref.current?.contains(document.activeElement))
      ) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        (document.activeElement === last ||
          !ref.current?.contains(document.activeElement))
      ) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      if (dialog) {
        const index = activeDialogs.indexOf(dialog);
        if (index >= 0) activeDialogs.splice(index, 1);
      }
      document.body.style.overflow = activeDialogs.length
        ? "hidden"
        : originalOverflow;
      document.removeEventListener("keydown", onKey);
      if (previous?.isConnected) previous.focus();
    };
  }, [open]);
  return ref;
}
