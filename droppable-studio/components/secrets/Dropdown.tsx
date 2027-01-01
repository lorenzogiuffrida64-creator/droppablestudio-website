"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import s from "./secrets.module.css";

/* One question with its own list of answers, instead of the browser's menu.
   The whole field is the button and the list always opens under it, the same
   on every browser. Focus stays on the field: arrows move, Enter picks, Esc
   closes, a click outside closes. */
type Props = {
  id: string;
  label: string;
  options: string[];
  value?: number;
  invalid?: boolean;
  onChange: (i: number) => void;
};

export default function Dropdown({ id, label, options, value, invalid, onChange }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  function show() {
    setActive(value ?? 0);
    setOpen(true);
  }

  function pick(i: number) {
    onChange(i);
    setOpen(false);
    field.current?.focus({ preventScroll: true });
  }

  useEffect(() => {
    if (!open) return;
    /* near the bottom of the screen: bring the whole list into view */
    list.current?.scrollIntoView({
      block: "nearest",
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  function onKey(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const last = options.length - 1;
    if (e.key === "Tab") return setOpen(false);
    if (!["ArrowDown", "ArrowUp", "Home", "End", "Enter", " ", "Escape"].includes(e.key)) return;
    if (e.key === "Escape" && !open) return;
    e.preventDefault();
    if (e.key === "Escape") setOpen(false);
    else if (!open) show();
    else if (e.key === "ArrowDown") setActive((a) => Math.min(last, a + 1));
    else if (e.key === "ArrowUp") setActive((a) => Math.max(0, a - 1));
    else if (e.key === "Home") setActive(0);
    else if (e.key === "End") setActive(last);
    else pick(active);
  }

  return (
    <div>
      <div id={`${id}-label`} className={s.label} onClick={() => field.current?.focus()}>
        {label}
      </div>
      <div ref={root} className={s.dropdown}>
        <div
          ref={field}
          id={id}
          className={`${s.select} ${invalid ? s.missing : ""}`}
          role="combobox"
          tabIndex={0}
          aria-labelledby={`${id}-label`}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-activedescendant={open ? `${id}-${active}` : undefined}
          aria-invalid={invalid}
          onClick={() => (open ? setOpen(false) : show())}
          onKeyDown={onKey}
        >
          <span className={value === undefined ? s.placeholder : ""}>
            {value === undefined ? "Choose an answer" : options[value]}
          </span>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </div>
        {open && (
          <ul
            ref={list}
            id={`${id}-list`}
            className={s.options}
            role="listbox"
            aria-labelledby={`${id}-label`}
          >
            {options.map((o, i) => (
              <li
                key={o}
                id={`${id}-${i}`}
                role="option"
                aria-selected={i === value}
                className={`${s.option} ${i === active ? s.active : ""}`}
                onPointerMove={() => setActive(i)}
                onClick={() => pick(i)}
              >
                {o}
                {i === value && (
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="m5 12.5 4.5 4.5L19 7.5" />
                  </svg>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
