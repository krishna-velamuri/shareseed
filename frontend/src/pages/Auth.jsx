import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Sprout, ArrowRight, ArrowLeft } from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "../components/ui/input-otp";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";

export default function Auth() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [step, setStep] = useState("phone");
  const [countryCode, setCountryCode] = useState("+91");
  const [mobile, setMobile] = useState("");
  const [otp, setOtp] = useState("");
  const [devOtp, setDevOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [fullMobile, setFullMobile] = useState("");

  const requestOtp = async () => {
    if (!mobile || mobile.length < 6) return toast.error("Enter a valid mobile number");
    setLoading(true);
    try {
      const raw = `${countryCode}${mobile.replace(/\D/g, "")}`;
      const r = await api.post("/auth/request-otp", { mobile: raw });
      setFullMobile(r.data.mobile);
      setDevOtp(r.data.otp || "");
      setStep("otp");
      toast.success(`OTP sent to ${r.data.mobile}`);
    } catch (e) {
      toast.error(e.response?.data?.detail || "Failed to send OTP");
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async () => {
    if (otp.length !== 6) return toast.error("Enter 6-digit OTP");
    setLoading(true);
    try {
      const r = await api.post("/auth/verify-otp", { mobile: fullMobile, otp });
      login(r.data.token, r.data.user);
      toast.success(r.data.is_new_user ? "Welcome to ShareSeed!" : "Welcome back!");
      navigate(r.data.is_new_user ? "/profile" : "/feed");
    } catch (e) {
      toast.error(e.response?.data?.detail || "Invalid OTP");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F9F6F0] flex flex-col">
      <div className="p-6 flex items-center gap-2">
        <button onClick={() => navigate("/")} className="text-[#3A5A40] hover:text-[#1E3F20]" data-testid="auth-back-btn">
          <ArrowLeft size={20} />
        </button>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-[#1E3F20] text-[#F9F6F0] flex items-center justify-center">
            <Sprout size={16} />
          </div>
          <div className="font-heading text-xl text-[#1E3F20] font-semibold">ShareSeed</div>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center px-6">
        <div className="w-full max-w-md">
          {step === "phone" && (
            <div>
              <div className="text-xs uppercase tracking-[0.25em] font-bold text-[#C05A3C] mb-4">Sign in / Sign up</div>
              <h1 className="font-heading text-4xl md:text-5xl text-[#1E3F20] font-semibold leading-tight mb-3">
                Welcome, seed keeper.
              </h1>
              <p className="text-[#5C665C] mb-8">Enter your mobile number to continue. We'll send a 6-digit code.</p>

              <div className="flex gap-2 mb-6">
                <select
                  data-testid="auth-country-select"
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  className="h-12 rounded-xl border border-[#E1D8CD] bg-[#F9F6F0] px-3 text-[#1A1C1A] focus:ring-2 focus:ring-[#1E3F20]/40 focus:outline-none"
                >
                  <option value="+91">🇮🇳 +91</option>
                  <option value="+1">🇺🇸 +1</option>
                  <option value="+44">🇬🇧 +44</option>
                  <option value="+61">🇦🇺 +61</option>
                  <option value="+971">🇦🇪 +971</option>
                  <option value="+65">🇸🇬 +65</option>
                </select>
                <Input
                  data-testid="auth-mobile-input"
                  type="tel"
                  inputMode="numeric"
                  placeholder="Mobile number"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, ""))}
                  onKeyDown={(e) => e.key === "Enter" && requestOtp()}
                  className="h-12 rounded-xl bg-[#F9F6F0] border-[#E1D8CD] focus-visible:ring-[#1E3F20]/40"
                />
              </div>

              <Button
                data-testid="auth-send-otp-btn"
                onClick={requestOtp}
                disabled={loading}
                className="w-full h-12 rounded-full bg-[#1E3F20] hover:bg-[#12291a] text-[#F9F6F0] gap-2"
              >
                {loading ? "Sending…" : "Send OTP"} <ArrowRight size={16} />
              </Button>

              <p className="text-xs text-[#5C665C] mt-6 leading-relaxed">
                By continuing you agree to our community values: share generously, protect native varieties, be honest about seed provenance.
              </p>{/* */}
            </div>
          )}

          {step === "otp" && (
            <div>
              <div className="text-xs uppercase tracking-[0.25em] font-bold text-[#C05A3C] mb-4">Verify</div>
              <h1 className="font-heading text-4xl text-[#1E3F20] font-semibold mb-3">Enter the code</h1>
              <p className="text-[#5C665C] mb-2">Sent to <span className="font-mono text-[#1E3F20]">{fullMobile}</span></p>
              {devOtp && (
                <div data-testid="auth-dev-otp" className="mb-6 rounded-xl bg-[#F2EBE3] border border-[#E1D8CD] p-3 text-sm">
                  <span className="text-[#5C665C]">Demo OTP: </span>
                  <span className="font-mono font-bold text-[#C05A3C]">{devOtp}</span>
                </div>
              )}

              <div className="mb-6 flex justify-center">
                <InputOTP maxLength={6} value={otp} onChange={setOtp} data-testid="auth-otp-input">
                  <InputOTPGroup>
                    {[0, 1, 2, 3, 4, 5].map((i) => (
                      <InputOTPSlot key={i} index={i} className="border-[#E1D8CD] bg-[#F9F6F0] text-[#1E3F20] font-heading text-lg w-11 h-12" />
                    ))}
                  </InputOTPGroup>
                </InputOTP>
              </div>

              <Button
                data-testid="auth-verify-otp-btn"
                onClick={verifyOtp}
                disabled={loading || otp.length !== 6}
                className="w-full h-12 rounded-full bg-[#1E3F20] hover:bg-[#12291a] text-[#F9F6F0] gap-2"
              >
                {loading ? "Verifying…" : "Verify & Continue"} <ArrowRight size={16} />
              </Button>

              <button
                onClick={() => { setStep("phone"); setOtp(""); setDevOtp(""); }}
                data-testid="auth-change-number-btn"
                className="w-full text-center text-sm text-[#5C665C] hover:text-[#1E3F20] mt-4"
              >
                ← Change number
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
