import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";
import { Search, Plus, MapPin } from "lucide-react";

const TYPES = ["all", "vegetable", "flower", "fruit", "herb", "grain", "other"];

export default function Requests() {
  const [seedType, setSeedType] = useState("all");
  const [q, setQ] = useState("");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = {};
    if (seedType !== "all") params.seed_type = seedType;
    if (q.trim()) params.q = q.trim();
    api.get("/requests", { params })
      .then((r) => setItems(r.data))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [seedType, q]);

  return (
    <div className="pt-6">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-6">
        <div>
          <div className="text-xs uppercase tracking-[0.25em] font-bold text-[#C05A3C] mb-2">Wanted</div>
          <h1 className="font-heading text-4xl md:text-5xl text-[#1E3F20] font-semibold">Seed requests</h1>
        </div>
        <Link to="/create/request">
          <Button data-testid="requests-post-btn" className="rounded-full bg-[#C05A3C] hover:bg-[#A24C31] text-[#F9F6F0] gap-2">
            <Plus size={16} /> Post a request
          </Button>
        </Link>
      </div>

      <Input
        data-testid="requests-search"
        placeholder="Search requests…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        className="h-12 rounded-xl bg-[#F2EBE3] border-[#E1D8CD] focus-visible:ring-[#1E3F20]/40 mb-4"
      />

      <div className="flex flex-wrap gap-2 mb-8">
        {TYPES.map((t) => (
          <button
            key={t}
            onClick={() => setSeedType(t)}
            data-testid={`req-filter-${t}`}
            className={`px-4 py-1.5 rounded-full text-sm capitalize ${
              seedType === t
                ? "bg-[#1E3F20] text-[#F9F6F0]"
                : "bg-[#F9F6F0] text-[#3A5A40] border border-[#E1D8CD] hover:border-[#3A5A40]"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-[#5C665C] text-center py-20">Loading requests…</div>
      ) : items.length === 0 ? (
        <div className="border border-dashed border-[#E1D8CD] rounded-3xl p-16 text-center">
          <Search size={36} className="text-[#3A5A40] mx-auto mb-4" />
          <div className="font-heading text-xl text-[#1E3F20]">No open requests yet.</div>
          <div className="text-sm text-[#5C665C] mt-2">Post what you need and let the community respond.</div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4" data-testid="requests-grid">
          {items.map((r) => {
            const u = r.user || {};
            return (
              <Link
                key={r.id}
                to={`/requests/${r.id}`}
                data-testid={`request-card-${r.id}`}
                className="block bg-[#F2EBE3] border border-[#E1D8CD] rounded-2xl p-5 hover:border-[#C05A3C] transition-all"
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div>
                    <div className="text-[10px] uppercase tracking-widest text-[#5C665C] font-bold">{r.seed_type}</div>
                    <div className="font-heading text-xl text-[#1E3F20] font-semibold">{r.seed_name}</div>
                    {r.variety && <div className="text-sm text-[#3A5A40] italic">{r.variety}</div>}
                  </div>
                  <span className="text-[10px] uppercase tracking-wider font-bold px-2 py-1 rounded-md bg-[#C05A3C] text-[#F9F6F0]">
                    Wanted
                  </span>
                </div>
                {r.description && (
                  <p className="text-sm text-[#5C665C] line-clamp-2 mb-3">{r.description}</p>
                )}
                <div className="flex items-center gap-2 text-xs text-[#3A5A40] pt-3 border-t border-[#E1D8CD]">
                  <div className="w-6 h-6 rounded-full bg-[#3A5A40] text-[#F9F6F0] text-[10px] flex items-center justify-center">
                    {(u.name || "S").charAt(0).toUpperCase()}
                  </div>
                  <span>{u.name || "Seeker"}</span>
                  {r.location && <span className="text-[#5C665C] flex items-center gap-1"><MapPin size={11} />{r.location}</span>}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
