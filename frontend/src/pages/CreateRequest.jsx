import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { api } from "../lib/api";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { Label } from "../components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { ArrowLeft } from "lucide-react";

const TYPES = ["vegetable", "flower", "fruit", "herb", "grain", "other"];

export default function CreateRequest() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    seed_type: "vegetable",
    seed_name: "",
    variety: "",
    quantity_needed: "",
    location: "",
    description: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    if (!form.seed_name.trim()) return toast.error("Seed name required");
    setSubmitting(true);
    try {
      const r = await api.post("/requests", form);
      toast.success("Request posted");
      navigate(`/requests/${r.data.id}`);
    } catch (e) {
      toast.error(e.response?.data?.detail || "Failed to post");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pt-6 max-w-xl mx-auto">
      <button onClick={() => navigate(-1)} className="text-[#5C665C] hover:text-[#1E3F20] mb-4 flex items-center gap-1 text-sm" data-testid="cr-back">
        <ArrowLeft size={16} /> Back
      </button>
      <div className="text-xs uppercase tracking-[0.25em] font-bold text-[#C05A3C] mb-2">Ask the community</div>
      <h1 className="font-heading text-4xl text-[#1E3F20] font-semibold mb-8">Request a seed</h1>

      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label className="mb-2 block text-[#3A5A40]">Category</Label>
            <Select value={form.seed_type} onValueChange={(v) => set("seed_type", v)}>
              <SelectTrigger data-testid="cr-type-select" className="h-12 rounded-xl bg-[#F9F6F0] border-[#E1D8CD]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {TYPES.map((t) => <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="mb-2 block text-[#3A5A40]">Quantity needed</Label>
            <Input data-testid="cr-qty-input" value={form.quantity_needed} onChange={(e) => set("quantity_needed", e.target.value)} placeholder="10 seeds / 5g" className="h-12 rounded-xl bg-[#F9F6F0] border-[#E1D8CD]" />
          </div>
        </div>

        <div>
          <Label className="mb-2 block text-[#3A5A40]">Seed name *</Label>
          <Input data-testid="cr-name-input" value={form.seed_name} onChange={(e) => set("seed_name", e.target.value)} placeholder="e.g. Kashmiri chilli" className="h-12 rounded-xl bg-[#F9F6F0] border-[#E1D8CD]" />
        </div>

        <div>
          <Label className="mb-2 block text-[#3A5A40]">Variety</Label>
          <Input data-testid="cr-variety-input" value={form.variety} onChange={(e) => set("variety", e.target.value)} placeholder="Optional" className="h-12 rounded-xl bg-[#F9F6F0] border-[#E1D8CD]" />
        </div>

        <div>
          <Label className="mb-2 block text-[#3A5A40]">Your location</Label>
          <Input data-testid="cr-location-input" value={form.location} onChange={(e) => set("location", e.target.value)} placeholder="City, State" className="h-12 rounded-xl bg-[#F9F6F0] border-[#E1D8CD]" />
        </div>

        <div>
          <Label className="mb-2 block text-[#3A5A40]">Why do you need it?</Label>
          <Textarea data-testid="cr-desc-input" value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="Tell donors your story…" className="min-h-[100px] rounded-xl bg-[#F9F6F0] border-[#E1D8CD]" />
        </div>

        <Button data-testid="cr-submit-btn" onClick={submit} disabled={submitting} className="w-full h-12 rounded-full bg-[#C05A3C] hover:bg-[#A24C31] text-[#F9F6F0]">
          {submitting ? "Posting…" : "Post request"}
        </Button>
      </div>
    </div>
  );
}
