import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
import Avatar from "./Avatar";
import { MessageSquare, Send, Trash2 } from "lucide-react";

function timeAgo(iso) {
  try {
    const d = new Date(iso);
    const diff = (Date.now() - d.getTime()) / 1000;
    if (diff < 60) return "just now";
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
    return d.toLocaleDateString();
  } catch { return ""; }
}

/**
 * Comments thread on a listing or request.
 * kind: "listing" | "request"
 * itemId: listing/request id
 */
export default function Comments({ kind, itemId }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const base = kind === "listing" ? `/listings/${itemId}/comments` : `/requests/${itemId}/comments`;
  const [comments, setComments] = useState([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);

  const load = () => {
    setLoading(true);
    api.get(base)
      .then((r) => setComments(r.data))
      .catch(() => setComments([]))
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [itemId]);

  const post = async () => {
    if (!user) { navigate("/auth"); return; }
    if (!text.trim()) return;
    setPosting(true);
    try {
      const r = await api.post(base, { text });
      setComments((c) => [...c, r.data]);
      setText("");
    } catch (e) {
      toast.error(e.response?.data?.detail || "Failed to post");
    } finally {
      setPosting(false);
    }
  };

  const remove = async (id) => {
    if (!confirm("Delete this comment?")) return;
    try {
      await api.delete(`/comments/${id}`);
      setComments((c) => c.filter((x) => x.id !== id));
    } catch { toast.error("Failed to delete"); }
  };

  return (
    <section className="mt-10 pt-8 border-t border-[#E1D8CD]" data-testid="comments-section">
      <div className="flex items-center gap-2 mb-5">
        <MessageSquare size={18} className="text-[#C05A3C]" />
        <h2 className="font-heading text-2xl md:text-3xl text-[#1E3F20] font-semibold">
          Discussion {comments.length > 0 && <span className="text-[#5C665C] text-lg">({comments.length})</span>}
        </h2>
      </div>

      {/* Composer */}
      <div className="bg-[#F2EBE3] border border-[#E1D8CD] rounded-2xl p-4 mb-6">
        {user ? (
          <div className="flex gap-3">
            <Avatar user={user} size={40} testId="comments-my-avatar" />
            <div className="flex-1">
              <Textarea
                data-testid="comment-input"
                placeholder="Ask a question, offer details, or share growing tips…"
                value={text}
                onChange={(e) => setText(e.target.value)}
                className="min-h-[80px] rounded-xl bg-[#F9F6F0] border-[#E1D8CD] resize-none"
              />
              <div className="flex justify-end mt-2">
                <Button
                  data-testid="comment-submit-btn"
                  onClick={post}
                  disabled={posting || !text.trim()}
                  size="sm"
                  className="rounded-full bg-[#1E3F20] hover:bg-[#12291a] text-[#F9F6F0] gap-2"
                >
                  <Send size={14} /> {posting ? "Posting…" : "Post"}
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-3">
            <div className="text-sm text-[#5C665C] mb-2">Sign in to join the discussion</div>
            <Button
              onClick={() => navigate("/auth")}
              data-testid="comments-signin-btn"
              size="sm"
              className="rounded-full bg-[#C05A3C] hover:bg-[#A24C31] text-[#F9F6F0]"
            >
              Sign in
            </Button>
          </div>
        )}
      </div>

      {/* Thread */}
      {loading ? (
        <div className="text-[#5C665C] text-sm">Loading comments…</div>
      ) : comments.length === 0 ? (
        <div className="text-center py-8 text-[#5C665C] text-sm border border-dashed border-[#E1D8CD] rounded-2xl">
          No comments yet. Be the first to start the conversation.
        </div>
      ) : (
        <div className="space-y-4" data-testid="comments-list">
          {comments.map((c) => {
            const mine = user?.id === c.user_id;
            return (
              <div key={c.id} data-testid={`comment-${c.id}`} className="flex gap-3">
                <Avatar user={c.user} size={38} />
                <div className="flex-1 bg-[#F9F6F0] border border-[#E1D8CD] rounded-2xl p-3">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-heading text-sm font-semibold text-[#1E3F20]">
                      {c.user?.name || "Seed keeper"}
                    </span>
                    {c.user?.place && (
                      <span className="text-xs text-[#5C665C]">· {c.user.place}</span>
                    )}
                    <span className="text-xs text-[#5C665C] ml-auto">{timeAgo(c.created_at)}</span>
                    {mine && (
                      <button
                        onClick={() => remove(c.id)}
                        data-testid={`comment-delete-${c.id}`}
                        className="text-[#C05A3C] hover:text-[#A24C31]"
                        title="Delete"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                  <p className="text-[#1A1C1A] text-sm whitespace-pre-wrap">{c.text}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
