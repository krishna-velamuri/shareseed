import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { api, fileUrl } from "../lib/api";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { Label } from "../components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "../components/ui/select";
import { Switch } from "../components/ui/switch";
import { Upload, Sprout, ArrowLeft } from "lucide-react";

const TYPES = ["vegetable", "flower", "fruit", "herb", "grain", "other"];
const KINDS = [
  { value: "donate", label: "Donate — Free giveaway" },
  { value: "share", label: "Swap — Trade with another gardener" },
  { value: "sell", label: "Sell — Priced packet" },
];

export default function CreateListing() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    kind: "donate",
    seed_type: "vegetable",
    seed_name: "",
    variety: "",
    quantity: "",
    price: "",
    is_native: false,
    is_rare: false,
    location: "",
    description: "",
    image_path: "",
  });
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const upload = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const r = await api.post("/upload", fd, { headers: { "Content-Type": "multipart/form-data" } });
      set("image_path", r.data.path);
      toast.success("Image uploaded");
    } catch (e) {
      toast.error(e.response?.data?.detail || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const submit = async () => {
    if (!form.seed_name.trim()) return toast.error("Seed name is required");
    if (!form.location.trim()) return toast.error("Location is required");
    setSubmitting(true);
    try {
      const payload = { ...form };
      payload.price = form.kind === "sell" && form.price ? parseFloat(form.price) : null;
      const r = await api.post("/listings", payload);
      toast.success("Seed listing published!");
      navigate(`/listings/${r.data.id}`);
    } catch (e) {
      toast.error(e.response?.data?.detail || "Failed to publish");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pt-6 max-w-2xl mx-auto">
      <button onClick={() => navigate(-1)} className="text-[#5C665C] hover:text-[#1E3F20] mb-4 flex items-center gap-1 text-sm" data-testid="cl-back">
        <ArrowLeft size={16} /> Back
      </button>
      <div className="text-xs uppercase tracking-[0.25em] font-bold text-[#C05A3C] mb-2">Share seeds</div>
      <h1 className="font-heading text-4xl text-[#1E3F20] font-semibold mb-8">Add a new listing</h1>

      <div className="space-y-6">
        {/* Image */}
        <div>
          <Label className="text-[#3A5A40] font-medium mb-2 block">Seed photo (optional)</Label>
          <label className="cursor-pointer group flex flex-col items-center justify-center h-52 rounded-2xl border-2 border-dashed border-[#E1D8CD] hover:border-[#3A5A40] bg-[#F2EBE3] transition-all overflow-hidden" data-testid="cl-image-drop">
            {form.image_path ? (
              <img src={fileUrl(form.image_path)} alt="preview" className="w-full h-full object-cover" />
            ) : (
              <div className="text-center">
                {uploading ? (
                  <div className="text-[#3A5A40]">Uploading…</div>
                ) : (
                  <>
                    <Upload className="mx-auto text-[#3A5A40] mb-2" />
                    <div className="text-sm text-[#3A5A40] font-medium">Tap to upload seed photo</div>
                    <div className="text-xs text-[#5C665C] mt-1">JPG / PNG · up to 8MB</div>
                  </>
                )}
              </div>
            )}
            <input type="file" accept="image/*" className="hidden" data-testid="cl-image-input" onChange={(e) => upload(e.target.files?.[0])} />
          </label>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <Label className="text-[#3A5A40] font-medium mb-2 block">Listing type</Label>
            <Select value={form.kind} onValueChange={(v) => set("kind", v)}>
              <SelectTrigger data-testid="cl-kind-select" className="h-12 rounded-xl bg-[#F9F6F0] border-[#E1D8CD]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {KINDS.map((k) => <SelectItem key={k.value} value={k.value}>{k.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-[#3A5A40] font-medium mb-2 block">Seed category</Label>
            <Select value={form.seed_type} onValueChange={(v) => set("seed_type", v)}>
              <SelectTrigger data-testid="cl-seedtype-select" className="h-12 rounded-xl bg-[#F9F6F0] border-[#E1D8CD]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TYPES.map((t) => <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <Label className="text-[#3A5A40] font-medium mb-2 block">Seed name *</Label>
            <Input
              data-testid="cl-name-input"
              placeholder="e.g. Tomato"
              value={form.seed_name}
              onChange={(e) => set("seed_name", e.target.value)}
              className="h-12 rounded-xl bg-[#F9F6F0] border-[#E1D8CD]"
            />
          </div>
          <div>
            <Label className="text-[#3A5A40] font-medium mb-2 block">Variety</Label>
            <Input
              data-testid="cl-variety-input"
              placeholder="e.g. Naati / Country tomato"
              value={form.variety}
              onChange={(e) => set("variety", e.target.value)}
              className="h-12 rounded-xl bg-[#F9F6F0] border-[#E1D8CD]"
            />
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <Label className="text-[#3A5A40] font-medium mb-2 block">Quantity</Label>
            <Input
              data-testid="cl-quantity-input"
              placeholder="e.g. 50 seeds / 10g"
              value={form.quantity}
              onChange={(e) => set("quantity", e.target.value)}
              className="h-12 rounded-xl bg-[#F9F6F0] border-[#E1D8CD]"
            />
          </div>
          <div>
            <Label className="text-[#3A5A40] font-medium mb-2 block">Location *</Label>
            <Input
              data-testid="cl-location-input"
              placeholder="e.g. Bangalore, Karnataka"
              value={form.location}
              onChange={(e) => set("location", e.target.value)}
              className="h-12 rounded-xl bg-[#F9F6F0] border-[#E1D8CD]"
            />
          </div>
        </div>

        {form.kind === "sell" && (
          <div>
            <Label className="text-[#3A5A40] font-medium mb-2 block">Price (₹)</Label>
            <Input
              data-testid="cl-price-input"
              type="number"
              placeholder="0.00"
              value={form.price}
              onChange={(e) => set("price", e.target.value)}
              className="h-12 rounded-xl bg-[#F9F6F0] border-[#E1D8CD]"
            />
          </div>
        )}

        <div>
          <Label className="text-[#3A5A40] font-medium mb-2 block">Description</Label>
          <Textarea
            data-testid="cl-desc-input"
            placeholder="Growing conditions, harvest year, story of the variety…"
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            className="min-h-[120px] rounded-xl bg-[#F9F6F0] border-[#E1D8CD]"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="flex items-center gap-3 p-4 rounded-xl border border-[#E1D8CD] bg-[#F9F6F0] cursor-pointer">
            <Switch data-testid="cl-native-switch" checked={form.is_native} onCheckedChange={(v) => set("is_native", v)} />
            <div>
              <div className="text-sm font-bold text-[#1E3F20] flex items-center gap-1"><Sprout size={14} /> Native variety</div>
              <div className="text-xs text-[#5C665C]">Indigenous / heirloom</div>
            </div>
          </label>
          <label className="flex items-center gap-3 p-4 rounded-xl border border-[#E1D8CD] bg-[#F9F6F0] cursor-pointer">
            <Switch data-testid="cl-rare-switch" checked={form.is_rare} onCheckedChange={(v) => set("is_rare", v)} />
            <div>
              <div className="text-sm font-bold text-[#1E3F20]">Rare / Endangered</div>
              <div className="text-xs text-[#5C665C]">Hard to find</div>
            </div>
          </label>
        </div>

        <Button
          data-testid="cl-submit-btn"
          onClick={submit}
          disabled={submitting}
          className="w-full h-12 rounded-full bg-[#1E3F20] hover:bg-[#12291a] text-[#F9F6F0]"
        >
          {submitting ? "Publishing…" : "Publish listing"}
        </Button>
      </div>
    </div>
  );
}
