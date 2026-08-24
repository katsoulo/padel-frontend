function SubmitButton({ submitting, label }) {
  return (
    <button
      type="submit"
      disabled={submitting}
      className="w-full bg-brand-accent hover:bg-brand-accent-hover disabled:opacity-60 text-black font-semibold text-sm py-2.5 rounded-lg cursor-pointer transition-colors mt-1"
    >
      {submitting ? "Αποθήκευση..." : label}
    </button>
  );
}

export default SubmitButton;
