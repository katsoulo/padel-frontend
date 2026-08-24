function Field({ label, children }) {
  return (
    <div>
      <label className="block text-slate-400 text-xs font-semibold uppercase tracking-wide mb-1.5">{label}</label>
      {children}
    </div>
  );
}

export default Field;
