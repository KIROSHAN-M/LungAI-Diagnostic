import type { AnalysisData } from "@/components/AnalysisResults";
import type { TreatmentPlan } from "@/lib/treatmentPlanner";

export interface SendReportResult {
  sentViaEmail: boolean;
  openedPrintTab: boolean;
  openedMailClient: boolean;
  targetEmail: string;
  reportHtml: string;
}

export function buildReportHtml(
  patientData: Record<string, any> | null,
  analysisResults: AnalysisData,
  treatmentPlan: TreatmentPlan,
  email?: string | null
): string {
  const patientName = patientData?.fullName || "Patient";
  const topConditionsHtml =
    analysisResults.conditions
      ?.filter((c) => c.confidence > 20)
      .map(
        (c) =>
          `<tr><td style="padding:8px;border-bottom:1px solid #eee;font-weight:600">${c.name}</td><td style="padding:8px;border-bottom:1px solid #eee">${c.confidence}%</td><td style="padding:8px;border-bottom:1px solid #eee">${c.severity}</td></tr>`
      )
      .join("") || "";

  const medsHtml = treatmentPlan.medications
    .map(
      (m) =>
        `<tr><td style="padding:8px;border-bottom:1px solid #eee;font-weight:600">${m.name}</td><td style="padding:8px;border-bottom:1px solid #eee">${m.instruction}</td><td style="padding:8px;border-bottom:1px solid #eee">${m.frequency}</td><td style="padding:8px;border-bottom:1px solid #eee">${m.duration}</td></tr>`
    )
    .join("");

  const listHtml = (items: string[]) =>
    items.map((x) => `<li style="margin:4px 0">${x}</li>`).join("");

  return `
  <div style="font-family:'Helvetica Neue',Arial,sans-serif;max-width:640px;margin:0 auto;background:#fff">
    <div style="background:linear-gradient(135deg,#3366cc,#6644bb);padding:32px;text-align:center;border-radius:12px 12px 0 0">
      <h1 style="color:#fff;margin:0;font-size:24px">LungAI Diagnostic Report</h1>
      <p style="color:rgba(255,255,255,0.85);margin:8px 0 0;font-size:14px">AI-Powered Lung Disease Detection</p>
    </div>
    <div style="padding:24px;border:1px solid #e5e5e5;border-top:none;border-radius:0 0 12px 12px">
      <p style="color:#333;font-size:15px">Patient: <strong>${patientName}</strong>${email ? ` (${email})` : ""}</p>
      <h2 style="color:#3366cc;font-size:18px;border-bottom:2px solid #3366cc;padding-bottom:8px;margin-top:24px">Analysis Results</h2>
      <p style="color:#555;font-size:13px;margin-bottom:4px"><strong>Overall:</strong> ${analysisResults.overallAssessment || "N/A"}</p>
      <p style="color:#555;font-size:13px;margin-bottom:12px"><strong>Recommendation:</strong> ${analysisResults.recommendation || "N/A"}</p>
      ${topConditionsHtml ? `<table style="width:100%;border-collapse:collapse;font-size:13px;color:#333"><thead><tr style="background:#f5f5f5"><th style="padding:8px;text-align:left">Condition</th><th style="padding:8px;text-align:left">Confidence</th><th style="padding:8px;text-align:left">Severity</th></tr></thead><tbody>${topConditionsHtml}</tbody></table>` : "<p style='color:#22c55e;font-weight:600'>No significant conditions detected — lungs appear normal</p>"}
      <h2 style="color:#3366cc;font-size:18px;border-bottom:2px solid #3366cc;padding-bottom:8px;margin-top:24px">Medications</h2>
      <table style="width:100%;border-collapse:collapse;font-size:13px;color:#333"><thead><tr style="background:#f5f5f5"><th style="padding:8px;text-align:left">Name</th><th style="padding:8px;text-align:left">Instruction</th><th style="padding:8px;text-align:left">Frequency</th><th style="padding:8px;text-align:left">Duration</th></tr></thead><tbody>${medsHtml}</tbody></table>
      <h2 style="color:#3366cc;font-size:18px;border-bottom:2px solid #3366cc;padding-bottom:8px;margin-top:24px">Diet & Nutrition</h2>
      <ul style="color:#555;font-size:13px;padding-left:20px">${listHtml(treatmentPlan.diet)}</ul>
      <h2 style="color:#3366cc;font-size:18px;border-bottom:2px solid #3366cc;padding-bottom:8px;margin-top:24px">Sleep & Rest</h2>
      <ul style="color:#555;font-size:13px;padding-left:20px">${listHtml(treatmentPlan.sleepRest)}</ul>
      <h2 style="color:#3366cc;font-size:18px;border-bottom:2px solid #3366cc;padding-bottom:8px;margin-top:24px">Doctor's Recommendations</h2>
      <ul style="color:#555;font-size:13px;padding-left:20px">${listHtml(treatmentPlan.doctorRecommendations)}</ul>
      <h2 style="color:#3366cc;font-size:18px;border-bottom:2px solid #3366cc;padding-bottom:8px;margin-top:24px">Lifestyle Tips</h2>
      <ul style="color:#555;font-size:13px;padding-left:20px">${listHtml(treatmentPlan.lifestyleTips)}</ul>
    </div>
  </div>`;
}

