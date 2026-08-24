import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import apiClient from "../api/client";

//Αναζήτηση χρήστη με όνομα (debounced) μέσω GET /users/search?query=
//value: { id, fullName } | null   —   onChange(user | null)
function CaptainSearchInput({ label, value, onChange }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    setLoading(true);
    const timeout = setTimeout(() => {
      apiClient
        .get("/users/search", { params: { query: query.trim() } })
        .then((res) => setResults(res.data))
        .catch(() => setResults([]))
        .finally(() => setLoading(false));
    }, 300);
    return () => clearTimeout(timeout);
  }, [query]);

  //Κλείσιμο dropdown όταν πατάμε έξω απο αυτό
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <label className="block text-slate-400 text-xs font-semibold uppercase tracking-wide mb-1.5">{label}</label>

      {value ? (
        <div className="flex items-center justify-between bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2.5">
          <span className="text-white text-sm">{value.fullName}</span>
          <button
            type="button"
            onClick={() => onChange(null)}
            className="text-slate-500 hover:text-red-400 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>
      ) : (
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
            onFocus={() => setOpen(true)}
            placeholder="Αναζήτηση με όνομα..."
            className="w-full bg-zinc-900 border border-zinc-700 focus:border-brand-accent rounded-lg pl-9 pr-3 py-2.5 text-white text-sm outline-none transition-colors"
          />

          {open && query.trim() && (
            <div className="absolute z-10 mt-1 w-full bg-zinc-900 border border-zinc-700 rounded-lg max-h-48 overflow-y-auto shadow-lg">
              {loading ? (
                <p className="text-slate-400 text-xs px-3 py-2">Αναζήτηση...</p>
              ) : results.length === 0 ? (
                <p className="text-slate-400 text-xs px-3 py-2">Δεν βρέθηκαν χρήστες.</p>
              ) : (
                results.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => { onChange(u); setQuery(""); setOpen(false); }}
                    className="w-full text-left px-3 py-2 text-sm text-white hover:bg-zinc-800 cursor-pointer transition-colors"
                  >
                    {u.fullName}
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default CaptainSearchInput;
