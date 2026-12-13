import React, { useEffect, useId, useRef, useState } from "react";
import { useDialogFocus } from "../../hooks/useDialogFocus";
import { createPortal } from "react-dom";
import { AlertTriangle, HelpCircle, Trash2, X } from "lucide-react";
import { Button } from "./Button";

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
  variant?: "modal" | "sheet";
  footer?: React.ReactNode;
  children: React.ReactNode;
}> = ({
  open,
  onClose,
  title,
  subtitle,
  icon,
  size = "md",
  variant = "modal",
  footer,
  children,
}) => {
  const dialogRef = useDialogFocus(open, onClose);

  if (!open) return null;

  return createPortal(
    <div className={`ui-modal-overlay${variant === "sheet" ? " ui-modal-overlay--sheet" : ""}`} onClick={onClose}>
      <div
        className={`ui-modal ${variant === "sheet" ? "ui-modal--sheet" : size !== "md" ? `ui-modal--${size}` : ""}`}
        ref={dialogRef as React.RefObject<HTMLDivElement>}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ui-modal__head">
          <div className="ui-modal__head-left">
            {icon ? (
              <span className="ui-modal__icon" aria-hidden="true">
                {icon}
              </span>
            ) : null}
            <div className="ui-modal__titles">
              <h3 className="ui-modal__title">{title}</h3>
              {subtitle ? (
                <p className="ui-modal__subtitle">{subtitle}</p>
              ) : null}
            </div>
          </div>
          <button
            type="button"
            className="modal__close"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <X size={16} />
          </button>
        </div>
        <div className="ui-modal__body">{children}</div>
        {footer ? <div className="ui-modal__foot">{footer}</div> : null}
      </div>
    </div>,
    document.body,
  );
};

export const ConfirmDialog: React.FC<{
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  description: string;
  itemName?: string;
  itemDetail?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "warning" | "primary";
  loading?: boolean;
}> = ({
  open,
  onClose,
  onConfirm,
  title,
  description,
  itemName,
  itemDetail,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "primary",
  loading = false,
}) => {
  const id = useId();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const submitting = useRef(false);
  const busy = loading || pending;
  const close = () => {
    if (!busy && !submitting.current) onClose();
  };
  const dialogRef = useDialogFocus(open, close);
  useEffect(() => {
    if (open) setError("");
  }, [open]);
  const confirm = async () => {
    if (busy || submitting.current) return;
    submitting.current = true;
    setPending(true);
    setError("");
    try {
      await onConfirm();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to complete this action. Please try again.",
      );
    } finally {
      submitting.current = false;
      setPending(false);
    }
  };
  if (!open) return null;
  const deleting = /delete|remove/i.test(confirmLabel);
  const Icon =
    tone === "danger"
      ? deleting
        ? Trash2
        : AlertTriangle
      : tone === "warning"
        ? AlertTriangle
        : HelpCircle;
  return createPortal(
    <div
      className="ui-confirm-overlay"
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <section
        className={`ui-confirm ui-confirm--${tone}`}
        ref={dialogRef as React.RefObject<HTMLElement>}
        tabIndex={-1}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-description`}
        aria-busy={busy || undefined}
      >
        <button
          type="button"
          className="ui-confirm__close"
          onClick={close}
          disabled={busy}
          aria-label="Close confirmation"
        >
          <X size={18} />
        </button>
        <div className="ui-confirm__content">
          <span className="ui-confirm__symbol" aria-hidden="true">
            <Icon size={24} strokeWidth={1.7} />
          </span>
          <span className="ui-confirm__eyebrow">
            {deleting ? "Review before removing" : "Confirm action"}
          </span>
          <h2 id={`${id}-title`}>{title}</h2>
          <p id={`${id}-description`}>{description}</p>
          {itemName && (
            <div className="ui-confirm__record">
              <strong>{itemName}</strong>
              {itemDetail && <span>{itemDetail}</span>}
            </div>
          )}
          {error && (
            <p className="ui-confirm__error" role="alert">
              {error}
            </p>
          )}
        </div>
        <footer className="ui-confirm__actions">
          <Button
            variant="outline"
            onClick={close}
            disabled={busy}
            data-dialog-autofocus
          >
            {cancelLabel}
          </Button>
          <Button
            variant={tone === "danger" ? "destructive" : "primary"}
            onClick={() => void confirm()}
            loading={busy}
            leftIcon={deleting ? <Trash2 size={15} /> : undefined}
          >
            {busy ? "Please wait" : confirmLabel}
          </Button>
        </footer>
      </section>
    </div>,
    document.body,
  );
};
