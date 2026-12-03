import type { AnalysisData } from "@/components/AnalysisResults";

export interface TreatmentPlan {
  medications: { name: string; instruction: string; frequency: string; duration: string }[];
  diet: string[];
  sleepRest: string[];
  doctorRecommendations: string[];
  lifestyleTips: string[];
}

export function generateLocalTreatmentPlan(
  analysisResults: AnalysisData,
  patientData?: Record<string, any> | null
): TreatmentPlan {
  const topCondition = analysisResults.conditions
    ?.filter((c) => c.severity.toLowerCase() !== "none" && c.severity.toLowerCase() !== "normal")
    .sort((a, b) => b.confidence - a.confidence)[0];

  const allergies = patientData?.knownAllergies ? String(patientData.knownAllergies).trim() : "";
  const allergyNote = allergies
    ? `Verify no cross-reactivity with reported allergies (${allergies}) before starting medications.`
    : "Confirm medication tolerance with your prescribing physician.";
  const isSmoker =
    patientData?.smokingHistory && String(patientData.smokingHistory).toLowerCase() !== "never";

  if (!topCondition) {
    return {
      medications: [
        {
          name: "No Prescription Medication Required",
          instruction: "Chest X-ray shows clear lung fields; treat mild transient symptoms only if advised by a clinician",
          frequency: "As needed",
          duration: "Routine checkup",
        },
        {
          name: "Vitamin D3 (1000 IU) & Hydration",
          instruction: "Supports normal respiratory immune maintenance when clinically appropriate",
          frequency: "Once daily",
          duration: "Ongoing wellness",
        },
      ],
      diet: [
        "Maintain balanced hydration with 2–2.5 liters of water daily",
        "Include antioxidant-rich fruits, leafy greens, and berries to support lung tissue health",
        "Consume lean protein and Omega-3 rich foods (fish, walnuts, flaxseed)",
        "Limit ultra-processed foods and excessive sodium",
      ],
      sleepRest: [
        "Maintain 7–9 hours of regular restorative sleep per night",
        "Practice good sleep hygiene with a cool, well-ventilated bedroom",
        "Perform gentle diaphragmatic breathing before sleep for optimal lung expansion",
      ],
      doctorRecommendations: [
        "Chest X-ray findings are within normal limits with no acute disease identified",
        "Schedule routine annual preventive health checkups",
        "If cough or shortness of breath persists despite a normal X-ray, consult a physician for spirometry or further evaluation",
        allergyNote,
      ],
      lifestyleTips: [
        isSmoker
          ? "Consider a structured smoking cessation program to preserve long-term pulmonary function"
          : "Continue avoiding tobacco smoke and secondhand smoke exposure",
        "Engage in 150 minutes of moderate aerobic exercise per week to build lung capacity",
        "Use clean indoor air filtration if exposed to urban dust or seasonal allergens",
        "Stay up to date with recommended annual respiratory vaccinations",
      ],
    };
  }

  const name = topCondition.name.toLowerCase();

  if (name.includes("pneumonia")) {
    return {
      medications: [
        {
          name: "Amoxicillin-Clavulanate 875/125mg (physician-prescribed)",
          instruction: `Take with a meal to reduce stomach upset (${allergyNote})`,
          frequency: "Twice daily",
          duration: "7 days",
        },
        {
          name: "Azithromycin 500mg (if atypical coverage needed)",
          instruction: "Only as prescribed by your physician; avoid if allergic to macrolides",
          frequency: "Once daily",
          duration: "5 days",
        },
        {
          name: "Acetaminophen 500mg",
          instruction: "Take for fever or pleuritic chest discomfort; do not exceed 3000mg/day",
          frequency: "Every 6 hours as needed",
          duration: "3–5 days",
        },
        {
          name: "Guaifenesin 400mg Expectorant",
          instruction: "Take with a full glass of water to help loosen airway secretions",
          frequency: "Every 4–6 hours as needed",
          duration: "5–7 days",
        },
      ],
      diet: [
        "Drink 2.5–3 liters of warm fluids, water, and clear broths daily to thin mucus",
        "Eat nutrient-dense, easy-to-digest high-protein meals (soups, eggs, fish, lentils)",
        "Include Vitamin C and Zinc sources (citrus, bell peppers, pumpkin seeds)",
        "Avoid alcohol and heavily fried foods while recovering from acute infection",
      ],
      sleepRest: [
        "Prioritize 8–10 hours of sleep and avoid strenuous activity until fever resolves",
        "Elevate your upper body with 2 pillows or 30–45° incline to ease breathing and reduce coughing",
        "Change positions periodically (side-lying / semi-upright) to aid lung drainage",
      ],
      doctorRecommendations: [
        "Obtain prompt in-person physician evaluation to confirm bacterial vs. viral pneumonia and prescribe targeted therapy",
        "Practice incentive spirometry or deep breathing exercises 10 times every hour while awake",
        "Monitor body temperature and oxygen saturation (SpO2) twice daily",
        "Schedule a follow-up chest X-ray in 4–6 weeks to confirm complete infiltrate resolution",
        "Seek urgent emergency care if SpO2 drops below 92%, breathing worsens, or confusion occurs",
      ],
      lifestyleTips: [
        "Use a clean cool-mist humidifier to soothe irritated airways",
        "Avoid all smoke, dust, and strong chemical fumes during recovery",
        "Wash hands frequently and cover coughs to prevent spreading respiratory pathogens",
        isSmoker
          ? "Strictly avoid smoking during and after recovery to prevent recurrent pneumonia"
          : "Gradually resume light walking only after fever and acute fatigue have resolved",
      ],
    };
  }

  if (name.includes("covid")) {
    return {
      medications: [
        {
          name: "Paxlovid / Antiviral Therapy (if eligible & prescribed)",
          instruction: "Must be evaluated and prescribed by a physician within 5 days of symptom onset",
          frequency: "Twice daily",
          duration: "5 days",
        },
        {
          name: "Acetaminophen 500mg",
          instruction: "Use for fever, myalgia, or headache",
          frequency: "Every 6 hours as needed",
          duration: "5 days",
        },
        {
          name: "Albuterol Inhaler (90mcg/puff) if wheezing",
          instruction: "Inhale 2 puffs only if prescribed for bronchospasm or shortness of breath",
          frequency: "Every 4–6 hours as needed",
          duration: "Duration of symptoms",
        },
      ],
      diet: [
        "Increase fluid intake to 2.5–3 liters daily with water and electrolyte solutions",
        "Consume anti-inflammatory foods rich in Omega-3 fatty acids (salmon, walnuts)",
        "Maintain adequate Vitamin D, Vitamin C, and Zinc intake",
        "Eat small, frequent protein-rich meals to support immune recovery",
      ],
      sleepRest: [
        "Practice awake prone positioning (lying on stomach) if advised to improve oxygenation",
        "Maintain 8–10 hours of sleep per night to facilitate recovery",
        "Elevate head of bed 30–45° to ease breathing",
      ],
      doctorRecommendations: [
        "Confirm diagnosis with SARS-CoV-2 PCR/antigen test and follow local isolation guidelines",
        "Monitor SpO2 regularly with a pulse oximeter; seek emergency care if SpO2 < 92%",
        "Perform gentle deep breathing exercises every 1–2 hours while awake",
        allergyNote,
      ],
      lifestyleTips: [
        "Isolate in a well-ventilated room and wear a well-fitting mask around household members",
        "Sanitize high-touch surfaces daily",
        "Avoid strenuous exercise until cleared by a physician",
        "Avoid dust, cold air, and smoke irritants",
      ],
    };
  }

  // Fallback for Tuberculosis / Asthma / Lung Cancer if present
  return {
    medications: [
      {
        name: "Specialist Evaluation Required",
        instruction: `Do not self-medicate for suspected ${topCondition.name}; obtain urgent specialist confirmation (${allergyNote})`,
        frequency: "Immediate",
        duration: "As directed by specialist",
      },
    ],
    diet: [
      "Maintain balanced high-protein nutrition and adequate hydration",
      "Include fresh fruits, vegetables, and whole grains",
    ],
    sleepRest: [
      "Get 8 hours of restful sleep and elevate head if experiencing shortness of breath",
      "Avoid overexertion until evaluated by a pulmonologist",
    ],
    doctorRecommendations: [
      `Urgent referral to a pulmonologist or specialist for confirmatory testing regarding ${topCondition.name}`,
      "Bring this chest X-ray and clinical history to your appointment",
      "Seek emergency care immediately for severe chest pain, hemoptysis, or acute breathlessness",
    ],
    lifestyleTips: [
      "Avoid tobacco smoke, dust, and airborne respiratory irritants",
      "Monitor symptoms daily and keep a symptom log for your doctor",
    ],
  };
}
