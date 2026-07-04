import { useEffect, useState } from "react";
import { api } from "../lib/api";
import SeedCard from "../components/SeedCard";
import { Input } from "../components/ui/input";
import { Sprout, Filter } from "lucide-react";

const TYPES = ["all", "vegetable", "flower", "fruit", "herb", "grain", "other"];
const KINDS = ["all", "donate", "share", "sell"];

export default function Feed() {
  const [seedType, setSeedType] = useState("all");
  const [kind, setKind] = useState("all");
  const [nativeOnly, setNativeOnly] = useState(false);
  const [rareOnly, setRareOnly] = useState(false);
  const [q, setQ] = useState("");
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = {};
    if (seedType !== "all") params.seed_type = seedType;
    if (kind !== "all") params.kind = kind;
    if (nativeOnly) params.is_native = true;
    if (rareOnly) params.is_rare = true;
    if (q.trim()) params.q = q.trim();
    api.get("/listings", { params })
      .then((r) => setListings(r.data))
      .catch(() => setListings([]))
      .finally(() => setLoading(false));
  }, [seedType, kind, nativeOnly, rareOnly, q]);

  return (
    <div className="pt-6">
      <div className="mb-6">
        <div className="text-xs uppercase tracking-[0.25em] font-bold text-[#C05A3C] mb-2">Seed feed</div>
        <h1 className="font-heading text-4xl md:text-5xl text-[#1E3F20] font-semibold">Available seeds</h1>
      </div>

      {/* Search */}
      <div className="mb-5">
        <Input
          data-testid="feed-search-input"
          placeholder="Search seed name, variety, or description…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="h-12 rounded-xl bg-[#F2EBE3] border-[#E1D8CD] text-[#1A1C1A] placeholder:text-[#5C665C]/70 focus-visible:ring-[#1E3F20]/40"
        />
      </div>

      {/* Filters */}
      <div className="mb-8 space-y-3">
        <div className="flex items-center gap-2 text-xs uppercase tracking-widest font-bold text-[#5C665C]">
          <Filter size={12} /> Type
        </div>
        <div className="flex flex-wrap gap-2">
          {TYPES.map((t) => (
            <button
              key={t}
              onClick={() => setSeedType(t)}
              data-testid={`filter-type-${t}`}
              className={`px-4 py-1.5 rounded-full text-sm capitalize transition-all ${
                seedType === t
                  ? "bg-[#1E3F20] text-[#F9F6F0] border border-[#1E3F20]"
                  : "bg-[#F9F6F0] text-[#3A5A40] border border-[#E1D8CD] hover:border-[#3A5A40]"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 pt-2">
          {KINDS.map((k) => (
            <button
              key={k}
              onClick={() => setKind(k)}
              data-testid={`filter-kind-${k}`}
              className={`px-3 py-1 rounded-full text-xs uppercase tracking-wider font-bold transition-all ${
                kind === k
                  ? "bg-[#C05A3C] text-[#F9F6F0]"
                  : "bg-transparent text-[#5C665C] border border-[#E1D8CD] hover:border-[#C05A3C]"
              }`}
            >
              {k}
            </button>
          ))}
          <button
            onClick={() => setNativeOnly((v) => !v)}
            data-testid="filter-native"
            className={`px-3 py-1 rounded-full text-xs uppercase tracking-wider font-bold transition-all ${
              nativeOnly ? "bg-[#3A5A40] text-[#F9F6F0]" : "bg-transparent text-[#5C665C] border border-[#E1D8CD] hover:border-[#3A5A40]"
            }`}
          >
            Native
          </button>
          <button
            onClick={() => setRareOnly((v) => !v)}
            data-testid="filter-rare"
            className={`px-3 py-1 rounded-full text-xs uppercase tracking-wider font-bold transition-all ${
              rareOnly ? "bg-[#C05A3C] text-[#F9F6F0]" : "bg-transparent text-[#5C665C] border border-[#E1D8CD] hover:border-[#C05A3C]"
            }`}
          >
            Rare
          </button>
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="text-[#5C665C] py-20 text-center">Loading seeds…</div>
      ) : listings.length === 0 ? (
        <div className="border border-dashed border-[#E1D8CD] rounded-3xl p-16 text-center">
          <Sprout size={40} className="text-[#3A5A40] mx-auto mb-4" />
          <div className="font-heading text-xl text-[#1E3F20]">No seeds match your filters yet.</div>
          <div className="text-sm text-[#5C665C] mt-2">Be the first to share — plant the seed bank.</div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5" data-testid="feed-grid">
          {listings.map((l) => <SeedCard key={l.id} listing={l} />)}
        </div>
      )}
    </div>
  );
}
