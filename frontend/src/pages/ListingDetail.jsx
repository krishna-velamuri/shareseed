import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { toast } from "sonner";
import { api, fileUrl } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { Button } from "../components/ui/button";
import { Textarea } from "../components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "../components/ui/dialog";
import Avatar from "../components/Avatar";
import Comments from "../components/Comments";
import { ArrowLeft, MapPin, Sprout, Leaf, Sparkles, MessageCircle, Package, Trash2, CheckCircle2 } from "lucide-react";

const KIND_LABEL = { donate: "Donate", share: "Swap", sell: "For sale" };

export default function ListingDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [listing, setListing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    api.get(`/listings/${id}`).then((r) => setListing(r.data)).catch(() => setListing(null)).finally(() => setLoading(false));
  }, [id]);

  const send = async () => {
    if (!user) { navigate("/auth"); return; }
    if (!msg.trim()) return toast.error("Write a message");
    setSending(true);
    try {
      await api.post("/messages", { listing_id: id, message: msg });
      toast.success("Message sent to donor");
      setMsg("");
      setDialogOpen(false);
    } catch (e) {
      toast.error(e.response?.data?.detail || "Failed");
    } finally {
      setSending(false);
    }
  };

  const closeIt = async () => {
    await api.patch(`/listings/${id}/close`);
    toast.success("Listing marked as closed");
    const r = await api.get(`/listings/${id}`);
    setListing(r.data);
  };

  const deleteIt = async () => {
    if (!confirm("Delete this listing permanently?")) return;
    await api.delete(`/listings/${id}`);
    toast.success("Deleted");
    navigate("/feed");
  };

  if (loading) return <div className="pt-10 text-[#5C665C]">Loading…</div>;
  if (!listing) return <div className="pt-10 text-[#5C665C]">Listing not found.</div>;

  const u = listing.user || {};
  const isMine = user?.id === listing.user_id;

  return (
    <div className="pt-6 max-w-4xl mx-auto">
      <button onClick={() => navigate(-1)} className="text-[#5C665C] hover:text-[#1E3F20] mb-4 flex items-center gap-1 text-sm" data-testid="ld-back">
        <ArrowLeft size={16} /> Back
      </button>

      <div className="grid md:grid-cols-2 gap-6 md:gap-10">
        <div className="aspect-square rounded-3xl overflow-hidden border border-[#E1D8CD] bg-[#F2EBE3]">
          {listing.image_path ? (
            <img src={fileUrl(listing.image_path)} alt={listing.seed_name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-[#3A5A40]">
              <Sprout size={80} strokeWidth={1.2} />
            </div>
          )}
        </div>

        <div>
          <div className="flex flex-wrap gap-2 mb-3">
            <span className="text-[10px] uppercase tracking-wider font-bold px-2 py-1 rounded-md bg-[#3A5A40] text-[#F9F6F0]">{KIND_LABEL[listing.kind]}</span>
            <span className="text-[10px] uppercase tracking-widest text-[#5C665C] font-bold px-2 py-1 border border-[#E1D8CD] rounded-md">{listing.seed_type}</span>
            {listing.is_native && <span className="text-[10px] uppercase tracking-wider font-bold px-2 py-1 rounded-md bg-[#F9F6F0] text-[#C05A3C] border border-[#C05A3C]/30 flex items-center gap-1"><Leaf size={10} /> Native</span>}
            {listing.is_rare && <span className="text-[10px] uppercase tracking-wider font-bold px-2 py-1 rounded-md bg-[#C05A3C] text-[#F9F6F0] flex items-center gap-1"><Sparkles size={10} /> Rare</span>}
            {listing.status === "closed" && <span className="text-[10px] uppercase tracking-wider font-bold px-2 py-1 rounded-md bg-[#5C665C] text-[#F9F6F0]">Closed</span>}
          </div>

          <h1 className="font-heading text-4xl md:text-5xl text-[#1E3F20] font-semibold leading-tight mb-1">{listing.seed_name}</h1>
          {listing.variety && <div className="text-lg text-[#3A5A40] italic mb-4">{listing.variety}</div>}

          <div className="flex flex-wrap gap-4 text-sm text-[#5C665C] mb-6">
            {listing.location && <div className="flex items-center gap-1"><MapPin size={14} /> {listing.location}</div>}
            {listing.quantity && <div className="flex items-center gap-1"><Package size={14} /> {listing.quantity}</div>}
            {listing.kind === "sell" && listing.price != null && (
              <div className="font-heading text-lg text-[#C05A3C] font-semibold">₹{listing.price}</div>
            )}
          </div>

          {listing.description && (
            <p className="text-[#3A5A40] leading-relaxed whitespace-pre-wrap mb-6">{listing.description}</p>
          )}

          {/* Donor card */}
          <div className="rounded-2xl bg-[#F2EBE3] border border-[#E1D8CD] p-5 mb-6">
            <div className="text-xs uppercase tracking-widest text-[#5C665C] font-bold mb-3">Shared by</div>
            <Link to={`/users/${listing.user_id}`} className="flex items-center gap-3 hover:opacity-80" data-testid="ld-user-link">
              <Avatar user={u} size={48} />
              <div>
                <div className="font-heading text-lg text-[#1E3F20] font-medium">{u.name || "Seed keeper"}</div>
                {u.place && <div className="text-xs text-[#5C665C] flex items-center gap-1"><MapPin size={11} /> {u.place}</div>}
              </div>
            </Link>
          </div>

          <div className="flex flex-wrap gap-3">
            {!isMine && listing.status === "available" && (
              <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogTrigger asChild>
                  <Button data-testid="ld-contact-btn" className="rounded-full bg-[#C05A3C] hover:bg-[#A24C31] text-[#F9F6F0] gap-2 h-12 px-6">
                    <MessageCircle size={16} /> Contact donor
                  </Button>
                </DialogTrigger>
                <DialogContent className="bg-[#F9F6F0]">
                  <DialogHeader>
                    <DialogTitle className="font-heading text-2xl text-[#1E3F20]">Message {u.name || "donor"}</DialogTitle>
                  </DialogHeader>
                  <Textarea
                    data-testid="ld-message-input"
                    placeholder="Hi! I'd love to grow this variety…"
                    value={msg}
                    onChange={(e) => setMsg(e.target.value)}
                    className="min-h-[120px] rounded-xl bg-[#F2EBE3] border-[#E1D8CD]"
                  />
                  <DialogFooter>
                    <Button onClick={send} disabled={sending} data-testid="ld-send-btn" className="rounded-full bg-[#1E3F20] hover:bg-[#12291a] text-[#F9F6F0]">
                      {sending ? "Sending…" : "Send message"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
            {isMine && listing.status !== "closed" && (
              <Button variant="outline" onClick={closeIt} data-testid="ld-close-btn" className="rounded-full border-[#3A5A40] text-[#3A5A40] gap-2">
                <CheckCircle2 size={16} /> Mark closed
              </Button>
            )}
            {isMine && (
              <Button variant="outline" onClick={deleteIt} data-testid="ld-delete-btn" className="rounded-full border-[#C05A3C] text-[#C05A3C] gap-2">
                <Trash2 size={16} /> Delete
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Public comment thread */}
      <Comments kind="listing" itemId={listing.id} />
    </div>
  );
}
