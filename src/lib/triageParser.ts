// Local rule-based triage parser — comprehensive Indian primary-care & ASHA clinical knowledge base
import type { Category, LangCode, RiskLevel, TriageResult } from "./types";

// ─── Keyword normalisation ───────────────────────────────────────────────────

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[।,|!?.;:()]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// ─── Comprehensive Symptom & Clinical Keyword Dictionaries ──────────────────
// Covers Roman Hindi/Hinglish, Devanagari (Hindi/Marathi), Bengali, Tamil, and English

type KeywordGroup =
  | "fever"
  | "chills"
  | "vomiting"
  | "diarrhea"
  | "swelling"
  | "headache"
  | "blurredVision"
  | "lethargic"
  | "notDrinking"
  | "breathlessness"
  | "chestPain"
  | "bleeding"
  | "seizure"
  | "unconscious"
  | "abdomenPain"
  | "fastBreathing"
  | "reducedFetalMovement"
  | "laborPain"
  | "cough"
  | "tbCoughDuration"
  | "dizziness"
  | "bodyAche"
  | "jaundice"
  | "uti"
  | "rashSkin"
  | "earPain"
  | "eyeRedness"
  | "toothache"
  | "acidity"
  | "constipation"
  | "animalBite"
  | "snakeBite"
  | "burn"
  | "injuryFracture"
  | "poisoning"
  | "heatStroke"
  | "pregnant"
  | "child"
  | "diabetes"
  | "bp"
  | "asthma"
  | "medicineGap";

const KEYWORD_MAP: Record<KeywordGroup, string[]> = {
  fever:                ["bukhar", "fever", "बुखार", "jor", "ज्वर", "jwor", "jwar", "tap", "ताप", "kaichal", "garam", "temperature", "taap"],
  chills:               ["thand lag", "kampkampi", "shivering", "chills", "ठंड लग", "कंपकंपी", "kaamp"],
  vomiting:             ["ulti", "vomit", "उल्टी", "बमन", "baman", "omi", "বমি", "vanti", "ubkai", "nausea", "jee machalna"],
  diarrhea:             ["dast", "loose motion", "diarrhea", "दस्त", "julab", "पतला पाखाना", "paykhana", "patla", "pechis", "dysentery"],
  swelling:             ["sujan", "swelling", "सूजन", "phoolna", "फूलना", "suj", "फुगणे", "fuga", "veekkam", "oedema", "edema"],
  headache:             ["sir dard", "sirdard", "sar dard", "headache", "सिर दर्द", "सर दर्द", "matha dard", "matha byatha", "doke dukhne", "talai vali", "migraine"],
  blurredVision:        ["aankhon ke aage andhera", "blurred vision", "dhundhla", "आंखों के आगे अंधेरा", "आँखों के आगे अँधेरा", "andhera chha", "chokhe jhapsha", "kan theriyavillai", "dhundla"],
  lethargic:            ["sust", "lethargic", "kamzor", "सुस्त", "निस्तेज", "thakka", "durbal", "ashakta", "sorvu", "kamzori", "weakness", "thakan", "bejaan"],
  notDrinking:          ["paani nahi pee", "pani nahi pi", "paani nahi", "not drinking", "refusing fluids", "पानी नहीं पी", "दूध नहीं पी", "doodh nahi", "kuch kha pee nahi"],
  breathlessness:       ["saans phoolna", "saans phool", "breathless", "breathlessness", "सांस फूलना", "साँस फूल", "shwas", "dam lagna", "moochu thinaral", "saans lene mein dikkat", "dum ghut"],
  chestPain:            ["seene mein dard", "chhati mein dard", "chest pain", "सीने में दर्द", "छाती में दर्द", "buker byatha", "dil mein dard"],
  bleeding:             ["khoon", "bleeding", "blood", "खून", "रक्त", "rakta", "raktasrav", "ratham", "lahu"],
  seizure:              ["daura", "seizure", "fits", "convulsion", "दौरा", "मिर्गी", "mirgi", "jhhatka", "khichuni", "jhatke"],
  unconscious:          ["behosh", "unconscious", "fainted", "hosh nahi", "बेहोश", "होश नहीं", "gyan harano"],
  abdomenPain:          ["pet dard", "pet mein dard", "abdominal pain", "stomach pain", "stomach ache", "पेट दर्द", "पोटदुखी", "peter byatha", "vayiru vali", "marod", "cramp"],
  fastBreathing:        ["tez saans", "fast breathing", "saans tez", "तेज सांस", "तेज़ साँस", "chest indrawing", "pasli chalna", "पसली चलना"],
  reducedFetalMovement: ["baby movement nahi", "bachche ki harkat nahi", "fetal movement", "बच्चे की हरकत नहीं", "hilna band", "bachcha hil nahi"],
  laborPain:            ["prasav", "labor pain", "delivery pain", "pani ki thaili", "water broke", "प्रसव पीड़ा", "dard uth raha"],
  cough:                ["khansi", "khasi", "cough", "jukam", "zukam", "sardi", "खांसी", "जुकाम", "kashi", "gale mein kharash", "sore throat", "gala dard", "balgam"],
  tbCoughDuration:      ["2 hafte", "do hafte", "2 weeks", "two weeks", "15 din", "mahine se khansi", "khoon ki khansi", "blood in sputum"],
  dizziness:            ["chakkar", "dizzy", "dizziness", "चक्कर", "ghoomna", "sir ghoom"],
  bodyAche:             ["badan dard", "body ache", "jodo mein dard", "joint pain", "kamar dard", "back pain", "बदन दर्द", "जोड़ों में दर्द", "haath pair dard"],
  jaundice:             ["peeliya", "jaundice", "peela peshab", "peeli aankh", "पीलिया", "yellow eyes"],
  uti:                  ["peshab mein jalan", "burning urine", "uti", "peshab ruk", "bar bar peshab", "पेशाब में जलन", "urine infection"],
  rashSkin:             ["daane", "khujli", "rash", "itch", "itching", "daad", "fungal", "skin", "phoda", "funsi", "दाने", "खुजली", "एलर्जी", "allergy"],
  earPain:              ["kaan dard", "kaan mein dard", "ear pain", "earache", "kaan se pani", "कान दर्द"],
  eyeRedness:           ["aankh lal", "red eye", "aankh mein dard", "aankh se pani", "conjunctivitis", "eye infection", "आँख लाल"],
  toothache:            ["daant dard", "daant mein dard", "toothache", "tooth pain", "masoode", "दांत दर्द"],
  acidity:              ["gas", "acidity", "pet mein jalan", "khatti dakar", "heartburn", "indigestion", "अपच", "गैस", "एसिडिटी"],
  constipation:         ["kabz", "constipation", "potty nahi", "latrine nahi", "कब्ज"],
  animalBite:           ["kutte ne kata", "dog bite", "bandar ne kata", "billi ne kata", "animal bite", "janwar ne kata", "कुत्ते ने काटा"],
  snakeBite:            ["saap ne kata", "saanp ne kata", "snake bite", "snakebite", "bichhu", "scorpion", "सांप ने काटा", "बिच्छू"],
  burn:                 ["jal gaya", "jal gayi", "burn", "aag se jala", "garam pani se jala", "छाले", "जल गया"],
  injuryFracture:       ["chot", "injury", "kat gaya", "cut", "wound", "ghav", "haddi", "fracture", "mooch", "sprain", "gir gaya", "accident", "चोट", "घाव"],
  poisoning:            ["zeher", "poison", "khadya vish", "food poisoning", "dawai zyada", "overdose", "कीटनाशक", "pesticide", "ज़हर"],
  heatStroke:           ["loo lag", "heat stroke", "heatstroke", "dhoop se", "लू लग"],
  pregnant:             ["pregnant", "pregnancy", "garbhvati", "गर्भवती", "गर्भ", "pet se", "garbha", "gorbhoboti", "karppini"],
  child:                ["bachcha", "bacha", "bache", "child", "infant", "baby", "बच्चा", "शिशु", "shishu", "mulga", "mulgi", "kuzhandhai", "navjat", "newborn"],
  diabetes:             ["sugar", "diabetes", "शुगर", "मधुमेह", "madhumeh", "insulin", "metformin"],
  bp:                   ["bp", "blood pressure", "ब्लड प्रेशर", "रक्तचाप", "rakta chap", "high pressure", "hypertension"],
  asthma:               ["dama", "asthma", "wheezing", "inhaler", "दमा"],
  medicineGap:          ["khatam", "khatm", "nahi hai", "nahi ho gayi", "dawai nahi", "goli nahi", "tablet nahi", "खतम", "खत्म", "nahi mili", "finished", "out of stock", "stopped"],
};

