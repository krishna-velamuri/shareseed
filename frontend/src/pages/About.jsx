import { Link } from "react-router-dom";
import { Leaf, Sprout, Trophy, Heart, ShieldCheck } from "lucide-react";
import { Button } from "../components/ui/button";

const IMG = "https://images.unsplash.com/photo-1630441466350-d053acf63b22?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2Nzd8MHwxfHNlYXJjaHwyfHxjb21tdW5pdHklMjBnYXJkZW4lMjBoYXJ2ZXN0aW5nfGVufDB8fHx8MTc4MzE0MzQwMHww&ixlib=rb-4.1.0&q=85";

export default function About() {
  return (
    <div className="pt-6 max-w-3xl mx-auto">
      <div className="text-xs uppercase tracking-[0.25em] font-bold text-[#C05A3C] mb-2">About</div>
      <h1 className="font-heading text-4xl md:text-5xl text-[#1E3F20] font-semibold leading-tight mb-4">
        Protecting seeds is protecting culture.
      </h1>
      <p className="text-lg text-[#5C665C] leading-relaxed mb-8">
        ShareSeed is a peer-to-peer seed exchange for gardeners, farmers, and preservationists. We believe every backyard, balcony and terrace is a potential seed bank — and every seed is a small act of resistance against monoculture.
      </p>

      <div className="rounded-3xl overflow-hidden border border-[#E1D8CD] mb-10">
        <img src={IMG} alt="Community garden" className="w-full h-64 object-cover" />
      </div>

      <div className="grid md:grid-cols-2 gap-4 mb-10">
        {[
          { icon: Leaf, t: "Native First", d: "We highlight native and heirloom varieties — plants adapted to local soil and climate over generations." },
          { icon: Sprout, t: "Free to Share", d: "Donate, swap, or sell. Most seeds on ShareSeed are shared freely between neighbors and strangers." },
          { icon: Trophy, t: "Recognize Keepers", d: "The top 10 contributors each month are celebrated. Native and rare varieties earn bonus points." },
          { icon: ShieldCheck, t: "Community Trust", d: "OTP-based sign-ups. Direct contact between donors and requesters. No middlemen, no ads." },
        ].map((c) => (
          <div key={c.t} className="bg-[#F2EBE3] border border-[#E1D8CD] rounded-2xl p-5">
            <c.icon size={22} className="text-[#C05A3C] mb-3" />
            <div className="font-heading text-xl text-[#1E3F20] font-medium mb-1">{c.t}</div>
            <div className="text-sm text-[#5C665C] leading-relaxed">{c.d}</div>
          </div>
        ))}
      </div>

      <div className="rounded-3xl bg-[#1E3F20] text-[#F9F6F0] p-8 text-center">
        <Heart size={28} className="text-[#C05A3C] mx-auto mb-4" />
        <h2 className="font-heading text-2xl md:text-3xl mb-2">Keep this seed bank alive</h2>
        <p className="text-[#F2EBE3]/90 max-w-md mx-auto mb-5">Your UPI donation covers packets, cold storage, and outreach to endangered-variety keepers.</p>
        <Link to="/donate">
          <Button data-testid="about-donate-btn" className="rounded-full bg-[#C05A3C] hover:bg-[#A24C31] text-[#F9F6F0] h-12 px-6">Donate via UPI</Button>
        </Link>
      </div>
    </div>
  );
}
