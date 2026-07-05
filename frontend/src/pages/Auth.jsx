import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Sprout, ArrowRight, ArrowLeft, Eye, EyeOff } from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";

export default function Auth() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [mode, setMode] = useState("signin");
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const submit = async () => {
    const cleanedMobile = mobile.replace(/\D/g, "");
    if (mode === "signup") {
      if (!name.trim()) return toast.error("Enter your name");
      if (cleanedMobile.length !== 10) return toast.error("Enter a valid 10-digit mobile number");
      if (!password || password.length < 4) return toast.error("Password must be at least 4 characters");
    } else {
      if (cleanedMobile.length !== 10) return toast.error("Enter a valid 10-digit mobile number");
      if (!password || password.length < 4) return toast.error("Password must be at least 4 characters");
    }

    setLoading(true);
    try {
      const raw = `+91${cleanedMobile}`;
      const endpoint = mode === "signin" ? "/auth/login" : "/auth/signup";
      const payload = mode === "signin" ? { mobile: raw, password } : { mobile: raw, password, name: name.trim() };
      const r = await api.post(endpoint, payload);
      login(r.data.token, r.data.user);
      toast.success(mode === "signin" ? "Welcome back!" : "Account created!");
      navigate(r.data.is_new_user ? "/profile" : "/feed");
    } catch (e) {
      const detail = e.response?.data?.detail || "Authentication failed";
      if (mode === "signin" && detail.includes("No account found")) {
        setMode("signup");
        toast.error("No account found. Please create one.");
      } else {
        toast.error(detail);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F9F6F0] flex flex-col transition-colors duration-300 dark:bg-background dark:text-foreground">
      <div className="p-6 flex items-center gap-2">
        <button onClick={() => navigate("/")} className="text-[#3A5A40] hover:text-[#1E3F20] dark:text-muted-foreground dark:hover:text-foreground" data-testid="auth-back-btn">
          <ArrowLeft size={20} />
        </button>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-[#1E3F20] text-[#F9F6F0] flex items-center justify-center">
            <Sprout size={16} />
          </div>
          <div className="font-heading text-xl text-[#1E3F20] font-semibold dark:text-foreground">ShareSeed</div>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center px-6">
        <div className="w-full max-w-md">
          <div>
            <div className="text-xs uppercase tracking-[0.25em] font-bold text-[#C05A3C] mb-4">Sign in / Sign up</div>
            <h1 className="font-heading text-4xl md:text-5xl text-[#1E3F20] font-semibold leading-tight mb-3 dark:text-foreground">
              Welcome, seed keeper.
            </h1>
            <p className="text-[#5C665C] mb-8 dark:text-muted-foreground">Use your mobile number and a password to sign in or create a simple account.</p>

            {mode === "signup" && (
              <div className="mb-4">
                <Input
                  data-testid="auth-name-input"
                  type="text"
                  placeholder="Your name"
                  required
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-12 rounded-xl bg-[#F9F6F0] border-[#E1D8CD] text-[#1A1C1A] placeholder:text-[#5C665C] focus-visible:ring-[#1E3F20]/40 dark:border-border dark:bg-card dark:text-foreground dark:placeholder:text-muted-foreground"
                />
              </div>
            )}

            <div className="mb-4">
              <Input
                data-testid="auth-mobile-input"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                placeholder="Mobile number"
                required
                autoComplete="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value.replace(/\D/g, ""))}
                onKeyDown={(e) => e.key === "Enter" && submit()}
                className="h-12 rounded-xl bg-[#F9F6F0] border-[#E1D8CD] text-[#1A1C1A] placeholder:text-[#5C665C] focus-visible:ring-[#1E3F20]/40 dark:border-border dark:bg-card dark:text-foreground dark:placeholder:text-muted-foreground"
              />
            </div>

            <div className="mb-4">
              <div className="relative">
                <Input
                  data-testid="auth-password-input"
                  type={showPassword ? "text" : "password"}
                  placeholder="Password"
                  required
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && submit()}
                  className="h-12 rounded-xl bg-[#F9F6F0] border-[#E1D8CD] pr-12 text-[#1A1C1A] placeholder:text-[#5C665C] focus-visible:ring-[#1E3F20]/40 dark:border-border dark:bg-card dark:text-foreground dark:placeholder:text-muted-foreground"
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5C665C] hover:text-[#1E3F20] dark:text-muted-foreground dark:hover:text-foreground"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <Button
              data-testid="auth-submit-btn"
              onClick={submit}
              disabled={loading}
              className="w-full h-12 rounded-full bg-[#1E3F20] hover:bg-[#12291a] text-[#F9F6F0] gap-2"
            >
              {loading ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"} <ArrowRight size={16} />
            </Button>

            <button
              onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
              className="w-full text-center text-sm text-[#5C665C] hover:text-[#1E3F20] mt-4 dark:text-muted-foreground dark:hover:text-foreground"
            >
              {mode === "signin" ? "New here? Create an account" : "Already have an account? Sign in"}
            </button>

            <p className="text-xs text-[#5C665C] mt-6 leading-relaxed dark:text-muted-foreground">
              By continuing you agree to our community values: share generously, protect native varieties, be honest about seed provenance.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