function has(text: string, key: KeywordGroup): boolean {
  return KEYWORD_MAP[key].some(kw => text.includes(kw));
}

// ─── Name / age extraction ────────────────────────────────────────────────────

function extractName(rawText: string): string {
  const commaIdx = rawText.indexOf(",");
  if (commaIdx > 0) {
    const candidate = rawText.slice(0, commaIdx).trim();
    if (candidate.split(/\s+/).length <= 4 && !/\d/.test(candidate)) {
      return candidate.replace(/\s+(ji|ka|ke|ki|जी|का|के|की)\s*$/i, "").trim();
    }
  }
  const jiMatch = rawText.match(/^([a-zA-Z\u0900-\u097F\u0980-\u09FF\u0B80-\u0BFF]+(?:\s+[a-zA-Z\u0900-\u097F\u0980-\u09FF\u0B80-\u0BFF]+)?)\s+(?:ji|जी)\b/i);
  if (jiMatch) return jiMatch[1].trim();

  const ptMatch = rawText.match(/patient[:\s]+([a-zA-Z\u0900-\u097F\u0980-\u09FF\u0B80-\u0BFF\s]{2,30})/i);
  if (ptMatch) return ptMatch[1].trim();
  return "Unknown Patient";
}

function extractAge(text: string): number | null {
  const yearMatch = text.match(/(\d+)\s*(?:saal|sal|years?|yrs?|वर्ष|साल)\b/i);
  if (yearMatch) return parseInt(yearMatch[1], 10);

  if (!has(text, "pregnant")) {
    const monthMatch = text.match(/(\d+)\s*(?:mahine|maheene|months?|महीने|माह)\b/i);
    if (monthMatch) return 0;
  }
  return null;
}

// ─── Medicine gap extraction (clause-scoped) ──────────────────────────────────

function extractMedicineGaps(rawText: string): string[] {
  const gaps: string[] = [];
  const clauses = rawText
    .toLowerCase()
    .split(/(?:,|\.|;|।|\bpar\b|\blekin\b|\bbut\b|\baur\b|\band\b|\bपर\b|\bलेकिन\b|\bऔर\b)/i)
    .map(c => c.trim())
    .filter(Boolean);

  const gapClauses = clauses.filter(c =>
    KEYWORD_MAP.medicineGap.some(kw => c.includes(kw))
  );

  if (gapClauses.length === 0) return gaps;

  const combinedGapText = gapClauses.join(" ");

  if (/iron|ifa|folic|आयरन|फोलिक/i.test(combinedGapText)) gaps.push("IFA (Iron) tablets");
  if (/sugar|diabetes|metformin|insulin|शुगर|मधुमेह/i.test(combinedGapText)) gaps.push("Diabetes medication");
  if (/(?:\bbp\b|blood pressure|amlodipine|atenolol|ब्लड प्रेशर|रक्तचाप)/i.test(combinedGapText) && !/control/i.test(combinedGapText)) {
    gaps.push("BP medication");
  }
  if (/calcium|कैल्शियम/i.test(combinedGapText)) gaps.push("Calcium tablets");
  if (/thyroid|थायरॉइड/i.test(combinedGapText)) gaps.push("Thyroid medication");
  if (/inhaler|asthma|dama|दमा/i.test(combinedGapText)) gaps.push("Asthma inhaler / medication");
  if (/tb|dots|टीबी/i.test(combinedGapText)) gaps.push("TB DOTS medication");
  if (gaps.length === 0) gaps.push("Prescribed medication (unspecified)");
  return gaps;
}

// ─── Symptom list builder ─────────────────────────────────────────────────────

function buildSymptoms(text: string): string[] {
  const symptoms: string[] = [];
  if (has(text, "fever")) symptoms.push("Fever");
  if (has(text, "chills")) symptoms.push("Chills / Rigors");
  if (has(text, "vomiting")) symptoms.push("Vomiting / Nausea");
  if (has(text, "diarrhea")) symptoms.push("Diarrhea / Loose motions");
  if (has(text, "swelling")) symptoms.push("Swelling / Oedema");
  if (has(text, "headache")) symptoms.push("Headache");
  if (has(text, "blurredVision")) symptoms.push("Blurred vision / visual disturbance");
  if (has(text, "lethargic")) symptoms.push("Lethargy / Weakness");
  if (has(text, "notDrinking")) symptoms.push("Not drinking / refusing fluids");
  if (has(text, "breathlessness")) symptoms.push("Breathlessness");
  if (has(text, "chestPain")) symptoms.push("Chest pain");
  if (has(text, "bleeding")) symptoms.push("Bleeding");
  if (has(text, "seizure")) symptoms.push("Seizure / Convulsion");
  if (has(text, "unconscious")) symptoms.push("Unconsciousness / Fainting");
  if (has(text, "abdomenPain")) symptoms.push("Abdominal pain");
  if (has(text, "fastBreathing")) symptoms.push("Fast breathing / chest indrawing");
  if (has(text, "reducedFetalMovement")) symptoms.push("Reduced fetal movement");
  if (has(text, "laborPain")) symptoms.push("Labor / Delivery pains");
  if (has(text, "cough")) symptoms.push("Cough / Cold / Sore throat");
  if (has(text, "dizziness")) symptoms.push("Dizziness / Lightheadedness");
  if (has(text, "bodyAche")) symptoms.push("Body / Joint pain");
  if (has(text, "jaundice")) symptoms.push("Yellow eyes / Jaundice signs");
  if (has(text, "uti")) symptoms.push("Burning / painful urination");
  if (has(text, "rashSkin")) symptoms.push("Skin rash / Itching");
  if (has(text, "earPain")) symptoms.push("Ear pain / discharge");
  if (has(text, "eyeRedness")) symptoms.push("Red / painful eye");
  if (has(text, "toothache")) symptoms.push("Tooth / gum pain");
  if (has(text, "acidity")) symptoms.push("Acidity / Gas / Heartburn");
  if (has(text, "constipation")) symptoms.push("Constipation");
  if (has(text, "snakeBite")) symptoms.push("Snake / Scorpion bite");
  if (has(text, "animalBite")) symptoms.push("Dog / Animal bite");
  if (has(text, "burn")) symptoms.push("Burn injury");
  if (has(text, "injuryFracture")) symptoms.push("Wound / Injury / Suspected fracture");
  if (has(text, "poisoning")) symptoms.push("Suspected poisoning / Overdose");
  if (has(text, "heatStroke")) symptoms.push("Heat exhaustion / Heatstroke");
  return symptoms;
}

