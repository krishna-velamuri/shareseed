import { Link } from "react-router-dom";
import { MapPin, Sprout, Leaf, Sparkles, Package } from "lucide-react";
import { fileUrl } from "../lib/api";

const KIND_LABEL = { donate: "Donate", share: "Swap", sell: "For sale" };
const KIND_STYLE = {
  donate: "bg-[#3A5A40] text-[#F9F6F0]",
  share: "bg-[#1E3F20] text-[#F9F6F0]",
  sell: "bg-[#C05A3C] text-[#F9F6F0]",
};

export default function SeedCard({ listing }) {
  const u = listing.user || {};
  return (
    <Link
      to={`/listings/${listing.id}`}
      data-testid={`seed-card-${listing.id}`}
      className="group block bg-[#F2EBE3] border border-[#E1D8CD] rounded-2xl overflow-hidden hover:border-[#3A5A40] transition-all"
    >
      <div className="aspect-[4/3] bg-[#E1D8CD] relative overflow-hidden">
        {listing.image_path ? (
          <img
            src={fileUrl(listing.image_path)}
            alt={listing.seed_name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[#3A5A40]">
            <Sprout size={48} strokeWidth={1.5} />
          </div>
        )}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <span className={`text-[10px] uppercase tracking-wider font-bold px-2 py-1 rounded-md ${KIND_STYLE[listing.kind]}`}>
            {KIND_LABEL[listing.kind]}
          </span>
          {listing.is_native && (
            <span className="text-[10px] uppercase tracking-wider font-bold px-2 py-1 rounded-md bg-[#F9F6F0] text-[#C05A3C] border border-[#C05A3C]/30 flex items-center gap-1">
              <Leaf size={10} /> Native
            </span>
          )}
          {listing.is_rare && (
            <span className="text-[10px] uppercase tracking-wider font-bold px-2 py-1 rounded-md bg-[#C05A3C] text-[#F9F6F0] flex items-center gap-1">
              <Sparkles size={10} /> Rare
            </span>
          )}
        </div>
      </div>
      <div className="p-4">
        <div className="text-[10px] uppercase tracking-widest text-[#5C665C] font-bold mb-1">
          {listing.seed_type}
        </div>
        <h3 className="font-heading text-xl text-[#1E3F20] font-semibold leading-tight truncate">
          {listing.seed_name}
        </h3>
        {listing.variety && (
          <div className="text-sm text-[#3A5A40] italic mb-2 truncate">{listing.variety}</div>
        )}
        <div className="flex items-center gap-3 text-xs text-[#5C665C] mt-3">
          {listing.location && (
            <span className="flex items-center gap-1"><MapPin size={12} /> {listing.location}</span>
          )}
          {listing.quantity && (
            <span className="flex items-center gap-1"><Package size={12} /> {listing.quantity}</span>
          )}
        </div>
        <div className="mt-3 pt-3 border-t border-[#E1D8CD] flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-[#3A5A40] text-[#F9F6F0] text-xs flex items-center justify-center font-heading">
            {(u.name || "S").charAt(0).toUpperCase()}
          </div>
          <div className="text-xs text-[#3A5A40] truncate">
            {u.name || "Seed keeper"} {u.place && <span className="text-[#5C665C]">· {u.place}</span>}
          </div>
        </div>
      </div>
    </Link>
  );
}
