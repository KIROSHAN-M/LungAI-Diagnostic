import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import * as tf from "@tensorflow/tfjs";
import { generateLocalTreatmentPlan } from "@/lib/treatmentPlanner";
import { saveGoogleAccount, loadSavedGoogleAccounts, clearGoogleSession } from "@/lib/googleAuth";
import { buildReportHtml } from "@/lib/reportEmail";
import type { AnalysisData } from "@/components/AnalysisResults";

describe("Treatment Planner", () => {
  it("generates healthy preventive care when lungs are normal", () => {
    const normalAnalysis: AnalysisData = {
      imageValid: true,
      imageType: "Chest X-ray",
      conditions: [
        { name: "Pneumonia", confidence: 5, severity: "None", findings: [] },
        { name: "COVID-19", confidence: 3, severity: "None", findings: [] },
        { name: "Tuberculosis", confidence: 2, severity: "None", findings: [] },
        { name: "Asthma", confidence: 4, severity: "None", findings: [] },
        { name: "Lung Cancer", confidence: 2, severity: "None", findings: [] },
      ],
      overallAssessment: "Normal chest X-ray",
      recommendation: "Routine care",
    };
    const plan = generateLocalTreatmentPlan(normalAnalysis, { smokingHistory: "Never" });
    expect(plan.medications[0].name).toContain("No Prescription Medication");
    expect(plan.doctorRecommendations.some((r) => r.includes("within normal limits"))).toBe(true);
  });

  it("generates pneumonia-specific care when pneumonia is detected", () => {
    const pneuAnalysis: AnalysisData = {
      imageValid: true,
      imageType: "Chest X-ray",
      conditions: [
        { name: "Pneumonia", confidence: 88, severity: "Severe", findings: ["Consolidation"] },
        { name: "COVID-19", confidence: 6, severity: "None", findings: [] },
      ],
      overallAssessment: "Pneumonia detected",
      recommendation: "See physician",
    };
    const plan = generateLocalTreatmentPlan(pneuAnalysis, { knownAllergies: "Penicillin" });
    expect(plan.medications.some((m) => m.name.includes("Amoxicillin-Clavulanate"))).toBe(true);
    expect(plan.medications.some((m) => m.instruction.includes("Penicillin"))).toBe(true);
  });

  it("generates COVID-19 care when COVID-19 is detected", () => {
    const covidAnalysis: AnalysisData = {
      imageValid: true,
      imageType: "Chest X-ray",
      conditions: [
        { name: "COVID-19", confidence: 92, severity: "Severe", findings: ["Bilateral GGO"] },
      ],
      overallAssessment: "COVID-19 detected",
      recommendation: "PCR confirmation",
    };
    const plan = generateLocalTreatmentPlan(covidAnalysis);
    expect(plan.doctorRecommendations.some((r) => r.includes("SARS-CoV-2"))).toBe(true);
  });
});

describe("TF.js Model Artifacts", () => {
  it("loads exported public/model/model.json and weights cleanly", async () => {
    const modelDir = path.resolve(process.cwd(), "public/model");
    const modelJson = JSON.parse(fs.readFileSync(path.join(modelDir, "model.json"), "utf8"));
    const binBuf = fs.readFileSync(path.join(modelDir, "group1-shard1of1.bin"));
    const model = await tf.loadLayersModel(
      tf.io.fromMemory({
        modelTopology: modelJson.modelTopology,
        weightSpecs: modelJson.weightsManifest[0].weights,
        weightData: binBuf.buffer.slice(binBuf.byteOffset, binBuf.byteOffset + binBuf.byteLength),
      })
    );
    expect(model.inputs[0].shape).toEqual([null, 224, 224, 3]);
    expect(model.outputs[0].shape).toEqual([null, 3]);

    const dummy = tf.zeros([1, 224, 224, 3]);
    const out = model.predict(dummy) as tf.Tensor;
    const vals = Array.from(await out.data());
    out.dispose();
    dummy.dispose();
    model.dispose();

    const sum = vals.reduce((a, b) => a + b, 0);
    expect(vals).toHaveLength(3);
    expect(sum).toBeCloseTo(1.0, 4);
  });
});

describe("Google Account Storage & Report HTML", () => {
  it("remembers device Google accounts deduplicated by email", () => {
    localStorage.clear();
    saveGoogleAccount({ email: "Doctor@Gmail.com", name: "Doctor", provider: "google" });
    saveGoogleAccount({ email: "second@gmail.com", name: "Second", provider: "google" });
    saveGoogleAccount({ email: "doctor@gmail.com", name: "Doctor Updated", provider: "google" });
    const accounts = loadSavedGoogleAccounts();
    expect(accounts.map((a) => a.email)).toEqual(["doctor@gmail.com", "second@gmail.com"]);
    clearGoogleSession();
    expect(localStorage.getItem("lungai-user-profile")).toBeNull();
  });

  it("builds diagnostic HTML report containing patient email and findings", () => {
    const analysis: AnalysisData = {
      imageValid: true,
      conditions: [{ name: "Pneumonia", confidence: 91, severity: "Severe", findings: ["Consolidation"] }],
      overallAssessment: "Pneumonia pattern detected",
      recommendation: "Consult physician",
    };
    const plan = generateLocalTreatmentPlan(analysis);
    const html = buildReportHtml({ fullName: "Kiroshan" }, analysis, plan, "kiroshan@gmail.com");
    expect(html).toContain("kiroshan@gmail.com");
    expect(html).toContain("Pneumonia");
    expect(html).toContain("91%");
  });
});
