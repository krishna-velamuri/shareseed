import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "../lib/api";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Copy, Heart, Smartphone } from "lucide-react";

export default function Donate() {
  const [info, setInfo] = useState({ upi_id: "9071315222@upi", phone: "9071315222", payee_name: "ShareSeed" });
  const [amount, setAmount] = useState("500");

  useEffect(() => {
    api.get("/donation-info").then((r) => setInfo(r.data)).catch(() => {});
  }, []);

  const upiLink = `upi://pay?pa=${encodeURIComponent(info.upi_id)}&pn=${encodeURIComponent(info.payee_name)}&am=${encodeURIComponent(amount || "")}&cu=INR&tn=${encodeURIComponent("Support ShareSeed seed bank")}`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=280x280&margin=0&data=${encodeURIComponent(upiLink)}`;

  const copy = (text) => {
    navigator.clipboard.writeText(text);
    toast.success("Copied");
  };

  const chips = ["100", "250", "500", "1000", "2500"];

  return (
    <div className="pt-6 max-w-2xl mx-auto">
      <div className="text-xs uppercase tracking-[0.25em] font-bold text-[#C05A3C] mb-2 flex items-center gap-2">
        <Heart size={12} /> Support us
      </div>
      <h1 className="font-heading text-4xl md:text-5xl text-[#1E3F20] font-semibold leading-tight mb-3">
        Fund the seed bank
      </h1>
      <p className="text-[#5C665C] mb-8">
        Your donation buys seed packets, cold storage, and helps us reach farmers preserving rare crops. Every rupee is a seed for tomorrow.
      </p>

      <div className="rounded-3xl bg-[#F2EBE3] border border-[#E1D8CD] p-6 md:p-8">
        <div className="grid md:grid-cols-2 gap-8 items-center">
          <div className="flex flex-col items-center">
            <div className="p-4 rounded-2xl bg-[#F9F6F0] border border-[#E1D8CD] mb-3">
              <img src={qrUrl} alt="UPI QR code" className="w-48 h-48 md:w-56 md:h-56" data-testid="donate-qr" />
            </div>
            <div className="text-xs uppercase tracking-widest text-[#5C665C] font-bold">Scan with any UPI app</div>
          </div>

          <div>
            <label className="text-xs uppercase tracking-widest text-[#5C665C] font-bold mb-2 block">Amount (₹)</label>
            <Input
              type="number"
              data-testid="donate-amount-input"
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))}
              className="h-14 text-2xl font-heading font-semibold rounded-xl bg-[#F9F6F0] border-[#E1D8CD] mb-3"
            />
            <div className="flex flex-wrap gap-2 mb-6">
              {chips.map((a) => (
                <button
                  key={a}
                  onClick={() => setAmount(a)}
                  data-testid={`donate-chip-${a}`}
                  className={`px-3 py-1 rounded-full text-sm border ${
                    amount === a ? "bg-[#C05A3C] text-[#F9F6F0] border-[#C05A3C]" : "border-[#E1D8CD] text-[#3A5A40] hover:border-[#C05A3C]"
                  }`}
                >
                  ₹{a}
                </button>
              ))}
            </div>

            <a href={upiLink} data-testid="donate-upi-button">
              <Button className="w-full h-12 rounded-full bg-[#C05A3C] hover:bg-[#A24C31] text-[#F9F6F0] gap-2">
                <Smartphone size={16} /> Pay ₹{amount || "0"} via UPI
              </Button>
            </a>
            <div className="text-xs text-[#5C665C] mt-2 text-center">Works with GPay, PhonePe, Paytm, BHIM</div>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-[#E1D8CD] grid sm:grid-cols-2 gap-3">
          <button
            onClick={() => copy(info.upi_id)}
            data-testid="copy-upi-btn"
            className="text-left rounded-xl bg-[#F9F6F0] border border-[#E1D8CD] p-3 hover:border-[#3A5A40] transition-colors"
          >
            <div className="text-[10px] uppercase tracking-widest text-[#5C665C] font-bold mb-1 flex items-center gap-1">UPI ID <Copy size={10} /></div>
            <div className="font-mono text-[#1E3F20]">{info.upi_id}</div>
          </button>
          <button
            onClick={() => copy(info.phone)}
            data-testid="copy-phone-btn"
            className="text-left rounded-xl bg-[#F9F6F0] border border-[#E1D8CD] p-3 hover:border-[#3A5A40] transition-colors"
          >
            <div className="text-[10px] uppercase tracking-widest text-[#5C665C] font-bold mb-1 flex items-center gap-1">Phone <Copy size={10} /></div>
            <div className="font-mono text-[#1E3F20]">+91 {info.phone}</div>
          </button>
        </div>
      </div>

      <p className="text-xs text-[#5C665C] mt-6 text-center leading-relaxed">
        ShareSeed is a community project. Donations are voluntary and non-refundable. Thank you for keeping native varieties alive.
      </p>
    </div>
  );
}
