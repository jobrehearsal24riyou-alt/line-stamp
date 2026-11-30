import React, { useEffect, useId, useRef, useState } from "react";
import { getSubjectIcon } from "../lib/subjectIcons";

/** 画像付きの種別選択。矢印・Home/End・文字入力で移動し、Enterで確定する。 */
export default function SubjectSelector({ label, value, items, onChange, disabled = false }) {
  const id = useId();
  const container = useRef(null);
  const trigger = useRef(null);
  const list = useRef(null);
  const typed = useRef({ text: "", time: 0 });
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [menuPosition, setMenuPosition] = useState({ above: false, height: 360 });
  const selectedIndex = Math.max(0, items.findIndex((item) => item.id === value));
  const selected = items[selectedIndex];

  useEffect(() => { if (disabled) setOpen(false); }, [disabled]);
  useEffect(() => {
    if (!open) return;
    const rect = trigger.current.getBoundingClientRect();
    const below = window.innerHeight - rect.bottom - 12;
    const above = rect.top - 12;
    const upward = below < 180 && above > below;
    setMenuPosition({ above: upward, height: Math.min(360, Math.max(80, upward ? above : below)) });
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const close = (event) => { if (!container.current?.contains(event.target)) setOpen(false); };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);
  useEffect(() => {
    if (open) list.current?.children[activeIndex]?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex]);

  function choose(index) {
    const item = items[index];
    if (!item || disabled) return;
    onChange(item.id);
    setOpen(false);
    trigger.current?.focus();
  }

  function keyDown(event) {
    if (disabled || event.nativeEvent.isComposing) return;
    if (event.key === "Tab") { setOpen(false); return; }
    if (event.key === "Escape") { if (open) { event.preventDefault(); event.stopPropagation(); setOpen(false); } return; }
    if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
      event.preventDefault();
      const current = open ? activeIndex : selectedIndex;
      const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1
        : !open ? current : Math.max(0, Math.min(items.length - 1, current + (event.key === "ArrowDown" ? 1 : -1)));
      setActiveIndex(next); setOpen(true);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (open) choose(activeIndex);
      else { setActiveIndex(selectedIndex); setOpen(true); }
    } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const now = Date.now();
      const text = (now - typed.current.time > 800 ? "" : typed.current.text) + event.key;
      typed.current = { text, time: now };
      const next = items.findIndex((item) => item.label.normalize("NFKC").toLocaleLowerCase("ja").startsWith(text.normalize("NFKC").toLocaleLowerCase("ja")));
      if (next >= 0) { event.preventDefault(); setActiveIndex(next); setOpen(true); }
    }
  }

  return <div className="original-character-field">
    <span id={`${id}-label`}>{label}</span>
    <div ref={container} className="original-character-subject-selector"
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
      <button ref={trigger} type="button" role="combobox" className="original-character-subject-trigger"
        disabled={disabled} aria-haspopup="listbox" aria-expanded={open} aria-controls={`${id}-list`}
        aria-labelledby={`${id}-label ${id}-value`} aria-activedescendant={open ? `${id}-option-${activeIndex}` : undefined}
        onKeyDown={keyDown} onClick={() => { setActiveIndex(selectedIndex); setOpen((current) => !current); }}>
        {selected?.id && <img className="original-character-subject-icon" src={getSubjectIcon(selected.id)} alt="" />}
        <span id={`${id}-value`} className="original-character-subject-name" title={selected?.label}>{selected?.label}</span>
        <span className="original-character-subject-arrow" aria-hidden="true">▾</span>
      </button>
      {open && <div ref={list} id={`${id}-list`} role="listbox" aria-labelledby={`${id}-label`} className="original-character-subject-list"
        style={{ maxHeight: menuPosition.height, ...(menuPosition.above ? { top: "auto", bottom: "calc(100% + 4px)" } : {}) }}>
        {items.map((item, index) => <button key={item.id} id={`${id}-option-${index}`} type="button" role="option"
          aria-selected={item.id === value} tabIndex={-1} title={item.label}
          className={`original-character-subject-option${index === activeIndex ? " is-active" : ""}`}
          onPointerMove={() => setActiveIndex(index)} onMouseDown={(event) => event.preventDefault()} onClick={() => choose(index)}>
          {item.id ? <img className="original-character-subject-icon" src={getSubjectIcon(item.id)} alt="" />
            : <span className="original-character-subject-icon" aria-hidden="true" />}
          <span className="original-character-subject-name">{item.label}</span>
          {item.id === value && <span aria-hidden="true">✓</span>}
        </button>)}
      </div>}
    </div>
  </div>;
}
