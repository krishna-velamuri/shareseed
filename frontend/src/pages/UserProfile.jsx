import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../lib/api";
import SeedCard from "../components/SeedCard";
import { MapPin } from "lucide-react";

export default function UserProfile() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    api.get(`/users/${id}`).then((r) => setData(r.data)).catch(() => setData(null)).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="pt-10 text-[#5C665C]">Loading…</div>;
  if (!data) return <div className="pt-10 text-[#5C665C]">User not found.</div>;
  const u = data.user;

  return (
    <div className="pt-6 max-w-3xl mx-auto">
      <div className="flex items-center gap-4 mb-8">
        <div className="w-20 h-20 rounded-full bg-[#3A5A40] text-[#F9F6F0] flex items-center justify-center font-heading text-4xl">
          {(u.name || "S").charAt(0).toUpperCase()}
        </div>
        <div>
          <h1 className="font-heading text-3xl md:text-4xl text-[#1E3F20] font-semibold">{u.name || "Seed keeper"}</h1>
          {u.place && <div className="text-sm text-[#5C665C] flex items-center gap-1 mt-1"><MapPin size={12} /> {u.place}</div>}
          {u.bio && <p className="text-[#3A5A40] mt-3 max-w-md">{u.bio}</p>}
        </div>
      </div>

      <div className="mb-4">
        <div className="text-xs uppercase tracking-widest font-bold text-[#5C665C]">Listings ({data.listings.length})</div>
      </div>
      {data.listings.length === 0 ? (
        <div className="text-[#5C665C] mb-8 border border-dashed border-[#E1D8CD] rounded-2xl p-8 text-center">No listings yet.</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-10">
          {data.listings.map((l) => <SeedCard key={l.id} listing={{ ...l, user: u }} />)}
        </div>
      )}

      <div className="mb-4">
        <div className="text-xs uppercase tracking-widest font-bold text-[#5C665C]">Requests ({data.requests.length})</div>
      </div>
      {data.requests.length === 0 ? (
        <div className="text-[#5C665C] border border-dashed border-[#E1D8CD] rounded-2xl p-8 text-center">No open requests.</div>
      ) : (
        <div className="space-y-3">
          {data.requests.map((r) => (
            <div key={r.id} className="bg-[#F2EBE3] border border-[#E1D8CD] rounded-2xl p-4">
              <div className="font-heading text-lg text-[#1E3F20]">{r.seed_name}</div>
              <div className="text-sm text-[#3A5A40]">{r.variety}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
