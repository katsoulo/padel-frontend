import { useId, useRef } from "react";
import { X } from "lucide-react";
import TopGlowLine from "./TopGlowLine";
import useModalA11y from "../utils/useModalA11y";

function ModalShell({ title, onClose, children }) {
  const titleId = useId();
  const dialogRef = useRef(null);
  useModalA11y(dialogRef, { onEscape: onClose });

  return (
    <div onClick={onClose} className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4 cursor-pointer">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-sm bg-brand-surface border border-t-0 border-zinc-800 ring-1 ring-brand-accent/20 rounded-xl shadow-lg shadow-black/40 cursor-default overflow-hidden outline-none"
      >
        <TopGlowLine />
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-600">
          <p id={titleId} className="font-semibold text-white">{title}</p>
          <button onClick={onClose} aria-label="Κλείσιμο" className="text-slate-400 hover:text-white cursor-pointer">
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export default ModalShell;