// ─── Category detection ───────────────────────────────────────────────────────

function detectCategory(text: string, age: number | null): Category {
  if (has(text, "pregnant") || has(text, "laborPain")) return "Maternal";
  if (age !== null && age < 5) return "Pediatric";
  if (has(text, "child") && (age === null || age < 12)) return "Pediatric";
  if (has(text, "diabetes") || has(text, "bp") || has(text, "asthma") || /dawai|medicine|tablet|goli|दवाई|गोली/i.test(text)) {
    return "Chronic";
  }
  return "General";
}

// ─── Data-driven rule table ───────────────────────────────────────────────────

type GuidanceKey =
  | "preeclampsia"
  | "maternalHigh"
  | "maternalLabor"
  | "maternalCheck"
  | "pediatricDehydration"
  | "pediatricHigh"
  | "emergencyHigh"
  | "snakeBiteHigh"
  | "poisoningHigh"
  | "animalBiteMedium"
  | "burnCare"
  | "injuryCare"
  | "heatStrokeCare"
  | "tbScreening"
  | "jaundiceCare"
  | "utiCare"
  | "gastroenteritis"
  | "feverCare"
  | "abdomenCare"
  | "respiratoryCare"
  | "skinCare"
  | "earEyeToothCare"
  | "acidityConstipation"
  | "dizzinessWeakness"
  | "medicineGapMedium"
  | "low";

interface TriageRule {
  match: (ctx: { text: string; category: Category; hasMedicineGap: boolean }) => boolean;
  riskLevel: RiskLevel;
  redFlagReason: string;
  guidanceKey: GuidanceKey;
}

const TRIAGE_RULES: TriageRule[] = [
  // ── HIGH RISK EMERGENCIES ──
  {
    match: ({ text }) => has(text, "poisoning"),
    riskLevel: "HIGH",
    redFlagReason: "Suspected Poisoning / Overdose",
    guidanceKey: "poisoningHigh",
  },
  {
    match: ({ text }) => has(text, "snakeBite"),
    riskLevel: "HIGH",
    redFlagReason: "Suspected Venomous Bite (Snake/Scorpion)",
    guidanceKey: "snakeBiteHigh",
  },
  {
    match: ({ text, category }) =>
      category === "Maternal" && has(text, "seizure"),
    riskLevel: "HIGH",
    redFlagReason: "Suspected Eclampsia",
    guidanceKey: "emergencyHigh",
  },
  {
    match: ({ text, category }) =>
      category === "Maternal" &&
      (has(text, "swelling") || has(text, "headache")) &&
      has(text, "blurredVision"),
    riskLevel: "HIGH",
    redFlagReason: "Suspected Pre-eclampsia",
    guidanceKey: "preeclampsia",
  },
  {
    match: ({ text, category }) =>
      category === "Maternal" && has(text, "bleeding"),
    riskLevel: "HIGH",
    redFlagReason: "Suspected Antepartum / Postpartum Haemorrhage",
    guidanceKey: "maternalHigh",
  },
  {
    match: ({ text, category }) =>
      category === "Maternal" && has(text, "reducedFetalMovement"),
    riskLevel: "HIGH",
    redFlagReason: "Suspected Reduced Fetal Movement",
    guidanceKey: "maternalHigh",
  },
  {
    match: ({ text }) => has(text, "laborPain"),
    riskLevel: "HIGH",
    redFlagReason: "Active Labor / Water Break — Urgent Delivery Transfer",
    guidanceKey: "maternalLabor",
  },
  {
    match: ({ text, category }) =>
      category === "Pediatric" &&
      has(text, "fever") &&
      has(text, "vomiting") &&
      (has(text, "lethargic") || has(text, "notDrinking")),
    riskLevel: "HIGH",
    redFlagReason: "Suspected Severe Dehydration",
    guidanceKey: "pediatricDehydration",
  },
  {
    match: ({ text, category }) =>
      category === "Pediatric" && has(text, "fastBreathing"),
    riskLevel: "HIGH",
    redFlagReason: "Suspected Pneumonia",
    guidanceKey: "pediatricHigh",
  },
  {
    match: ({ text }) => has(text, "unconscious") || has(text, "seizure"),
    riskLevel: "HIGH",
    redFlagReason: "Suspected Seizure / Unconsciousness",
    guidanceKey: "emergencyHigh",
  },
  {
    match: ({ text }) => has(text, "chestPain"),
    riskLevel: "HIGH",
    redFlagReason: "Suspected Cardiac Emergency (Chest Pain)",
    guidanceKey: "emergencyHigh",
  },
  {
    match: ({ text }) => has(text, "breathlessness"),
    riskLevel: "HIGH",
    redFlagReason: "Suspected Severe Breathlessness / Respiratory Distress",
    guidanceKey: "emergencyHigh",
  },
  {
    match: ({ text }) => has(text, "bleeding"),
    riskLevel: "HIGH",
    redFlagReason: "Suspected Active Bleeding",
    guidanceKey: "emergencyHigh",
  },

  // ── MEDIUM RISK (Specific Clinical Concerns) ──
  {
    match: ({ text }) => has(text, "animalBite"),
    riskLevel: "MEDIUM",
    redFlagReason: "Animal Bite — Anti-Rabies Vaccine Required",
    guidanceKey: "animalBiteMedium",
  },
  {
    match: ({ text }) => has(text, "heatStroke"),
    riskLevel: "MEDIUM",
    redFlagReason: "Suspected Heat Exhaustion / Heatstroke",
    guidanceKey: "heatStrokeCare",
  },
  {
    match: ({ text }) => has(text, "burn"),
    riskLevel: "MEDIUM",
    redFlagReason: "Burn Injury — Wound Care & Infection Prevention",
    guidanceKey: "burnCare",
  },
  {
    match: ({ text }) => has(text, "injuryFracture"),
    riskLevel: "MEDIUM",
    redFlagReason: "Trauma / Wound / Suspected Fracture",
    guidanceKey: "injuryCare",
  },
  {
    match: ({ text }) => has(text, "cough") && has(text, "tbCoughDuration"),
    riskLevel: "MEDIUM",
    redFlagReason: "Prolonged Cough (>=2 weeks) — TB Screening Needed",
    guidanceKey: "tbScreening",
  },
  {
    match: ({ text }) => has(text, "jaundice"),
    riskLevel: "MEDIUM",
    redFlagReason: "Suspected Jaundice / Liver Evaluation Needed",
    guidanceKey: "jaundiceCare",
  },
  {
    match: ({ text, category }) =>
      category === "Maternal" && (has(text, "swelling") || has(text, "headache") || has(text, "dizziness")),
    riskLevel: "MEDIUM",
    redFlagReason: "Suspected Maternal Hypertension / Anaemia Check",
    guidanceKey: "maternalCheck",
  },
  {
    match: ({ text }) => has(text, "vomiting") || has(text, "diarrhea"),
    riskLevel: "MEDIUM",
    redFlagReason: "Suspected Acute Gastroenteritis / Dehydration Risk",
    guidanceKey: "gastroenteritis",
  },
  {
    match: ({ text }) => has(text, "uti"),
    riskLevel: "MEDIUM",
    redFlagReason: "Suspected Urinary Tract Infection (UTI)",
    guidanceKey: "utiCare",
  },
  {
    match: ({ text }) => has(text, "fever") || has(text, "chills"),
    riskLevel: "MEDIUM",
    redFlagReason: "Suspected Febrile Illness — Rule Out Malaria/Infection",
    guidanceKey: "feverCare",
  },
  {
    match: ({ text }) => has(text, "abdomenPain"),
    riskLevel: "MEDIUM",
    redFlagReason: "Suspected Acute Abdominal Pain — Needs Evaluation",
    guidanceKey: "abdomenCare",
  },
  {
    match: ({ text }) => has(text, "dizziness") || has(text, "lethargic"),
    riskLevel: "MEDIUM",
    redFlagReason: "Suspected Anaemia / BP Fluctuation / Weakness",
    guidanceKey: "dizzinessWeakness",
  },
  {
    match: ({ hasMedicineGap }) => hasMedicineGap,
    riskLevel: "MEDIUM",
    redFlagReason: "Medicine Gap",
    guidanceKey: "medicineGapMedium",
  },

  // ── LOW RISK (Symptom-Specific Guidance) ──
  {
    match: ({ text }) => has(text, "cough"),
    riskLevel: "LOW",
    redFlagReason: "Suspected Upper Respiratory Infection",
    guidanceKey: "respiratoryCare",
  },
  {
    match: ({ text }) => has(text, "rashSkin"),
    riskLevel: "LOW",
    redFlagReason: "Skin Rash / Fungal or Allergic Condition",
    guidanceKey: "skinCare",
  },
  {
    match: ({ text }) => has(text, "earPain") || has(text, "eyeRedness") || has(text, "toothache"),
    riskLevel: "LOW",
    redFlagReason: "Localized ENT / Eye / Dental Symptom",
    guidanceKey: "earEyeToothCare",
  },
  {
    match: ({ text }) => has(text, "acidity") || has(text, "constipation"),
    riskLevel: "LOW",
    redFlagReason: "Mild Digestive / Gastric Discomfort",
    guidanceKey: "acidityConstipation",
  },
];

