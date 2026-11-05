import React, { useEffect, useId, useRef, useState } from "react";
import "./HelpPopup.css";

/**
 * ボタンの機能説明を3秒間表示するヘルプポップアップ。
 * @param {{ label: string, text: string, align?: "left" | "right" }} props
 */
export default function HelpPopup({ label, text, align = "right" }) {
  const [isOpen, setIsOpen] = useState(false);
  const timerRef = useRef(null);
  const popupId = useId();

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const togglePopup = () => {
    window.clearTimeout(timerRef.current);
    setIsOpen((current) => {
      const next = !current;
      if (next) {
        timerRef.current = window.setTimeout(() => setIsOpen(false), 3000);
      }
      return next;
    });
  };

  return (
    <span className="help-popup-wrap">
      <button
        type="button"
        className="help-popup-button"
        aria-label={`${label}の説明を表示`}
        aria-expanded={isOpen}
        aria-controls={popupId}
        onClick={togglePopup}
      >
        ?
      </button>
      {isOpen && (
        <span id={popupId} role="tooltip" className={`help-popup-content help-popup-content--${align}`}>
          {text.split("\n").map((line) => <span key={line}>{line}</span>)}
        </span>
      )}
    </span>
  );
}
