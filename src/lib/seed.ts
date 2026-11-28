// Seed data — 2 realistic visits pre-loaded on first launch
import type { Visit } from "./types";

const now = Date.now();
const startOfToday = new Date().setHours(0, 5, 0, 0);
const todayMorning = Math.max(startOfToday, now - 2 * 60 * 60 * 1000);
const yesterday = now - 26 * 60 * 60 * 1000;

export const SEED_VISITS: Visit[] = [
  {
    id: "seed-1",
    timestamp: todayMorning,
    lang: "hi-IN",
    transcript:
      "Sunita Devi, 26 saal, 8 mahine ki pregnant hai. Pair mein bahut sujan hai, tez sir dard aur aankhon ke aage andhera chha raha hai. Iron ki goli khatam ho gayi hai.",
    triage: {
      patientName: "Sunita Devi",
      age: 26,
      category: "Maternal",
      symptomsEnglish: [
        "Swelling / Oedema",
        "Severe headache",
        "Blurred vision / visual disturbance",
      ],
      medicineGaps: ["IFA (Iron) tablets"],
      riskLevel: "HIGH",
      redFlagReason: "Suspected Pre-eclampsia",
      spokenGuidanceLocal:
        "Sunita Devi ko abhi PHC le jaayein. Unhe baayi karwat letaayein. Agar halat kharab ho to 108 call karein.",
      source: "local",
    },
  },
  {
    id: "seed-2",
    timestamp: yesterday,
    lang: "hi-IN",
    transcript:
      "Rameshwar ji, 58 saal, BP control mein hai par sugar ki dawai 3 din se khatam hai.",
    triage: {
      patientName: "Rameshwar",
      age: 58,
      category: "Chronic",
      symptomsEnglish: ["Diabetes medication gap (3 days)"],
      medicineGaps: ["Diabetes medication"],
      riskLevel: "MEDIUM",
      redFlagReason: "Medicine Gap",
      spokenGuidanceLocal:
        "Rameshwar ji, aaj hi PHC jaayein aur sugar ki dawai lein. Meetha khana band karein aur paani zyada piyein.",
      source: "local",
    },
  },
];
