import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { Inbox as InboxIcon, MessageCircle } from "lucide-react";

export default function Inbox() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    api.get("/messages/inbox").then((r) => setItems(r.data)).catch(() => setItems([])).finally(() => setLoading(false));
  }, []);

  return (
    <div className="pt-6 max-w-2xl mx-auto">
      <div className="text-xs uppercase tracking-[0.25em] font-bold text-[#C05A3C] mb-2 flex items-center gap-2"><InboxIcon size={12} /> Messages</div>
      <h1 className="font-heading text-4xl text-[#1E3F20] font-semibold mb-8">Inbox</h1>

      {loading ? (
        <div className="text-[#5C665C]">Loading…</div>
      ) : items.length === 0 ? (
        <div className="border border-dashed border-[#E1D8CD] rounded-2xl p-12 text-center">
          <MessageCircle size={36} className="text-[#3A5A40] mx-auto mb-4" />
          <div className="font-heading text-xl text-[#1E3F20]">No messages yet.</div>
          <div className="text-sm text-[#5C665C] mt-1">When someone contacts you about your seeds or requests, it will appear here.</div>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((m) => (
            <div key={m.id} data-testid={`msg-${m.id}`} className="bg-[#F2EBE3] border border-[#E1D8CD] rounded-2xl p-4">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-9 h-9 rounded-full bg-[#3A5A40] text-[#F9F6F0] flex items-center justify-center font-heading">
                  {(m.from_user?.name || "S").charAt(0).toUpperCase()}
                </div>
                <div>
                  <Link to={`/users/${m.from_user_id}`} className="font-heading text-[#1E3F20] hover:text-[#C05A3C]">
                    {m.from_user?.name || "Seed keeper"}
                  </Link>
                  <div className="text-xs text-[#5C665C]">
                    {m.from_user?.place}
                    {m.listing_id && <> · about <Link to={`/listings/${m.listing_id}`} className="underline hover:text-[#C05A3C]">a listing</Link></>}
                    {m.request_id && <> · about <Link to={`/requests/${m.request_id}`} className="underline hover:text-[#C05A3C]">a request</Link></>}
                  </div>
                </div>
              </div>
              <p className="text-[#3A5A40] whitespace-pre-wrap">{m.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