function buildPlainTextReport(
  patientData: Record<string, any> | null,
  analysisResults: AnalysisData,
  treatmentPlan: TreatmentPlan
): string {
  const patientName = patientData?.fullName || "Patient";
  const detected = analysisResults.conditions
    ?.filter((c) => c.confidence > 20)
    .map((c) => `- ${c.name}: ${c.confidence}% (${c.severity})`)
    .join("\n");

  const meds = treatmentPlan.medications
    .map((m) => `- ${m.name} (${m.frequency}, ${m.duration}): ${m.instruction}`)
    .join("\n");

  return [
    `LungAI Diagnostic Report — ${patientName}`,
    "",
    `Assessment: ${analysisResults.overallAssessment}`,
    `Recommendation: ${analysisResults.recommendation}`,
    "",
    detected ? `Detected Conditions:\n${detected}` : "Detected Conditions: None (Normal chest X-ray)",
    "",
    `Medications:\n${meds}`,
    "",
    `Doctor's Recommendations:\n${treatmentPlan.doctorRecommendations.map((r) => `- ${r}`).join("\n")}`,
    "",
    "Note: For educational and clinical support purposes only. Consult a qualified physician.",
  ].join("\n");
}

export function isEmailJsConfigured(): boolean {
  return Boolean(
    import.meta.env.VITE_EMAILJS_SERVICE_ID &&
      import.meta.env.VITE_EMAILJS_TEMPLATE_ID &&
      import.meta.env.VITE_EMAILJS_PUBLIC_KEY
  );
}

export async function sendDiagnosticReportEmail(params: {
  email: string;
  patientData: Record<string, any> | null;
  analysisResults: AnalysisData;
  treatmentPlan: TreatmentPlan;
}): Promise<SendReportResult> {
  const { email, patientData, analysisResults, treatmentPlan } = params;
  const patientName = patientData?.fullName || "Patient";
  const subject = `LungAI Diagnostic Report — ${patientName}`;
  const reportHtml = buildReportHtml(patientData, analysisResults, treatmentPlan, email);
  const reportText = buildPlainTextReport(patientData, analysisResults, treatmentPlan);

  let sentViaEmail = false;
  const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
  const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
  const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

  if (serviceId && templateId && publicKey) {
    const resp = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        service_id: serviceId,
        template_id: templateId,
        user_id: publicKey,
        template_params: {
          to_email: email,
          to_name: patientName,
          subject,
          message_html: reportHtml,
          message: reportText,
        },
      }),
    });
    if (!resp.ok) {
      const errText = await resp.text();
      throw new Error(`Email service error: ${errText || resp.statusText}`);
    }
    sentViaEmail = true;
  }

  // Always open printable report tab so user can view/save immediately
  let openedPrintTab = false;
  const reportWindow = window.open("", "_blank");
  if (reportWindow) {
    reportWindow.document.write(
      `<!DOCTYPE html><html><head><meta charset="utf-8"><title>LungAI Report</title><style>body{margin:0;padding:20px;background:#f5f5f5}@media print{body{background:#fff;padding:0}}</style></head><body>${reportHtml}</body></html>`
    );
    reportWindow.document.close();
    openedPrintTab = true;
  }

  // If no automated EmailJS backend is configured, open mail client in a new tab/handler without navigating away
  let openedMailClient = false;
  if (!sentViaEmail) {
    const mailtoUrl = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(reportText)}`;
    const link = document.createElement("a");
    link.href = mailtoUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    openedMailClient = true;
  }

  return {
    sentViaEmail,
    openedPrintTab,
    openedMailClient,
    targetEmail: email,
    reportHtml,
  };
}
