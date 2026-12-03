import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Mail, Lock, Eye, EyeOff, Stethoscope, Activity, Shield } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import PageOverlayAnimation from "@/components/PageOverlayAnimation";
import {
  getGoogleClientId,
  initGoogleOneTap,
  loadSavedGoogleAccounts,
  renderGoogleButton,
  saveGoogleAccount,
  signInWithGoogleOAuth,
  type GoogleUserProfile,
} from "@/lib/googleAuth";
import { playClick, playType, playSuccess, playError, playNavigate } from "@/hooks/useSoundEffects";
import bgLogin from "@/assets/bg-login.jpg";

const USERS_KEY = "lungai-users";
const SESSION_KEY = "lungai-session";

const readUsers = () => {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY) ?? "[]") as Array<{ email: string; password: string }>;
  } catch {
    return [];
  }
};

const writeUsers = (users: Array<{ email: string; password: string }>) => {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
};

const saveSession = (email: string) => {
  localStorage.setItem(SESSION_KEY, email);
};

const getSession = () => localStorage.getItem(SESSION_KEY);

const isValidEmail = (value: string) => /^\S+@\S+\.\S+$/.test(value);

const Login = () => {
  const navigate = useNavigate();
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googlePickerOpen, setGooglePickerOpen] = useState(false);
  const [googleEmailInput, setGoogleEmailInput] = useState("");
  const [savedGoogleAccounts, setSavedGoogleAccounts] = useState<GoogleUserProfile[]>([]);
  const googleButtonRef = useRef<HTMLDivElement | null>(null);
  const hasGoogleClientId = Boolean(getGoogleClientId());

  const completeGoogleLogin = (profile: GoogleUserProfile) => {
    const normalizedEmail = profile.email.trim().toLowerCase();
    const users = readUsers();
    if (!users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      users.push({ email: normalizedEmail, password: "" });
      writeUsers(users);
    }
    saveGoogleAccount(profile);
    saveSession(normalizedEmail);
    playSuccess();
    playNavigate();
    toast.success(`Signed in with Google (${normalizedEmail})`);
    navigate("/patient-info");
  };

  useEffect(() => {
    const sessionEmail = getSession();
    if (sessionEmail) {
      navigate("/patient-info");
      return;
    }

    const clientId = getGoogleClientId();
    if (clientId) {
      if (googleButtonRef.current) {
        renderGoogleButton(
          googleButtonRef.current,
          clientId,
          (profile) => completeGoogleLogin(profile),
          isSignUp
        ).catch(() => {});
      } else {
        initGoogleOneTap(
          clientId,
          (profile) => completeGoogleLogin(profile),
          isSignUp ? "signup" : "signin"
        ).catch(() => {});
      }
    }
  }, [navigate, isSignUp]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    playClick();
    if (!email || !password) {
      playError();
      toast.error("Please fill in all fields");
      return;
    }

    if (!isValidEmail(email)) {
      playError();
      toast.error("Please enter a valid email address");
      return;
    }

    setLoading(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 500));
      const users = readUsers();
      const existingUser = users.find((user) => user.email.toLowerCase() === email.toLowerCase());

      if (isSignUp) {
        if (existingUser) {
          playError();
          toast.error("Account already exists. Please sign in instead.");
          setLoading(false);
          return;
        }

        users.push({ email: email.toLowerCase(), password });
        writeUsers(users);
        saveSession(email.toLowerCase());
        playSuccess();
        toast.success("Account created successfully!");
        navigate("/patient-info");
        return;
      }

      if (!existingUser) {
        playError();
        toast.error("No account found. Please sign up first.");
        setLoading(false);
        return;
      }

      if (existingUser.password !== password) {
        playError();
        toast.error("Email and password do not match. Please try again.");
        setLoading(false);
        return;
      }

      saveSession(email.toLowerCase());
      playSuccess();
      playNavigate();
      navigate("/patient-info");
    } catch (error: any) {
      console.error("Auth error:", error);
      playError();
      toast.error(error.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    playClick();
    const clientId = getGoogleClientId();
    if (clientId) {
      setLoading(true);
      try {
        const profile = await signInWithGoogleOAuth(clientId);
        completeGoogleLogin(profile);
      } catch (err: any) {
        playError();
        toast.error(err?.message || "Google sign-in failed. Please try again.");
      } finally {
        setLoading(false);
      }
      return;
    }

    // Fallback when VITE_GOOGLE_CLIENT_ID is not configured: show device-remembered accounts + email input
    setSavedGoogleAccounts(loadSavedGoogleAccounts());
    setGoogleEmailInput("");
    setGooglePickerOpen(true);
  };

  const handleManualGoogleAccountSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    playClick();
    const trimmed = googleEmailInput.trim().toLowerCase();
    if (!isValidEmail(trimmed)) {
      playError();
      toast.error("Please enter a valid Google email address");
      return;
    }
    setGooglePickerOpen(false);
    completeGoogleLogin({
      email: trimmed,
      name: trimmed.split("@")[0],
      provider: "google",
    });
  };

  return (
    <div className="min-h-screen flex relative overflow-hidden">
      <div className="absolute inset-0 z-0">
        <img src={bgLogin} alt="" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-background/70 backdrop-blur-sm" />
      </div>

      <PageOverlayAnimation page="login" />

      {/* Left — Branding */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden items-center justify-center p-12 z-10" style={{ backgroundImage: "var(--gradient-primary)" }}>
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-10 w-72 h-72 rounded-full bg-white/20 blur-3xl" />
          <div className="absolute bottom-20 right-10 w-96 h-96 rounded-full bg-white/10 blur-3xl" />
        </div>
        <div className="relative z-10 max-w-md text-white space-y-8 animate-fade-up">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-white/20 backdrop-blur-sm">
              <Stethoscope className="w-8 h-8" />
            </div>
            <span className="text-2xl font-bold tracking-tight">LungAI Diagnostics</span>
          </div>
          <h2 className="text-4xl font-extrabold leading-tight">
            AI-Powered<br />Lung Disease<br />Detection
          </h2>
          <p className="text-white/80 text-lg leading-relaxed">
            Advanced deep learning analysis for Pneumonia, Tuberculosis, COVID-19, Asthma, and Lung Cancer detection from chest X-rays.
          </p>
          <div className="flex gap-6 pt-4">
            <div className="flex items-center gap-2 text-white/90 text-sm">
              <Activity className="w-4 h-4" /> <span>High Accuracy</span>
            </div>
            <div className="flex items-center gap-2 text-white/90 text-sm">
              <Shield className="w-4 h-4" /> <span>HIPAA Ready</span>
            </div>
          </div>

          {/* Floating medical icons */}
          <div className="absolute -bottom-10 -right-10 opacity-10">
            <Stethoscope className="w-40 h-40 animate-float" />
          </div>
        </div>
      </div>

      {/* Right — Form */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12 z-10">
        <div className="w-full max-w-md space-y-8 bg-card/90 backdrop-blur-md rounded-3xl p-8 border border-border shadow-xl animate-fade-up" style={{ animationDelay: "0.15s" }}>
          <div className="flex items-center gap-3 lg:hidden">
            <div className="p-2.5 rounded-xl bg-primary/10">
              <Stethoscope className="w-7 h-7 text-primary" />
            </div>
            <span className="text-xl font-bold text-foreground">LungAI Diagnostics</span>
          </div>

          <div>
            <h1 className="text-3xl font-extrabold text-foreground tracking-tight">
              {isSignUp ? "Create account" : "Welcome back"}
            </h1>
            <p className="text-muted-foreground mt-2">
              {isSignUp ? "Sign up to start using diagnostics" : "Sign in to the diagnostic portal"}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Email Address</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  type="email"
                  placeholder="doctor@hospital.org"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); playType(); }}
                  className="pl-10 h-12 bg-background border-border rounded-xl"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); playType(); }}
                  className="pl-10 pr-10 h-12 bg-background border-border rounded-xl"
                />
                <button
                  type="button"
                  onClick={() => { setShowPassword(!showPassword); playClick(); }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full h-12 text-base font-bold rounded-xl transition-transform hover:scale-[1.02] active:scale-95"
              style={{ backgroundImage: "var(--gradient-primary)" }}
            >
              {loading ? "Please wait..." : isSignUp ? "Create Account" : "Sign In"}
            </Button>
          </form>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-card px-2 text-muted-foreground">Or continue with</span>
            </div>
          </div>

          {hasGoogleClientId ? (
            <div ref={googleButtonRef} className="w-full flex justify-center min-h-[44px]" />
          ) : (
            <Button
              type="button"
              variant="outline"
              disabled={loading}
              onClick={handleGoogleSignIn}
              className="w-full h-12 text-sm font-semibold rounded-xl flex items-center justify-center gap-3 bg-background hover:bg-muted/50 transition-transform hover:scale-[1.02] active:scale-95"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span>{isSignUp ? "Sign up with Google" : "Sign in with Google"}</span>
            </Button>
          )}

          <Dialog open={googlePickerOpen} onOpenChange={setGooglePickerOpen}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Choose a Google Account</DialogTitle>
                <DialogDescription>
                  Select an account saved on this device or enter your Google email. Diagnostic reports will be sent to this email when you click Yes.
                </DialogDescription>
              </DialogHeader>

              {savedGoogleAccounts.length > 0 && (
                <div className="space-y-2">
                  <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Device Accounts
                  </Label>
                  <div className="space-y-2">
                    {savedGoogleAccounts.map((acc) => (
                      <button
                        key={acc.email}
                        type="button"
                        onClick={() => {
                          setGooglePickerOpen(false);
                          completeGoogleLogin(acc);
                        }}
                        className="w-full flex items-center gap-3 p-3 rounded-xl border border-border hover:bg-muted/50 text-left transition-colors"
                      >
                        <div className="w-8 h-8 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-sm uppercase">
                          {acc.email[0]}
                        </div>
                        <div className="min-w-0 flex-1">
                          {acc.name && (
                            <p className="text-sm font-semibold text-foreground truncate">{acc.name}</p>
                          )}
                          <p className="text-xs text-muted-foreground truncate">{acc.email}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <form onSubmit={handleManualGoogleAccountSubmit} className="space-y-3 pt-1">
                <div className="space-y-2">
                  <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Use Google Email
                  </Label>
                  <Input
                    type="email"
                    placeholder="yourname@gmail.com"
                    value={googleEmailInput}
                    onChange={(e) => setGoogleEmailInput(e.target.value)}
                    className="h-11 rounded-xl"
                    autoFocus
                  />
                </div>
                <Button
                  type="submit"
                  className="w-full h-11 font-bold rounded-xl"
                  style={{ backgroundImage: "var(--gradient-primary)" }}
                >
                  {isSignUp ? "Sign up with this Google Email" : "Continue with this Google Email"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>


          <p className="text-center text-sm text-muted-foreground">
            {isSignUp ? "Already have an account?" : "Don't have an account?"}{" "}
            <button
              onClick={() => {
                setIsSignUp((prev) => !prev);
                setEmail("");
                setPassword("");
                playClick();
              }}
              className="text-primary font-bold hover:underline"
            >
              {isSignUp ? "Sign In" : "Sign Up"}
            </button>
          </p>

          <p className="text-center text-xs text-muted-foreground">
            LungAI Deep Learning Diagnostic System v2.0
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
