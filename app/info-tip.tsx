"use client";

import { createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { Dispatch, ReactNode, SetStateAction } from "react";
import { createPortal } from "react-dom";

const InfoTipContext = createContext<{
  active: string | null;
  setActive: Dispatch<SetStateAction<string | null>>;
} | null>(null);

export function InfoTipProvider({ children }: { children: ReactNode }) {
  const [active, setActive] = useState<string | null>(null);
  return <InfoTipContext.Provider value={{ active, setActive }}>{children}</InfoTipContext.Provider>;
}

export default function InfoTip({ label, children }: { label: string; children: ReactNode }) {
  const context = useContext(InfoTipContext);
  if (!context) throw new Error("InfoTip requires InfoTipProvider");
  const { active, setActive } = context;
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLSpanElement>(null);
  const pinned = useRef(false);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const visible = active === id;

  const cancelLeave = () => { if (leaveTimer.current) clearTimeout(leaveTimer.current); };
  const close = () => {
    pinned.current = false;
    setActive(current => current === id ? null : current);
  };
  const open = () => {
    cancelLeave();
    if (!visible) pinned.current = false;
    setActive(id);
  };
  const leave = () => {
    cancelLeave();
    leaveTimer.current = setTimeout(() => {
      if (!pinned.current && document.activeElement !== button.current) close();
    }, 120);
  };

  useEffect(() => () => { if (leaveTimer.current) clearTimeout(leaveTimer.current); }, []);

  useLayoutEffect(() => {
    if (!visible) return;
    const dismiss = () => {
      pinned.current = false;
      setActive(current => current === id ? null : current);
    };
    const position = () => {
      if (!button.current || !popup.current) return;
      const anchor = button.current.getBoundingClientRect();
      const width = document.documentElement.clientWidth;
      const height = window.innerHeight;
      const box = popup.current;
      const left = Math.max(12, Math.min(anchor.left - 12, width - box.offsetWidth - 12));
      const below = anchor.bottom + 8;
      const top = below + box.offsetHeight <= height - 12 ? below : anchor.top - box.offsetHeight - 8;
      box.style.left = `${left}px`;
      box.style.top = `${Math.max(12, Math.min(top, height - box.offsetHeight - 12))}px`;
    };
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !button.current?.contains(event.target) && !popup.current?.contains(event.target)) dismiss();
    };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") dismiss(); };
    position();
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, true);
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position, true);
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("keydown", escape);
    };
  }, [visible, id, setActive]);

  return <span className="info-tip" onMouseEnter={open} onMouseLeave={leave}>
    <button ref={button} type="button" aria-label={label} aria-describedby={visible ? id : undefined} aria-expanded={visible}
      onFocus={open} onBlur={close}
      onClick={() => {
        cancelLeave();
        if (visible && pinned.current) close();
        else { pinned.current = true; setActive(id); }
      }}>
      <span aria-hidden="true">i</span>
    </button>
    {visible && createPortal(
      <span ref={popup} className="info-tip-popup" id={id} role="tooltip" onMouseEnter={cancelLeave} onMouseLeave={leave}>
        <strong>{label}</strong>{children}
      </span>, document.body,
    )}
  </span>;
}