// ─── Per-language guidance templates ──────────────────────────────────────────

const GUIDANCE: Record<GuidanceKey, Record<LangCode, string>> = {
  preeclampsia: {
    "hi-IN": "माँ को अभी PHC ले जाएँ। उन्हें बायीं करवट लेटाएँ। हालत खराब हो तो 108 पर कॉल करें।",
    "en-IN": "Maa ko abhi PHC le jaayein. Baayi karwat letaayein. Halat kharab ho to 108 call karein.",
    "bn-IN": "এখনই মাকে PHC-তে নিয়ে যান। বাঁ দিকে কাত করে শুইয়ে দিন। অবস্থা খারাপ হলে 108 কল করুন।",
    "mr-IN": "आईला आत्ताच PHC ला घेऊन जा. तिला डाव्या कुशीवर झोपवा. परिस्थिती बिघडल्यास 108 ला फोन करा.",
    "ta-IN": "தாயை இப்போதே PHC-க்கு அழைத்துச் செல்லுங்கள். இடது பக்கமாக படுக்க வையுங்கள். நிலை மோசமானால் 108 அழைக்கவும்.",
  },
  maternalHigh: {
    "hi-IN": "माँ को तुरंत PHC ले जाएँ। 108 पर कॉल करें। उन्हें आराम से रखें।",
    "en-IN": "Maa ko turant PHC le jaayein. 108 call karein. Unhe aaraam se rakhein.",
    "bn-IN": "মাকে এখনই PHC-তে নিয়ে যান। 108 কল করুন। তাকে শান্ত রাখুন।",
    "mr-IN": "आईला ताबडतोब PHC ला घेऊन जा. 108 ला फोन करा. तिला शांत ठेवा.",
    "ta-IN": "தாயை உடனே PHC-க்கு அழைத்துச் செல்லுங்கள். 108 அழைக்கவும்.",
  },
  maternalLabor: {
    "hi-IN": "प्रसव के लिए तुरंत 108/102 एम्बुलेंस बुलाएँ और PHC ले जाएँ। माँ को कुछ खाने-पीने को न दें, बायीं करवट आराम कराएँ।",
    "en-IN": "Prasav ke liye turant 108/102 ambulance bulayein aur PHC le jaayein. Baayi karwat aaraam karayein.",
    "bn-IN": "প্রসবের জন্য অবিলম্বে 108/102 অ্যাম্বুলেন্স ডাকুন এবং PHC-তে নিয়ে যান।",
    "mr-IN": "प्रसूतीसाठी ताबडतोब 108/102 रुग्णवाहिका बोलवा आणि PHC ला घेऊन जा.",
    "ta-IN": "பிரசவத்திற்காக உடனே 108/102 ஆம்புலன்ஸ் அழைத்து PHC-க்கு செல்லவும்.",
  },
  maternalCheck: {
    "hi-IN": "आज ही PHC में BP, हीमोग्लोबिन और पेशाब की जांच करवाएं। बायीं करवट आराम करें। धुंधला दिखे या तेज सिर दर्द हो तो तुरंत 108 कॉल करें।",
    "en-IN": "Aaj hi PHC mein BP, haemoglobin aur urine test karwayein. Baayi karwat aaraam karein. Blurred vision ya tez dard ho to 108 call karein.",
    "bn-IN": "আজই PHC-তে BP, হিমোগ্লোবিন ও প্রস্রাব পরীক্ষা করান। বাঁ দিকে কাত হয়ে বিশ্রাম নিন।",
    "mr-IN": "आजच PHC मध्ये BP, हिमोग्लोबिन व लघवी तपासणी करा. डाव्या कुशीवर विश्रांती घ्या.",
    "ta-IN": "இன்றே PHC-ல் BP, ஹீமோகுளோபின் மற்றும் சிறுநீர் பரிசோதனை செய்யவும். இடது பக்கமாக ஓய்வு எடுக்கவும்.",
  },
  pediatricDehydration: {
    "hi-IN": "बच्चे को अभी PHC ले जाएँ। थोड़ा-थोड़ा ORS पिलाएँ। देरी न करें, जरूरत हो तो 108 कॉल करें।",
    "en-IN": "Bachche ko abhi PHC le jaayein. Thoda thoda ORS pilayein. Deri na karein, 108 call karein.",
    "bn-IN": "শিশুকে এখনই PHC-তে নিয়ে যান। অল্প অল্প করে ORS পান করান। দেরি করবেন না — 108 কল করুন।",
    "mr-IN": "मुलाला ताबडतोब PHC ला घेऊन जा. थोडे थोडे ORS द्या. उशीर करू नका — 108 ला फोन करा.",
    "ta-IN": "குழந்தையை இப்போதே PHC-க்கு அழைத்துச் செல்லுங்கள். சிறிது சிறிதாக ORS கொடுங்கள். 108 அழைக்கவும்.",
  },
  pediatricHigh: {
    "hi-IN": "बच्चे को तुरंत PHC ले जाएँ। सांस बहुत तेज हो तो 108 पर कॉल करें।",
    "en-IN": "Bachche ko turant PHC le jaayein. Saans tez ho to 108 call karein.",
    "bn-IN": "শিশুকে দ্রুত PHC-তে নিয়ে যান। শ্বাস দ্রুত হলে 108 কল করুন।",
    "mr-IN": "मुलाला ताबडतोब PHC ला घेऊन जा. श्वास वेगाने असल्यास 108 ला फोन करा.",
    "ta-IN": "குழந்தையை உடனே PHC-க்கு அழைத்துச் செல்லுங்கள். சுவாசம் வேகமாக இருந்தால் 108 அழைக்கவும்.",
  },
  emergencyHigh: {
    "hi-IN": "तुरंत 108 पर कॉल करें। मरीज को अनावश्यक न हिलाएँ। नजदीकी PHC/अस्पताल ले जाएँ।",
    "en-IN": "Turant 108 call karein. Patient ko bina zaroorat na hilayein. Najdeeki PHC le jaayein.",
    "bn-IN": "তাৎক্ষণিকভাবে 108 কল করুন। রোগীকে অযথা সরাবেন না। নিকটস্থ PHC-তে নিয়ে যান।",
    "mr-IN": "लगेच 108 ला फोन करा. रुग्णाला हलवू नका. जवळच्या PHC मध्ये घेऊन जा.",
    "ta-IN": "உடனடியாக 108 அழைக்கவும். நோயாளியை நகர்த்தாதீர்கள். அருகிலுள்ள PHC-க்கு கொண்டு செல்லுங்கள்.",
  },
  snakeBiteHigh: {
    "hi-IN": "तुरंत 108 कॉल करें और एंटी-वेनम के लिए अस्पताल ले जाएँ। काटे हुए हिस्से को स्थिर रखें, कसकर पट्टी न बांधें और झाड़-फूंक में समय बर्बाद न करें।",
    "en-IN": "Turant 108 call karein aur hospital le jaayein. Kaate hue hisse ko hilne na dein, tight patti na baandhein.",
    "bn-IN": "অবিলম্বে 108 কল করুন এবং অ্যান্টি-ভেনমের জন্য হাসপাতালে নিয়ে যান। আক্রান্ত অঙ্গ নাড়াবেন না।",
    "mr-IN": "लगेच 108 ला फोन करा आणि रुग्णालयात न्या. चावलेला भाग स्थिर ठेवा, घट्ट बांधू नका.",
    "ta-IN": "உடனடியாக 108 அழைத்து மருத்துவமனைக்கு கொண்டு செல்லவும். கடித்த பகுதியை அசைக்காதீர்கள்.",
  },
  poisoningHigh: {
    "hi-IN": "तुरंत 108 कॉल करें और नजदीकी अस्पताल ले जाएँ। जबरदस्ती उल्टी न कराएँ। जहर/दवाई का पैकेट साथ ले जाएँ।",
    "en-IN": "Turant 108 call karein aur hospital le jaayein. Jabardasti ulti na karayein. Dawai/zeher ka packet saath le jaayein.",
    "bn-IN": "অবিলম্বে 108 কল করুন। জোর করে বমি করাবেন না। ওষুধ বা বিষের প্যাকেট সাথে নিয়ে যান।",
    "mr-IN": "लगेच 108 ला फोन करा. जबरदस्ती उलटी करू नका. औषध/विषाचे पाकीट सोबत न्या.",
    "ta-IN": "உடனடியாக 108 அழைக்கவும். கட்டாயப்படுத்தி வாந்தி எடுக்க வைக்காதீர்கள்.",
  },
  animalBiteMedium: {
    "hi-IN": "घाव को तुरंत साबुन और बहते पानी से 15 मिनट तक धोएं। पट्टी न बांधें। आज ही PHC जाकर एंटी-रेबीज टीका (ARV) लगवाएं।",
    "en-IN": "Ghav ko turant saboon aur behte paani se 15 minute dhoyein. Patti na baandhein. Aaj hi PHC jaakar anti-rabies injection lagwayein.",
    "bn-IN": "ক্ষতস্থান সাবান ও জল দিয়ে ১৫ মিনিট ধুয়ে ফেলুন। আজই PHC-তে গিয়ে অ্যান্টি-র‍্যাবিস টিকা নিন।",
    "mr-IN": "जखम साबण आणि वाहत्या पाण्याने १५ मिनिटे धुवा. आजच PHC मध्ये जाऊन अँटी-रेबीज लस घ्या.",
    "ta-IN": "காயத்தை உடனே சோப்பு மற்றும் ஓடும் நீரில் 15 நிமிடம் கழுவவும். இன்றே PHC சென்று ரேபிஸ் தடுப்பூசி போடவும்.",
  },
  burnCare: {
    "hi-IN": "जले हिस्से पर 15-20 मिनट सामान्य ठंडा पानी डालें। टूथपेस्ट, तेल या हल्दी न लगाएँ। साफ कपड़े से ढककर PHC ले जाएँ।",
    "en-IN": "Jale hisse par 15-20 min normal thanda paani daalein. Toothpaste, tel ya haldi na lagayein. Saaf kapde se dhakkar PHC le jaayein.",
    "bn-IN": "পোড়া জায়গায় ১৫-২০ মিনিট সাধারণ ঠান্ডা জল ঢালুন। টুথপেস্ট বা তেল লাগাবেন না। পরিষ্কার কাপড়ে ঢেকে PHC যান।",
    "mr-IN": "भाजलेल्या भागावर १५-२० मिनिटे थंड पाणी ओता. टूथपेस्ट किंवा तेल लावू नका. PHC मध्ये दाखवा.",
    "ta-IN": "தீக்காயம் பட்ட இடத்தில் 15-20 நிமிடம் குளிர்ந்த நீர் ஊற்றவும். டூத்பேஸ்ட்/எண்ணெய் தடவாதீர்கள். PHC செல்லவும்.",
  },
  injuryCare: {
    "hi-IN": "अगर खून बह रहा है तो साफ कपड़े से दबाएं। सूजन/हड्डी में चोट हो तो हिस्सा न हिलाएं। टिटनेस टीका और पट्टी के लिए PHC ले जाएँ।",
    "en-IN": "Khoon beh raha ho to saaf kapde se dabayein. Haddi ki chot ho to hissa na hilayein. Tetanus injection aur patti ke liye PHC le jaayein.",
    "bn-IN": "রক্তপাত হলে পরিষ্কার কাপড় দিয়ে চেপে ধরুন। টিটেনাস টিকা ও ড্রেসিংয়ের জন্য PHC-তে নিয়ে যান।",
    "mr-IN": "रक्तस्राव होत असल्यास स्वच्छ कापडाने दाब द्या. धनुर्वात लस व मलमपट्टीसाठी PHC ला जा.",
    "ta-IN": "இரத்தப்போக்கு இருந்தால் சுத்தமான துணியால் அழுத்தவும். டெட்டனஸ் ஊசி மற்றும் கட்டு போட PHC செல்லவும்.",
  },
  heatStrokeCare: {
    "hi-IN": "मरीज को छाया और ठंडी जगह पर लिटाएँ, गीले कपड़े से शरीर पोंछें और थोड़ा-थोड़ा ORS पिलाएँ। बेहोशी हो तो 108 कॉल करें।",
    "en-IN": "Patient ko chhaya mein litaayein, geele kapde se sharir ponchhein aur ORS pilayein. Behoshi ho to 108 call karein.",
    "bn-IN": "রোগীকে ছায়ায় শুইয়ে দিন, ভেজা কাপড় দিয়ে গা মুছুন এবং ORS খাওয়ান। অজ্ঞান হলে 108 কল করুন।",
    "mr-IN": "रुग्णाला सावलीत झोपवा, ओल्या कापडाने अंग पुसा आणि ORS द्या. बेशुद्ध असल्यास 108 ला फोन करा.",
    "ta-IN": "நோயாளியை நிழலில் படுக்க வைத்து ஈரத் துணியால் துடைக்கவும். ORS கொடுக்கவும்.",
  },
  tbScreening: {
    "hi-IN": "2 हफ्ते से ज्यादा खांसी के लिए आज ही PHC में बलगम (TB) की जांच करवाएं। खांसते समय मुंह ढकें। TB की दवा PHC में मुफ्त मिलती है।",
    "en-IN": "2 hafte se zyada khansi ke liye aaj hi PHC mein balgam (TB) test karwayein. Khaaste samay munh dhakein.",
    "bn-IN": "২ সপ্তাহের বেশি কাশির জন্য আজই PHC-তে কফ (TB) পরীক্ষা করান। কাশির সময় মুখ ঢেকে রাখুন।",
    "mr-IN": "२ आठवड्यांपेक्षा जास्त खोकल्यासाठी आजच PHC मध्ये थुंकी (TB) तपासणी करा.",
    "ta-IN": "2 வாரங்களுக்கு மேல் இருமல் இருந்தால் இன்றே PHC-ல் சளி (TB) பரிசோதனை செய்யவும்.",
  },
  jaundiceCare: {
    "hi-IN": "ताज़ा उबला हुआ पानी पिएं, तला-भुना व भारी खाना बंद करें। बिना डॉक्टर की सलाह के कोई देसी दवा न लें। रक्त जांच के लिए PHC जाएं।",
    "en-IN": "Ubla hua paani piyein, tala-bhuna khana band karein. Bina doctor ke koi dawai na lein. Blood test ke liye PHC jaayein.",
    "bn-IN": "ফোটানো জল পান করুন, ভাজাভুজি ও তেলমশলা বন্ধ করুন। রক্ত পরীক্ষার জন্য PHC-তে যান।",
    "mr-IN": "उकळलेले पाणी प्या, तेलकट खाणे टाळा. रक्ताच्या तपासणीसाठी PHC ला जा.",
    "ta-IN": "கொதித்து ஆறிய நீர் குடியுங்கள், எண்ணெய் உணவுகளை தவிர்க்கவும். இரத்த பரிசோதனைக்கு PHC செல்லவும்.",
  },
  utiCare: {
    "hi-IN": "पर्याप्त साफ पानी पिएं और पेशाब न रोकें। निजी सफाई का ध्यान रखें। पेशाब जांच व सही एंटीबायोटिक के लिए PHC जाएं।",
    "en-IN": "Saaf paani zyada piyein aur peshab na rokein. Urine test aur sahi dawai ke liye aaj PHC jaayein.",
    "bn-IN": "পর্যাপ্ত পরিষ্কার জল পান করুন এবং প্রস্রাব আটকে রাখবেন না। পরীক্ষার জন্য PHC-তে যান।",
    "mr-IN": "पुरेसे स्वच्छ पाणी प्या आणि लघवी रोखू नका. तपासणीसाठी PHC ला जा.",
    "ta-IN": "நிறைய சுத்தமான தண்ணீர் குடியுங்கள். சிறுநீர் பரிசோதனைக்காக PHC செல்லவும்.",
  },
  gastroenteritis: {
    "hi-IN": "तुरंत ORS का घोल थोड़ा-थोड़ा पिलाना शुरू करें। हल्का भोजन (दलिया/चावल का पानी) दें। उल्टी न रुके या कमजोरी बढ़े तो आज ही PHC ले जाएँ।",
    "en-IN": "Turant ORS thoda-thoda pilana shuru karein. Halka khana dein. Ulti/dast na ruke ya susti badhe to aaj hi PHC le jaayein.",
    "bn-IN": "অবিলম্বে অল্প অল্প করে ORS খাওয়ানো শুরু করুন। হালকা খাবার দিন। বমি বা পাতলা পায়খানা না কমলে আজই PHC-তে নিয়ে যান।",
    "mr-IN": "लगेच थोडे थोडे ORS देणे सुरू करा. हलका आहार द्या. उलट्या किंवा जुलाब न थांबल्यास आजच PHC ला जा.",
    "ta-IN": "உடனே சிறிது சிறிதாக ORS கொடுக்கத் தொடங்குங்கள். வாந்தி அல்லது வயிற்றுப்போக்கு நிற்கவில்லை என்றால் இன்றே PHC செல்லவும்.",
  },
  feverCare: {
    "hi-IN": "सामान्य पानी से माथे और शरीर की पट्टी (स्पंजिंग) करें, हल्के कपड़े पहनाएँ। बुखार 2 दिन से ज्यादा रहे तो मलेरिया/जांच के लिए PHC ले जाएँ।",
    "en-IN": "Normal paani se patti (tepid sponging) karein, halke kapde pehnayein. Bukhar 2 din se zyada rahe to malaria/test ke liye PHC le jaayein.",
    "bn-IN": "সাধারণ জল দিয়ে গা ও কপাল মুছিয়ে দিন, হালকা পোশাক পরান। ২ দিনের বেশি জ্বর থাকলে ম্যালেরিয়া পরীক্ষার জন্য PHC-তে নিয়ে যান।",
    "mr-IN": "साध्या पाण्याने अंग पुसून काढा, हलके कपडे घाला. २ दिवसांपेक्षा जास्त ताप राहिल्यास PHC मध्ये तपासणी करा.",
    "ta-IN": "சாதாரண நீரில் துணியால் உடலைத் துடைக்கவும். காய்ச்சல் 2 நாட்களுக்கு மேல் நீடித்தால் PHC-ல் பரிசோதனை செய்யவும்.",
  },
  abdomenCare: {
    "hi-IN": "बिना डॉक्टर की सलाह के कोई दर्द की गोली न दें। मरीज को आराम कराएं। दर्द तेज हो, बुखार या उल्टी आए तो तुरंत PHC ले जाएँ।",
    "en-IN": "Bina doctor ki salah ke painkiller na dein. Patient ko aaraam karayein. Tez dard, bukhar ya ulti ho to turant PHC le jaayein.",
    "bn-IN": "ডাক্তারের পরামর্শ ছাড়া কোনো ব্যথার ওষুধ দেবেন না। বিশ্রাম দিন। ব্যথা তীব্র হলে বা জ্বর/বমি থাকলে দ্রুত PHC-তে নিয়ে যান।",
    "mr-IN": "डॉक्टरांच्या सल्ल्याशिवाय वेदनाशामक गोळी देऊ नका. तीव्र वेदना, ताप किंवा उलटी असल्यास लगेच PHC ला जा.",
    "ta-IN": "மருத்துவர் ஆலோசனையின்றி வலி மாத்திரை கொடுக்காதீர்கள். வலி அதிகமானால் அல்லது காய்ச்சல்/வாந்தி இருந்தால் உடனே PHC செல்லவும்.",
  },
  respiratoryCare: {
    "hi-IN": "गुनगुना पानी और भाप दें, धूल व धुएं से दूर रखें। खांसी 2 हफ्ते से ज्यादा रहे या सांस तेज चले तो PHC में जांच कराएं।",
    "en-IN": "Gunguna paani aur bhaap dein, dhuen se door rakhein. Khansi 2 hafte se zyada rahe ya saans tez chale to PHC dikhayein.",
    "bn-IN": "হালকা গরম জল ও ভাপ দিন, ধোঁয়া থেকে দূরে রাখুন। ২ সপ্তাহের বেশি কাশি থাকলে PHC-তে পরীক্ষা করান।",
    "mr-IN": "कोमट पाणी व वाफ द्या, धुरापासून दूर ठेवा. २ आठवड्यांपेक्षा जास्त खोकला राहिल्यास PHC मध्ये दाखवा.",
    "ta-IN": "வெதுவெதுப்பான நீர் மற்றும் நீராவி கொடுக்கவும். இருமல் 2 வாரங்களுக்கு மேல் நீடித்தால் PHC-ல் பரிசோதனை செய்யவும்.",
  },
  skinCare: {
    "hi-IN": "प्रभावित हिस्से को साफ और सूखा रखें, खरोंचें नहीं। साबुन व तौलिया अलग रखें। आराम न मिले तो PHC से मलहम लें।",
    "en-IN": "Skin ko saaf aur sookha rakhein, khujayein nahi. Tauliya alag rakhein. PHC se sahi malham/dawai lein.",
    "bn-IN": "আক্রান্ত স্থান পরিষ্কার ও শুকনো রাখুন, চুলকাবেন না। PHC থেকে সঠিক মলম সংগ্রহ করুন।",
    "mr-IN": "प्रभावित त्वचा स्वच्छ व कोरडी ठेवा, खाजवू नका. PHC मधून योग्य मलम घ्या.",
    "ta-IN": "தோலை சுத்தமாகவும் உலர்ந்ததாகவும் வைத்திருங்கள், சொறியாதீர்கள். PHC-ல் களிம்பு வாங்கவும்.",
  },
  earEyeToothCare: {
    "hi-IN": "कान या आँख में बिना डॉक्टर की सलाह के कोई तेल या घरेलू बूंद न डालें। साफ कपड़े से पोंछें और आज PHC में दिखाएं।",
    "en-IN": "Kaan ya aankh mein bina doctor ke koi tel ya boond na daalein. Saaf kapde se ponchhein aur PHC dikhayein.",
    "bn-IN": "কান বা চোখে ডাক্তারের পরামর্শ ছাড়া কোনো তেল বা ড্রপ দেবেন না। আজই PHC-তে দেখান।",
    "mr-IN": "कान किंवा डोळ्यात डॉक्टरांच्या सल्ल्याशिवाय तेल/थेंब टाकू नका. आजच PHC मध्ये दाखवा.",
    "ta-IN": "காது அல்லது கண்ணில் மருத்துவர் ஆலோசனையின்றி எண்ணெய்/சொட்டு மருந்து போடாதீர்கள். PHC செல்லவும்.",
  },
  acidityConstipation: {
    "hi-IN": "मसालेदार व तला खाना कम करें, भोजन के बाद थोड़ा टहलें और हरी सब्जी/फाइबर खाएं। तकलीफ बनी रहे तो PHC में दिखाएं।",
    "en-IN": "Masaledar khana kam karein, khane ke baad thoda tehlein aur hari sabzi/fiber khayein. Takleef rahe to PHC dikhayein.",
    "bn-IN": "মশলাদার ও ভাজা খাবার কমান, সবুজ শাকসবজি ও ফাইবার খান। সমস্যা থাকলে PHC-তে দেখান।",
    "mr-IN": "मसालेदार खाणे कमी करा, हिरव्या भाज्या व फायबर खा. त्रास राहिल्यास PHC मध्ये दाखवा.",
    "ta-IN": "காரமான உணவுகளை குறைத்து காய்கறிகள்/நார்ச்சத்து சாப்பிடுங்கள். தொடர்ந்தால் PHC செல்லவும்.",
  },
  dizzinessWeakness: {
    "hi-IN": "मरीज को बैठाएं या लेटाएं, हल्का नमक-चीनी/ORS और पौष्टिक आहार दें। हीमोग्लोबिन और BP की जांच के लिए आज PHC जाएं।",
    "en-IN": "Patient ko bithayein/litaayein, ORS aur paushtik aahar dein. Haemoglobin aur BP check ke liye aaj PHC jaayein.",
    "bn-IN": "রোগীকে বসিয়ে বা শুইয়ে দিন, ORS ও পুষ্টিকর খাবার দিন। হিমোগ্লোবিন ও BP পরীক্ষার জন্য PHC যান।",
    "mr-IN": "रुग्णाला बसवा किंवा झोपवा, ORS व पौष्टिक आहार द्या. हिमोग्लोबिन व BP तपासणीसाठी PHC ला जा.",
    "ta-IN": "நோயாளியை அமர வைத்து ORS மற்றும் சத்தான உணவு கொடுக்கவும். ஹீமோகுளோபின்/BP பரிசோதனைக்கு PHC செல்லவும்.",
  },
  medicineGapMedium: {
    "hi-IN": "आज ही PHC जाकर छूटी हुई दवाई लें। डॉक्टर से नियमित खुराक के बारे में बात करें और दवाई बीच में न रोकें।",
    "en-IN": "Aaj hi PHC jaakar chhooti hui dawai lein. Doctor se regular dose ke baare mein baat karein aur dawai beech mein na rokein.",
    "bn-IN": "আজই PHC-তে গিয়ে বাদ পড়া ওষুধ সংগ্রহ করুন। নিয়মিত ওষুধ খাওয়া বন্ধ করবেন না।",
    "mr-IN": "आजच PHC ला जाऊन चुकलेले औषध घ्या. डॉक्टरांच्या सल्ल्याशिवाय औषध बंद करू नका.",
    "ta-IN": "இன்றே PHC-க்கு சென்று விடுபட்ட மருந்தை வாங்குங்கள். மருந்தை இடையில் நிறுத்தாதீர்கள்.",
  },
  low: {
    "hi-IN": "लक्षणों पर नजर रखें और आराम करें। कोई नया लक्षण दिखे या तकलीफ बढ़े तो तुरंत PHC में दिखाएं।",
    "en-IN": "Lakshan par nazar rakhein aur aaraam karein. Koi naya lakshan dikhe ya takleef badhe to turant PHC dikhayein.",
    "bn-IN": "লক্ষণগুলোর দিকে নজর রাখুন ও বিশ্রাম নিন। নতুন কোনো উপসর্গ দেখা দিলে দ্রুত PHC-তে যান।",
    "mr-IN": "लक्षणांवर लक्ष ठेवा आणि विश्रांती घ्या. नवीन त्रास जाणवल्यास त्वरित PHC मध्ये दाखवा.",
    "ta-IN": "அறிகுறிகளைக் கவனிக்கவும் மற்றும் ஓய்வெடுக்கவும். புதிய அறிகுறி தோன்றினால் உடனே PHC செல்லவும்.",
  },
};

