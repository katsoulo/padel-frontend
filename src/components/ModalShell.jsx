import { X } from "lucide-react";

function ModalShell({ title, onClose, children }) {
  return (
    <div onClick={onClose} className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4 cursor-pointer">
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm bg-brand-surface border border-zinc-800 ring-1 ring-brand-accent/20 rounded-xl shadow-lg shadow-black/40 cursor-default overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
          <p className="font-semibold text-white">{title}</p>
          <button onClick={onClose} className="text-slate-400 hover:text-white cursor-pointer">
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export default ModalShell;
