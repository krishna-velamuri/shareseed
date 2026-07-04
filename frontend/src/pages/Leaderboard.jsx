import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import Avatar from "../components/Avatar";
import { Trophy, Leaf, Sparkles, Crown } from "lucide-react";

function monthOptions() {
  const opts = [];
  const now = new Date();
  for (let i = 0; i < 6; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleString("default", { month: "long", year: "numeric" });
    opts.push({ key, label });
  }
  return opts;
}

export default function Leaderboard() {
  const opts = monthOptions();
  const [month, setMonth] = useState(opts[0].key);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.get(`/leaderboard`, { params: { month } })
      .then((r) => setData(r.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [month]);

  const rankBadge = (r) => {
    if (r === 1) return "bg-[#C05A3C] text-[#F9F6F0] border-[#C05A3C]";
    if (r === 2) return "bg-[#3A5A40] text-[#F9F6F0] border-[#3A5A40]";
    if (r === 3) return "bg-[#1E3F20] text-[#F9F6F0] border-[#1E3F20]";
    return "bg-[#F9F6F0] text-[#3A5A40] border-[#E1D8CD]";
  };

  return (
    <div className="pt-6 max-w-3xl mx-auto">
      <div className="text-xs uppercase tracking-[0.25em] font-bold text-[#C05A3C] mb-2 flex items-center gap-2">
        <Trophy size={12} /> Monthly leaderboard
      </div>
      <h1 className="font-heading text-4xl md:text-5xl text-[#1E3F20] font-semibold leading-tight mb-2">
        Top 10 seed keepers
      </h1>
      <p className="text-[#5C665C] mb-6">
        Ranked by contributions — native and rare varieties count double & triple.
      </p>

      <div className="flex flex-wrap gap-2 mb-8">
        {opts.map((o) => (
          <button
            key={o.key}
            onClick={() => setMonth(o.key)}
            data-testid={`lb-month-${o.key}`}
            className={`px-4 py-1.5 rounded-full text-sm ${
              month === o.key ? "bg-[#1E3F20] text-[#F9F6F0]" : "bg-[#F9F6F0] border border-[#E1D8CD] text-[#3A5A40] hover:border-[#3A5A40]"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-[#5C665C] text-center py-20">Loading leaderboard…</div>
      ) : !data || data.leaders.length === 0 ? (
        <div className="border border-dashed border-[#E1D8CD] rounded-3xl p-16 text-center">
          <Trophy size={40} className="text-[#3A5A40] mx-auto mb-4" />
          <div className="font-heading text-xl text-[#1E3F20]">No contributions this month yet.</div>
          <div className="text-sm text-[#5C665C] mt-2">Be the first — share a seed today.</div>
        </div>
      ) : (
        <div className="space-y-3" data-testid="leaderboard-list">
          {data.leaders.map((l) => {
            const isTop3 = l.rank <= 3;
            return (
              <Link
                key={l.user_id}
                to={`/users/${l.user_id}`}
                data-testid={`lb-row-${l.rank}`}
                className={`flex items-center gap-4 p-4 rounded-2xl transition-all border ${
                  isTop3
                    ? "bg-[#F9F6F0] border-[#C05A3C]/40 hover:border-[#C05A3C]"
                    : "bg-[#F2EBE3] border-[#E1D8CD] hover:border-[#3A5A40]"
                }`}
              >
                <div className="relative shrink-0">
                  <Avatar
                    user={l.user}
                    size={isTop3 ? 64 : 52}
                    testId={`lb-avatar-${l.rank}`}
                    className={isTop3 ? "ring-2 ring-offset-2 ring-offset-[#F9F6F0] ring-[#C05A3C]/60" : ""}
                  />
                  <div className={`absolute -bottom-1 -right-1 min-w-[24px] h-6 px-1.5 rounded-full border-2 border-[#F9F6F0] flex items-center justify-center font-heading text-xs font-bold ${rankBadge(l.rank)}`}>
                    {l.rank === 1 ? <Crown size={12} /> : l.rank}
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-heading text-lg text-[#1E3F20] font-medium truncate">
                    {l.user.name || "Seed keeper"}
                  </div>
                  {l.user.place && (
                    <div className="text-xs text-[#5C665C] truncate mb-1">{l.user.place}</div>
                  )}
                  <div className="text-xs text-[#5C665C] flex flex-wrap items-center gap-3">
                    <span>{l.total_listings} listing{l.total_listings !== 1 ? "s" : ""}</span>
                    {l.native_count > 0 && <span className="flex items-center gap-1 text-[#3A5A40]"><Leaf size={11} /> {l.native_count} native</span>}
                    {l.rare_count > 0 && <span className="flex items-center gap-1 text-[#C05A3C]"><Sparkles size={11} /> {l.rare_count} rare</span>}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-heading text-3xl text-[#C05A3C] font-semibold leading-none">{l.score}</div>
                  <div className="text-[10px] uppercase tracking-widest text-[#5C665C] font-bold mt-1">points</div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