function getGuidance(key: GuidanceKey, lang: LangCode, isEnglishOnly = false): string {
  if (isEnglishOnly) {
    const englishSteps: Record<GuidanceKey, string> = {
      preeclampsia: "Take the patient to PHC immediately. Keep her lying on her left side. Call 108 if symptoms worsen.",
      maternalHigh: "Take the patient to PHC immediately. Call 108 for ambulance support. Keep her calm and resting.",
      maternalLabor: "Call 108/102 ambulance immediately for safe delivery at PHC. Keep mother lying on her left side.",
      maternalCheck: "Visit PHC today for BP, hemoglobin, and urine protein check. Rest on left side; call 108 if blurred vision starts.",
      pediatricDehydration: "Take the child to PHC immediately. Offer small sips of ORS. Call 108 if drowsy or worsening.",
      pediatricHigh: "Take the child to PHC immediately. Call 108 if breathing worsens. Keep the child warm and calm.",
      emergencyHigh: "Call 108 immediately. Keep the patient still and safe. Arrange urgent PHC transfer.",
      snakeBiteHigh: "Call 108 immediately for anti-venom hospital care. Keep the bitten limb immobilized; do not tie tight tourniquets.",
      poisoningHigh: "Call 108 immediately for hospital care. Do not induce vomiting. Bring the container/packet with you.",
      animalBiteMedium: "Wash the wound immediately with soap and running water for 15 minutes. Do not bandage; visit PHC today for anti-rabies vaccine.",
      burnCare: "Pour cool running water on the burn for 15–20 minutes. Do not apply toothpaste or oil. Cover cleanly and visit PHC.",
      injuryCare: "Apply firm clean cloth pressure if bleeding. Keep suspected fractures still; visit PHC for dressing and tetanus shot.",
      heatStrokeCare: "Move to shade, sponge with cool water, and give ORS sips. Call 108 immediately if unconscious.",
      tbScreening: "Visit PHC today for sputum TB testing. Cover mouth while coughing; TB treatment is free at PHC.",
      jaundiceCare: "Drink boiled water and avoid oily/fried foods. Do not take unprescribed herbal remedies; visit PHC for blood test.",
      utiCare: "Drink adequate clean water and do not hold urine. Visit PHC today for urine test and prescribed antibiotics.",
      gastroenteritis: "Start small, frequent sips of ORS immediately and give soft food. Visit PHC today if vomiting/loose motions persist.",
      feverCare: "Do tepid water sponging and dress lightly. Visit PHC for malaria/infection testing if fever lasts over 2 days.",
      abdomenCare: "Do not give unprescribed painkillers. Keep patient resting and go to PHC urgently if pain worsens or fever/vomiting occurs.",
      respiratoryCare: "Give warm fluids and steam, avoid smoke/dust. Visit PHC if cough lasts over 2 weeks or breathing gets fast.",
      skinCare: "Keep skin clean and dry, avoid scratching, and use separate towels. Get proper ointment from PHC.",
      earEyeToothCare: "Do not put oil or home drops into ear or eye. Wipe gently with clean cloth and visit PHC today.",
      acidityConstipation: "Reduce spicy/fried food, walk lightly after meals, and eat green vegetables/fiber. Visit PHC if persistent.",
      dizzinessWeakness: "Sit or lie down safely, take ORS and nutritious food. Visit PHC today for hemoglobin and BP check.",
      medicineGapMedium: "Visit the PHC today to refill the missing medication. Do not skip doses without doctor advice.",
      low: "Monitor symptoms closely and rest. Visit the PHC promptly if discomfort increases or any new symptom appears.",
    };
    return englishSteps[key];
  }
  return GUIDANCE[key][lang] ?? GUIDANCE[key]["en-IN"];
}

