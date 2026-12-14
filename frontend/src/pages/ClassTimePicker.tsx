import React, { useId, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Clock3, Keyboard, X } from "lucide-react";
import { useDialogFocus } from "../hooks/useDialogFocus";
import { timeToMinutes } from "./schedulePresentation";
import "../styles/class-time-picker.css";

const HOURS = [12, 13, 14, 15, 16, 17, 18, 7, 8, 9, 10, 11];
const MINUTES = Array.from({ length: 12 }, (_, index) => index * 5);

const formatTime = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

const parseTypedTime = (value: string): number | null => {
  const input = value.trim();
  const match = /^(\d{1,2}):([0-5]\d)$/.exec(input) ?? /^(\d{1,2})([0-5]\d)$/.exec(input);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return hours < 24 ? hours * 60 + minutes : null;
};

interface ClassTimePickerProps {
  label: string;
  value: string;
  min: number;
  max: number;
  onChange: (value: string) => void;
}

export const ClassTimePicker: React.FC<ClassTimePickerProps> = ({
  label,
  value,
  min,
  max,
  onChange,
}) => {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"dial" | "type">("dial");
  const [unit, setUnit] = useState<"hour" | "minute">("hour");
  const [draft, setDraft] = useState(value);
  const [typed, setTyped] = useState(value);
  const dialogRef = useDialogFocus(open, () => setOpen(false));
  const draftMinutes = timeToMinutes(draft) ?? min;
  const hour = Math.floor(draftMinutes / 60);
  const minute = draftMinutes % 60;
  const parsedTyped = parseTypedTime(typed);
  const typedValid = parsedTyped !== null && parsedTyped >= min && parsedTyped <= max;
  const selectedMinutes = mode === "type" ? parsedTyped : draftMinutes;
  const canApply = selectedMinutes !== null && selectedMinutes >= min && selectedMinutes <= max;
  const previewMinutes = mode === "type" && typedValid ? parsedTyped! : draftMinutes;
  const previewHour = Math.floor(previewMinutes / 60);
  const previewMinute = previewMinutes % 60;
  const selectedIndex = unit === "hour" ? HOURS.indexOf(hour) : minute / 5;
  const handAngle = unit === "hour" ? (hour % 12) * 30 : minute * 6;

  const close = () => setOpen(false);
  const openPicker = () => {
    setDraft(value);
    setTyped(value);
    setMode("dial");
    setUnit("hour");
    setOpen(true);
  };
  const chooseHour = (nextHour: number) => {
    const firstMinute = Math.max(0, min - nextHour * 60);
    const lastMinute = Math.min(59, max - nextHour * 60);
    if (firstMinute > lastMinute) return;
    const nextMinute = Math.max(firstMinute, Math.min(minute, lastMinute));
    setDraft(formatTime(nextHour * 60 + nextMinute));
    setUnit("minute");
  };
  const chooseMinute = (nextMinute: number) => {
    const nextTime = hour * 60 + nextMinute;
    if (nextTime >= min && nextTime <= max) setDraft(formatTime(nextTime));
  };
  const switchMode = (nextMode: "dial" | "type") => {
    if (nextMode === "type") setTyped(draft);
    else if (typedValid) setDraft(formatTime(parsedTyped!));
    setMode(nextMode);
  };
  const apply = () => {
    if (!canApply || selectedMinutes === null) return;
    onChange(formatTime(selectedMinutes));
    close();
  };

  return (
    <div className="class-time-field">
      <label htmlFor={`${id}-trigger`}>{label} <span aria-hidden="true">*</span></label>
      <button
        id={`${id}-trigger`}
        type="button"
        className="class-time-field__trigger"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? `${id}-dialog` : undefined}
        onClick={openPicker}
      >
        <Clock3 size={16} aria-hidden="true" />
        <strong>{value}</strong>
        <ChevronDown size={15} aria-hidden="true" />
      </button>
      {open && createPortal(
        <div
          className="class-time-picker__overlay"
          onClick={(event) => {
            event.stopPropagation();
            if (event.target === event.currentTarget) close();
          }}
        >
          <section
            id={`${id}-dialog`}
            ref={dialogRef as React.RefObject<HTMLElement>}
            className="class-time-picker"
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${id}-title`}
            tabIndex={-1}
            data-lenis-prevent
            onClick={(event) => event.stopPropagation()}
          >
            <header className="class-time-picker__header">
              <div><span>CLASS TIMETABLE</span><h3 id={`${id}-title`}>{label}</h3></div>
              <button type="button" onClick={close} aria-label="Close time picker"><X size={18} /></button>
            </header>
            <div className="class-time-picker__content">
              <div className="class-time-picker__readout" aria-label={`Selected time ${formatTime(previewMinutes)}`}>
                <span className="class-time-picker__readout-icon"><Clock3 size={20} /></span>
                <div>
                  <button type="button" className={mode === "dial" && unit === "hour" ? "is-active" : ""} onClick={() => { switchMode("dial"); setUnit("hour"); }} aria-label="Choose hour">{String(previewHour).padStart(2, "0")}</button>
                  <span>:</span>
                  <button type="button" className={mode === "dial" && unit === "minute" ? "is-active" : ""} onClick={() => { switchMode("dial"); setUnit("minute"); }} aria-label="Choose minute">{String(previewMinute).padStart(2, "0")}</button>
                </div>
                <small>24-hour</small>
              </div>
              <div className="class-time-picker__mode" role="group" aria-label="Time entry method">
                <button type="button" aria-pressed={mode === "dial"} onClick={() => switchMode("dial")}><Clock3 size={15} /> Clock face</button>
                <button type="button" aria-pressed={mode === "type"} onClick={() => switchMode("type")}><Keyboard size={15} /> Type time</button>
              </div>
              {mode === "dial" ? (
                <>
                  <p className="class-time-picker__instruction">Choose {unit === "hour" ? "an hour" : "a minute"} on the clock face</p>
                  <div className="class-time-picker__dial" role="group" aria-label={unit === "hour" ? "Choose hour" : "Choose minute"}>
                    <span className="class-time-picker__hand" style={{ transform: `translateX(-50%) rotate(${handAngle}deg)` }} aria-hidden="true" />
                    <span className="class-time-picker__center" aria-hidden="true" />
                    {(unit === "hour" ? HOURS : MINUTES).map((number, index) => {
                      const angle = (index * 30 - 90) * Math.PI / 180;
                      const point = unit === "hour" ? number : hour * 60 + number;
                      const enabled = unit === "hour"
                        ? number * 60 <= max && number * 60 + 59 >= min
                        : point >= min && point <= max;
                      return (
                        <button
                          key={`${unit}-${number}`}
                          type="button"
                          className={index === selectedIndex ? "is-selected" : ""}
                          style={{ left: `${50 + 39 * Math.cos(angle)}%`, top: `${50 + 39 * Math.sin(angle)}%` }}
                          disabled={!enabled}
                          aria-label={unit === "hour" ? `${String(number).padStart(2, "0")} hours` : `${String(number).padStart(2, "0")} minutes`}
                          aria-pressed={index === selectedIndex}
                          onClick={() => unit === "hour" ? chooseHour(number) : chooseMinute(number)}
                        >
                          {String(number).padStart(2, "0")}
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="class-time-picker__manual">
                  <label htmlFor={`${id}-manual`}>Enter time in 24-hour format</label>
                  <input
                    id={`${id}-manual`}
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={5}
                    placeholder="HH:MM"
                    value={typed}
                    aria-invalid={typed.length > 0 && !typedValid}
                    aria-describedby={`${id}-range`}
                    onChange={(event) => setTyped(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") { event.preventDefault(); apply(); }
                    }}
                  />
                  <p id={`${id}-range`}>{formatTime(min)} to {formatTime(max)}. Minutes can be entered exactly.</p>
                  {typed.length > 0 && !typedValid && <span className="class-time-picker__error" role="alert">Enter a time within the available range.</span>}
                </div>
              )}
            </div>
            <footer className="class-time-picker__footer">
              <button type="button" onClick={close}>Cancel</button>
              <button type="button" onClick={apply} disabled={!canApply}><Check size={16} /> Set time</button>
            </footer>
          </section>
        </div>,
        document.body,
      )}
    </div>
  );
};
