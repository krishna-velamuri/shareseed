import { Link } from "react-router-dom";
import { Sprout, Leaf, Heart, Trophy, ArrowRight, Users, Package } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { Button } from "../components/ui/button";

const HERO_IMG = "https://images.unsplash.com/photo-1759334640357-9bb4c019c7af?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NTYxOTB8MHwxfHNlYXJjaHwyfHxoZWlybG9vbSUyMHNlZWRzJTIwY2xvc2UlMjB1cHxlbnwwfHx8fDE3ODMxNDM0MDB8MA&ixlib=rb-4.1.0&q=85";
const HANDS_IMG = "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzZ8MHwxfHNlYXJjaHwxfHxoYW5kcyUyMGhvbGRpbmclMjBzb2lsJTIwc2VlZGxpbmd8ZW58MHx8fHwxNzgzMTQzNDAwfDA&ixlib=rb-4.1.0&q=85";
const COMMUNITY_IMG = "https://images.unsplash.com/photo-1630441466350-d053acf63b22?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2Nzd8MHwxfHNlYXJjaHwyfHxjb21tdW5pdHklMjBnYXJkZW4lMjBoYXJ2ZXN0aW5nfGVufDB8fHx8MTc4MzE0MzQwMHww&ixlib=rb-4.1.0&q=85";