// ─── Main parser ──────────────────────────────────────────────────────────────

export function parseLocal(rawText: string, lang: LangCode, isEnglishOnly = false): TriageResult {
  const text = normalize(rawText);
  const name = extractName(rawText);
  const age = extractAge(text);
  const category = detectCategory(text, age);
  const symptoms = buildSymptoms(text);
  const medicineGaps = extractMedicineGaps(rawText);
  const hasMedicineGap = medicineGaps.length > 0;

  const matchedRule = TRIAGE_RULES.find(rule =>
    rule.match({ text, category, hasMedicineGap })
  );

  const riskLevel: RiskLevel = matchedRule ? matchedRule.riskLevel : "LOW";
  const redFlagReason = matchedRule ? matchedRule.redFlagReason : "None";
  const guidanceKey: GuidanceKey = matchedRule ? matchedRule.guidanceKey : "low";

  if (hasMedicineGap && symptoms.length === 0) {
    medicineGaps.forEach(mg => symptoms.push(`${mg} gap`));
  }

  return {
    patientName: name,
    age,
    category,
    symptomsEnglish: symptoms.length > 0 ? symptoms : ["General discomfort / checkup"],
    medicineGaps,
    riskLevel,
    redFlagReason,
    spokenGuidanceLocal: getGuidance(guidanceKey, lang, isEnglishOnly),
    source: "local",
  };
}
