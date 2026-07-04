import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { Label } from "../components/ui/label";
import Avatar from "../components/Avatar";
import SeedCard from "../components/SeedCard";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../components/ui/tabs";
import { MapPin, Save, Camera } from "lucide-react";

export default function Profile() {
  const { user, refreshUser, logout } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", place: "", bio: "" });
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [listings, setListings] = useState([]);
  const [requests, setRequests] = useState([]);

  useEffect(() => {
    if (user) setForm({ name: user.name || "", place: user.place || "", bio: user.bio || "" });
    api.get("/my/listings").then((r) => setListings(r.data)).catch(() => {});
    api.get("/my/requests").then((r) => setRequests(r.data)).catch(() => {});
  }, [user]);

  const save = async () => {
    setSaving(true);
    try {
      await api.patch("/auth/me", form);
      await refreshUser();
      toast.success("Profile saved");
    } catch { toast.error("Save failed"); }
    finally { setSaving(false); }
  };

  const uploadAvatar = async (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("Choose an image file");
    setUploadingAvatar(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const r = await api.post("/upload", fd, { headers: { "Content-Type": "multipart/form-data" } });
      await api.patch("/auth/me", { avatar_url: r.data.path });
      await refreshUser();
      toast.success("Photo updated");
    } catch (e) {
      toast.error(e.response?.data?.detail || "Upload failed");
    } finally {
      setUploadingAvatar(false);
    }
  };

  if (!user) return null;

  return (
    <div className="pt-6 max-w-3xl mx-auto">
      <div className="flex items-center gap-4 mb-8">
        <label className="relative cursor-pointer group" data-testid="pf-avatar-label">
          <Avatar user={user} size={80} testId="pf-avatar" />
          <div className="absolute inset-0 rounded-full bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[#F9F6F0]">
            <Camera size={22} />
          </div>
          {uploadingAvatar && (
            <div className="absolute inset-0 rounded-full bg-black/50 flex items-center justify-center text-[#F9F6F0] text-xs">…</div>
          )}
          <input
            type="file"
            accept="image/*"
            className="hidden"
            data-testid="pf-avatar-input"
            onChange={(e) => uploadAvatar(e.target.files?.[0])}
          />
        </label>
        <div>
          <h1 className="font-heading text-3xl md:text-4xl text-[#1E3F20] font-semibold">{user.name || "Seed Keeper"}</h1>
          <div className="text-sm text-[#5C665C] font-mono">{user.mobile}</div>
          <div className="text-xs text-[#5C665C] mt-1">Tap avatar to change photo</div>
        </div>
      </div>

      <Tabs defaultValue="profile" className="mb-6">
        <TabsList className="bg-[#F2EBE3] border border-[#E1D8CD]">
          <TabsTrigger value="profile" data-testid="tab-profile">Profile</TabsTrigger>
          <TabsTrigger value="listings" data-testid="tab-listings">My Listings ({listings.length})</TabsTrigger>
          <TabsTrigger value="requests" data-testid="tab-requests">My Requests ({requests.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="pt-6 space-y-5">
          <div>
            <Label className="mb-2 block text-[#3A5A40]">Display name</Label>
            <Input data-testid="pf-name-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="h-12 rounded-xl bg-[#F9F6F0] border-[#E1D8CD]" />
          </div>
          <div>
            <Label className="mb-2 block text-[#3A5A40]">Place / City</Label>
            <Input data-testid="pf-place-input" value={form.place} onChange={(e) => setForm({ ...form, place: e.target.value })} placeholder="Bangalore, India" className="h-12 rounded-xl bg-[#F9F6F0] border-[#E1D8CD]" />
          </div>
          <div>
            <Label className="mb-2 block text-[#3A5A40]">Bio</Label>
            <Textarea data-testid="pf-bio-input" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} placeholder="Tell others about your garden and interests" className="min-h-[100px] rounded-xl bg-[#F9F6F0] border-[#E1D8CD]" />
          </div>
          <div className="flex gap-3">
            <Button data-testid="pf-save-btn" onClick={save} disabled={saving} className="rounded-full bg-[#1E3F20] text-[#F9F6F0] gap-2"><Save size={16} /> {saving ? "Saving…" : "Save"}</Button>
            <Button variant="outline" onClick={() => { logout(); navigate("/"); }} data-testid="pf-logout-btn" className="rounded-full border-[#C05A3C] text-[#C05A3C]">Sign out</Button>
          </div>
        </TabsContent>

        <TabsContent value="listings" className="pt-6">
          {listings.length === 0 ? (
            <div className="border border-dashed border-[#E1D8CD] rounded-2xl p-10 text-center text-[#5C665C]">
              You have not shared any seeds yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {listings.map((l) => <SeedCard key={l.id} listing={l} />)}
            </div>
          )}
        </TabsContent>

        <TabsContent value="requests" className="pt-6 space-y-3">
          {requests.length === 0 ? (
            <div className="border border-dashed border-[#E1D8CD] rounded-2xl p-10 text-center text-[#5C665C]">
              You have not requested any seeds yet.
            </div>
          ) : (
            requests.map((r) => (
              <div key={r.id} onClick={() => navigate(`/requests/${r.id}`)} data-testid={`my-req-${r.id}`} className="cursor-pointer bg-[#F2EBE3] border border-[#E1D8CD] rounded-2xl p-4 hover:border-[#C05A3C]">
                <div className="font-heading text-lg text-[#1E3F20]">{r.seed_name}</div>
                <div className="text-sm text-[#3A5A40]">{r.variety}</div>
                <div className="text-xs text-[#5C665C] mt-1 flex gap-3">
                  <span>{r.seed_type}</span>
                  {r.location && <span className="flex items-center gap-1"><MapPin size={11} />{r.location}</span>}
                  <span className={r.status === "fulfilled" ? "text-[#3A5A40] font-bold" : "text-[#C05A3C] font-bold"}>{r.status}</span>
                </div>
              </div>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
