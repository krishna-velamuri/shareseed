import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { toast } from "sonner";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { Button } from "../components/ui/button";
import { Textarea } from "../components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "../components/ui/dialog";
import Avatar from "../components/Avatar";
import Comments from "../components/Comments";
import { ArrowLeft, MapPin, MessageCircle, Package, Trash2, CheckCircle2 } from "lucide-react";

export default function RequestDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [req, setReq] = useState(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    api.get(`/requests/${id}`).then((r) => setReq(r.data)).catch(() => setReq(null)).finally(() => setLoading(false));
  }, [id]);

  const send = async () => {
    if (!user) { navigate("/auth"); return; }
    if (!msg.trim()) return toast.error("Write a message");
    setSending(true);
    try {
      await api.post("/messages", { request_id: id, message: msg });
      toast.success("Sent — the requester will get in touch");
      setMsg(""); setOpen(false);
    } catch (e) { toast.error(e.response?.data?.detail || "Failed"); }
    finally { setSending(false); }
  };

  const fulfill = async () => {
    await api.patch(`/requests/${id}/fulfill`);
    toast.success("Marked fulfilled");
    const r = await api.get(`/requests/${id}`); setReq(r.data);
  };
  const del = async () => {
    if (!confirm("Delete this request?")) return;
    await api.delete(`/requests/${id}`);
    navigate("/requests");
  };

  if (loading) return <div className="pt-10 text-[#5C665C]">Loading…</div>;
  if (!req) return <div className="pt-10 text-[#5C665C]">Request not found.</div>;

  const u = req.user || {};
  const isMine = user?.id === req.user_id;

  return (
    <div className="pt-6 max-w-2xl mx-auto">
      <button onClick={() => navigate(-1)} className="text-[#5C665C] hover:text-[#1E3F20] mb-4 flex items-center gap-1 text-sm" data-testid="rd-back">
        <ArrowLeft size={16} /> Back
      </button>

      <span className="inline-block text-[10px] uppercase tracking-wider font-bold px-2 py-1 rounded-md bg-[#C05A3C] text-[#F9F6F0] mb-4">Wanted</span>
      <div className="text-xs uppercase tracking-widest text-[#5C665C] font-bold mb-1">{req.seed_type}</div>
      <h1 className="font-heading text-4xl md:text-5xl text-[#1E3F20] font-semibold leading-tight mb-2">{req.seed_name}</h1>
      {req.variety && <div className="text-lg text-[#3A5A40] italic mb-4">{req.variety}</div>}

      <div className="flex flex-wrap gap-4 text-sm text-[#5C665C] mb-6">
        {req.location && <div className="flex items-center gap-1"><MapPin size={14} /> {req.location}</div>}
        {req.quantity_needed && <div className="flex items-center gap-1"><Package size={14} /> {req.quantity_needed}</div>}
        {req.status === "fulfilled" && <div className="text-[#3A5A40] font-bold">✓ Fulfilled</div>}
      </div>

      {req.description && <p className="text-[#3A5A40] leading-relaxed whitespace-pre-wrap mb-6">{req.description}</p>}

      <div className="rounded-2xl bg-[#F2EBE3] border border-[#E1D8CD] p-5 mb-6">
        <div className="text-xs uppercase tracking-widest text-[#5C665C] font-bold mb-3">Requested by</div>
        <Link to={`/users/${req.user_id}`} className="flex items-center gap-3" data-testid="rd-user-link">
          <Avatar user={u} size={48} />
          <div>
            <div className="font-heading text-lg text-[#1E3F20]">{u.name || "Seeker"}</div>
            {u.place && <div className="text-xs text-[#5C665C] flex items-center gap-1"><MapPin size={11} /> {u.place}</div>}
          </div>
        </Link>
      </div>

      <div className="flex flex-wrap gap-3">
        {!isMine && req.status === "open" && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button data-testid="rd-offer-btn" className="rounded-full bg-[#1E3F20] hover:bg-[#12291a] text-[#F9F6F0] gap-2 h-12 px-6">
                <MessageCircle size={16} /> Offer seeds
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-[#F9F6F0]">
              <DialogHeader><DialogTitle className="font-heading text-2xl text-[#1E3F20]">Offer to {u.name || "requester"}</DialogTitle></DialogHeader>
              <Textarea data-testid="rd-msg-input" value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="I have this variety…" className="min-h-[120px] rounded-xl bg-[#F2EBE3] border-[#E1D8CD]" />
              <DialogFooter>
                <Button onClick={send} disabled={sending} data-testid="rd-send-btn" className="rounded-full bg-[#1E3F20] text-[#F9F6F0]">{sending ? "Sending…" : "Send"}</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
        {isMine && req.status !== "fulfilled" && (
          <Button variant="outline" onClick={fulfill} data-testid="rd-fulfill-btn" className="rounded-full border-[#3A5A40] text-[#3A5A40] gap-2"><CheckCircle2 size={16} /> Mark fulfilled</Button>
        )}
        {isMine && (
          <Button variant="outline" onClick={del} data-testid="rd-delete-btn" className="rounded-full border-[#C05A3C] text-[#C05A3C] gap-2"><Trash2 size={16} /> Delete</Button>
        )}
      </div>

      {/* Public comment thread */}
      <Comments kind="request" itemId={req.id} />
    </div>
  );
}