export default function Landing() {
  const [stats, setStats] = useState(null);
  useEffect(() => {
    api.get("/stats").then((r) => setStats(r.data)).catch(() => {});
  }, []);

  return (
    <div className="pt-6 md:pt-10">
      {/* HERO */}
      <section className="grid md:grid-cols-2 gap-8 md:gap-14 items-center mb-16 md:mb-24">
        <div>
          <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.25em] font-bold text-[#C05A3C] mb-6">
            <Leaf size={14} /> Native · Heirloom · Endangered
          </div>
          <h1 className="font-heading text-4xl sm:text-5xl lg:text-6xl leading-[1.05] tracking-tight text-[#1E3F20] font-semibold mb-6">
            A living seed bank,<br />
            <span className="italic text-[#C05A3C]">grown by hand.</span>
          </h1>
          <p className="text-lg text-[#5C665C] leading-relaxed max-w-lg mb-8">
            Share, donate and request seeds with a community protecting native varieties. Preserve what supermarkets forgot. Grow what your grandparents knew.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link to="/feed">
              <Button data-testid="hero-browse-btn" className="rounded-full h-12 px-6 bg-[#1E3F20] hover:bg-[#12291a] text-[#F9F6F0] gap-2">
                Browse seeds <ArrowRight size={16} />
              </Button>
            </Link>
            <Link to="/create/listing">
              <Button data-testid="hero-share-btn" variant="outline" className="rounded-full h-12 px-6 border-[#1E3F20] text-[#1E3F20] hover:bg-[#F2EBE3] gap-2">
                <Sprout size={16} /> Share your seeds
              </Button>
            </Link>
          </div>
        </div>
        <div className="relative">
          <div className="aspect-[4/5] rounded-3xl overflow-hidden border border-[#E1D8CD]">
            <img src={HERO_IMG} alt="Heirloom seeds" className="w-full h-full object-cover" />
          </div>
          <div className="absolute -bottom-6 -left-4 md:-left-8 bg-[#F9F6F0] border border-[#E1D8CD] rounded-2xl px-5 py-4 shadow-sm">
            <div className="text-xs uppercase tracking-widest text-[#5C665C] font-bold">Seeds Shared</div>
            <div className="font-heading text-3xl text-[#1E3F20] font-semibold">
              {stats?.total_listings ?? "—"}
            </div>
          </div>
        </div>
      </section>

      {/* STATS */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-20">
        {[
          { label: "Seed Keepers", value: stats?.total_users, icon: Users },
          { label: "Native Varieties", value: stats?.total_native, icon: Leaf },
          { label: "Rare Seeds", value: stats?.total_rare, icon: Sprout },
          { label: "Open Requests", value: stats?.total_requests, icon: Package },
        ].map((s) => (
          <div key={s.label} className="bg-[#F2EBE3] border border-[#E1D8CD] rounded-2xl p-5">
            <s.icon size={20} className="text-[#C05A3C] mb-3" />
            <div className="font-heading text-3xl text-[#1E3F20] font-semibold">{s.value ?? "—"}</div>
            <div className="text-xs uppercase tracking-widest text-[#5C665C] font-bold mt-1">{s.label}</div>
          </div>
        ))}
      </section>

      {/* MISSION */}
      <section className="grid md:grid-cols-2 gap-8 md:gap-14 items-center mb-20">
        <div className="aspect-[4/3] rounded-3xl overflow-hidden border border-[#E1D8CD] order-2 md:order-1">
          <img src={HANDS_IMG} alt="Hands planting seed" className="w-full h-full object-cover" />
        </div>
        <div className="order-1 md:order-2">
          <div className="text-xs uppercase tracking-[0.25em] font-bold text-[#C05A3C] mb-4">Our mission</div>
          <h2 className="font-heading text-3xl md:text-4xl text-[#1E3F20] font-semibold mb-5 leading-tight">
            Every seed carries a story worth planting.
          </h2>
          <p className="text-[#5C665C] leading-relaxed mb-4">
            ShareSeed is a grassroots seed bank. We connect gardeners, farmers and seed-savers across regions to swap heirloom, native, and endangered varieties — freely.
          </p>
          <ul className="space-y-2 text-[#3A5A40]">
            <li className="flex items-start gap-2"><Leaf size={16} className="mt-1 text-[#C05A3C]" /> Preserve native crop diversity</li>
            <li className="flex items-start gap-2"><Sprout size={16} className="mt-1 text-[#C05A3C]" /> Give seeds a second life through sharing</li>
            <li className="flex items-start gap-2"><Trophy size={16} className="mt-1 text-[#C05A3C]" /> Celebrate top contributors every month</li>
          </ul>
        </div>
      </section>

      {/* HOW */}
      <section className="mb-20">
        <h2 className="font-heading text-3xl md:text-4xl text-[#1E3F20] font-semibold mb-8">How it works</h2>
        <div className="grid md:grid-cols-3 gap-4">
          {[
            { n: "01", t: "Share or Request", d: "Post seeds you want to give away or ask for varieties you're searching for." },
            { n: "02", t: "Connect Locally", d: "Reach donors and requestors directly. Meet up, mail packets, or trade at meetups." },
            { n: "03", t: "Grow & Return", d: "Cultivate, save seeds next season, and share again. That's how a seed bank grows." },
          ].map((s) => (
            <div key={s.n} className="bg-[#F2EBE3] border border-[#E1D8CD] rounded-2xl p-6">
              <div className="font-heading text-5xl text-[#C05A3C] font-semibold mb-3">{s.n}</div>
              <div className="font-heading text-xl text-[#1E3F20] font-medium mb-2">{s.t}</div>
              <div className="text-sm text-[#5C665C] leading-relaxed">{s.d}</div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mb-10">
        <div className="relative rounded-3xl overflow-hidden border border-[#E1D8CD]">
          <img src={COMMUNITY_IMG} alt="Community garden" className="w-full h-64 md:h-80 object-cover" />
          <div className="absolute inset-0 bg-[#1E3F20]/60 flex flex-col items-center justify-center p-6 text-center">
            <h3 className="font-heading text-3xl md:text-4xl text-[#F9F6F0] font-semibold mb-3 max-w-xl">
              Support the ShareSeed seed bank
            </h3>
            <p className="text-[#F2EBE3] mb-6 max-w-md">Every donation buys packets, storage, and helps us reach farmers preserving rare crops.</p>
            <Link to="/donate">
              <Button data-testid="cta-donate-btn" className="rounded-full h-12 px-6 bg-[#C05A3C] hover:bg-[#A24C31] text-[#F9F6F0] gap-2">
                <Heart size={16} /> Donate via UPI
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
