import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Pill, Apple, Moon, Stethoscope, Heart, AlertTriangle, RotateCcw, Mail, Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AnalysisData } from "@/components/AnalysisResults";
import PageOverlayAnimation from "@/components/PageOverlayAnimation";
import { generateLocalTreatmentPlan, TreatmentPlan } from "@/lib/treatmentPlanner";
import { sendDiagnosticReportEmail } from "@/lib/reportEmail";
import { playClick, playSuccess, playError, playNavigate, playHeartbeat } from "@/hooks/useSoundEffects";
import { supabase } from "@/integrations/supabase/client";
import bgTreatment from "@/assets/bg-treatment.jpg";

const Treatment = () => {
  const navigate = useNavigate();
  const [results, setResults] = useState<AnalysisData | null>(null);
  const [plan, setPlan] = useState<TreatmentPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [showEmailPrompt, setShowEmailPrompt] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [emailStatusMessage, setEmailStatusMessage] = useState("Report generated and opened in a new tab!");
  const [sendingEmail, setSendingEmail] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() => {
    const stored = sessionStorage.getItem("analysisResults");
    if (!stored) {
      toast.error("Please complete the X-ray analysis first");
      navigate("/scan");
      return;
    }
    const data: AnalysisData = JSON.parse(stored);
    setResults(data);
    fetchTreatment(data);
    // Get user email from local session or auth session
    const localSession = localStorage.getItem("lungai-session");
    if (localSession) {
      setUserEmail(localSession);
    } else {
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session?.user?.email) {
          setUserEmail(session.user.email);
        }
      });
    }
  }, [navigate]);

  const fetchTreatment = async (data: AnalysisData) => {
    playHeartbeat();
    try {
      const patientData = JSON.parse(sessionStorage.getItem("patientData") || "{}");
      await new Promise((resolve) => setTimeout(resolve, 350));
      const generated = generateLocalTreatmentPlan(data, patientData);
      setPlan(generated);
      playSuccess();
    } catch (error) {
      console.error("Treatment plan generation error:", error);
      playError();
      toast.error("Failed to generate treatment plan.");
    } finally {
      setLoading(false);
    }
  };

  const handleSendReport = async () => {
    if (!results || !plan || !userEmail) return;
    playClick();
    setSendingEmail(true);
    try {
      const patientData = JSON.parse(sessionStorage.getItem("patientData") || "{}");
      const sendRes = await sendDiagnosticReportEmail({
        email: userEmail,
        patientData,
        analysisResults: results,
        treatmentPlan: plan,
      });

      const statusMsg = sendRes.sentViaEmail
        ? `Report sent to ${userEmail} and opened in a new tab!`
        : `Report opened in a new tab & email draft addressed to ${userEmail}!`;
      setEmailStatusMessage(statusMsg);
      playSuccess();
      setEmailSent(true);
      setShowEmailPrompt(false);
      toast.success(statusMsg);
    } catch (error: any) {
      console.error(error);
      playError();
      toast.error(error?.message || "Failed to send report. Please try again.");
    } finally {
      setSendingEmail(false);
    }
  };

  const topCondition = results?.conditions
    ?.filter((c) => c.severity.toLowerCase() !== "none" && c.severity.toLowerCase() !== "normal")
    .sort((a, b) => b.confidence - a.confidence)[0];

  const startNew = () => {
    playClick();
    playNavigate();
    sessionStorage.removeItem("patientData");
    sessionStorage.removeItem("analysisResults");
    navigate("/patient-info");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-hospital bg-grid flex items-center justify-center">
        <div className="text-center space-y-4 animate-fade-up">
          <div className="w-16 h-16 mx-auto relative">
            <div className="absolute inset-0 rounded-full border-4 border-primary/20" />
            <div className="absolute inset-0 rounded-full border-4 border-primary border-t-transparent animate-spin" />
            <Stethoscope className="w-6 h-6 text-primary absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
          </div>
          <p className="text-muted-foreground font-medium">Generating treatment plan...</p>
          <p className="text-xs text-muted-foreground font-mono animate-pulse">Processing medical data...</p>
        </div>
      </div>
    );
  }

  const Section = ({ icon: Icon, iconColor, title, children, delay = "0s" }: { icon: any; iconColor: string; title: string; children: React.ReactNode; delay?: string }) => (
    <div className="card-elevated rounded-2xl border border-border p-6 space-y-4 animate-fade-up" style={{ animationDelay: delay }}>
      <div className="flex items-center gap-3">
        <div className={`p-2.5 rounded-xl ${iconColor}`}>
          <Icon className="w-5 h-5 text-white" />
        </div>
        <h3 className="font-bold text-foreground">{title}</h3>
      </div>
      {children}
    </div>
  );

  return (
    <div className="min-h-screen relative overflow-hidden">
      <div className="absolute inset-0 z-0">
        <img src={bgTreatment} alt="" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-background/75 backdrop-blur-[1px]" />
      </div>
      <PageOverlayAnimation page="treatment" />
      <div className="relative z-10">
        <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-10">
          <div className="container max-w-5xl mx-auto px-4 py-3 flex items-center gap-3">
            <div className="p-2 rounded-xl bg-primary/10 animate-pulse-glow">
              <Stethoscope className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-foreground tracking-tight">LungAI Diagnostics</h1>
              <p className="text-xs text-muted-foreground">Step 3 of 3 — Treatment Plan</p>
            </div>
            <div className="ml-auto text-right">
              <span className="text-primary font-bold text-sm">100%</span>
              <p className="text-xs text-muted-foreground">Complete</p>
            </div>
          </div>
          <div className="w-full h-1 bg-muted">
            <div className="h-full w-full" style={{ backgroundImage: "var(--gradient-primary)" }} />
          </div>
        </header>

        <main className="container max-w-4xl mx-auto px-4 py-8 space-y-6">
          <div className="animate-fade-up">
            <h2 className="text-2xl font-extrabold text-foreground tracking-tight">Treatment & Care Plan</h2>
            {topCondition && (
              <div className="flex items-center gap-2 mt-2">
                <span className="px-3 py-1 rounded-full bg-destructive/10 text-destructive text-xs font-bold flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" /> {topCondition.name}
                </span>
                <span className="text-xs text-muted-foreground">
                  · {topCondition.severity} · {topCondition.confidence}% confidence
                </span>
              </div>
            )}
            {!topCondition && (
              <p className="text-sm text-success font-semibold mt-2">✅ No significant conditions detected — lungs appear normal</p>
            )}
          </div>

          {plan && (
            <>
              {/* Email report prompt */}
              {!showEmailPrompt && !emailSent && userEmail && (
                <div className="card-elevated rounded-2xl border border-primary/30 p-5 flex items-center justify-between animate-fade-up bg-primary/5">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-primary/10">
                      <Mail className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-bold text-foreground text-sm">Send this report to your email?</p>
                      <p className="text-xs text-muted-foreground">{userEmail}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => { playClick(); setShowEmailPrompt(true); }}
                      className="rounded-lg text-xs"
                    >
                      No thanks
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => handleSendReport()}
                      disabled={sendingEmail}
                      className="rounded-lg text-xs"
                      style={{ backgroundImage: "var(--gradient-primary)" }}
                    >
                      {sendingEmail ? "Sending..." : "Yes, send it!"}
                    </Button>
                  </div>
                </div>
              )}
              {emailSent && (
                <div className="card-elevated rounded-2xl border border-success/30 p-4 flex items-center gap-3 animate-fade-up bg-success/5">
                  <div className="p-2 rounded-xl bg-success/10">
                    <Check className="w-4 h-4 text-success" />
                  </div>
                  <p className="text-sm font-medium text-success">{emailStatusMessage}</p>
                </div>
              )}

              <Section icon={Pill} iconColor="bg-accent" title="Recommended Medications" delay="0.1s">
                <div className="space-y-3">
                  {plan.medications.map((med, i) => (
                    <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-background border border-border hover:shadow-md transition-shadow">
                      <div>
                        <p className="font-bold text-foreground text-sm">{med.name}</p>
                        <p className="text-xs text-muted-foreground">{med.instruction}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-bold text-accent">{med.frequency}</p>
                        <p className="text-xs text-muted-foreground">{med.duration}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </Section>

              <Section icon={Apple} iconColor="bg-success" title="Diet & Nutrition" delay="0.2s">
                <div className="grid sm:grid-cols-2 gap-3">
                  {plan.diet.map((item, i) => (
                    <div key={i} className="flex items-start gap-2 text-sm">
                      <span className="mt-0.5 w-2 h-2 rounded-full bg-accent shrink-0" />
                      <span className="text-muted-foreground">{item}</span>
                    </div>
                  ))}
                </div>
              </Section>

              <Section icon={Moon} iconColor="bg-info" title="Sleep & Rest Guidelines" delay="0.3s">
                <div className="space-y-2">
                  {plan.sleepRest.map((item, i) => (
                    <div key={i} className="flex items-start gap-3 p-2.5 rounded-xl bg-background border border-border text-sm">
                      <span className="text-info font-bold">{i + 1}.</span>
                      <span className="text-muted-foreground">{item}</span>
                    </div>
                  ))}
                </div>
              </Section>

              <Section icon={Stethoscope} iconColor="bg-warning" title="Doctor's Recommendations" delay="0.4s">
                <div className="space-y-2">
                  {plan.doctorRecommendations.map((item, i) => (
                    <div key={i} className="flex items-start gap-3 p-2.5 rounded-xl bg-background border border-border text-sm">
                      <span className="text-warning font-bold">{i + 1}</span>
                      <span className="text-muted-foreground">{item}</span>
                    </div>
                  ))}
                </div>
              </Section>

              <Section icon={Heart} iconColor="bg-destructive" title="Lifestyle Tips" delay="0.5s">
                <div className="grid sm:grid-cols-2 gap-3">
                  {plan.lifestyleTips.map((item, i) => (
                    <div key={i} className="flex items-start gap-2 text-sm">
                      <Heart className="w-3.5 h-3.5 text-destructive mt-0.5 shrink-0" />
                      <span className="text-muted-foreground">{item}</span>
                    </div>
                  ))}
                </div>
              </Section>
            </>
          )}

          <Button onClick={startNew} className="w-full h-12 text-base font-bold rounded-xl transition-transform hover:scale-[1.02] active:scale-95" style={{ backgroundImage: "var(--gradient-primary)" }}>
            <RotateCcw className="w-5 h-5 mr-2" /> Start New Patient Scan
          </Button>
        </main>
      </div>
    </div>
  );
};

export default Treatment;
