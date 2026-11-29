# ASHA-Vaani 🩺🎙️

> **Voice-first regional clinical intake and triage co-pilot for India's ASHA workers and Primary Health Centres (PHCs).**

Built for the Scaler Hackathon — a fully offline-capable, Hinglish/multilingual progressive web app that lets frontline health workers capture patient notes by voice, get instant AI triage, and share structured referrals via WhatsApp.

---

## 🚀 Quick Start

```bash
cd asha-vaani
cp .env.example .env   # Optional: add your OpenRouter API key
npm install
npm run dev            # → http://localhost:5173
npm run build          # Production build (must pass 0 errors)
npm run preview        # Preview production build
```

### 🐳 Run with Docker Compose (One Command)

```bash
docker compose up --build   # → http://localhost:5173
```

> Works out of the box with zero additional steps (optional: set `VITE_OPENROUTER_API_KEY` in `.env` or environment before running).

### ☁️ Deploy Securely on Vercel (API Key Hidden on Server)

1. Import this repository in Vercel.
2. Go to **Project Settings → Environment Variables** and add:
   - **Key:** `OPENROUTER_API_KEY`
   - **Value:** your `sk-or-v1-...` OpenRouter key
3. Deploy — `/api/triage` keeps the key strictly server-side so it is never exposed in the browser bundle or GitHub.

---

## 🎬 Demo Script (3 Scenarios)

Open the app at **http://localhost:5173** in a Chromium-based browser (Chrome/Edge — required for Web Speech API).

### Scenario 1 — High-Risk Maternal (Hindi)
1. Tap **Demo Scenario 1** ("High-Risk Maternal")
2. App auto-fills: *"Sunita Devi, 26 saal, 8 mahine ki pregnant…"*
3. Analysis runs → **HIGH risk** triage card appears
4. Expect: `Maternal` category · `Suspected Pre-eclampsia` · IFA gap · pulsing red emergency banner · "Call 108" `tel:` link

### Scenario 2 — Pediatric Red-Flag (Hinglish)
1. Tap **Demo Scenario 2** ("Pediatric Red-Flag")
2. App auto-fills: *"Rohan, 3 saal, 2 din se tez bukhar…"*
3. Analysis → **HIGH risk** · `Pediatric` · `Suspected Severe Dehydration`

### Scenario 3 — Chronic Follow-up (Hindi)
1. Tap **Demo Scenario 3** ("Chronic Follow-up")
2. App auto-fills: *"Rameshwar ji, 58 saal, BP control mein hai…"*
3. Analysis → **MEDIUM risk** · `Chronic` · `Medicine Gap` · Diabetes medication listed

---

## 🗂️ Architecture

```
src/
├── App.tsx                   Main orchestrator — tabs, state, event handlers
├── main.tsx                  React root mount
├── index.css                 Tailwind + custom animations (soundwave, pulse, speak)
│
├── components/
│   ├── Header.tsx            Sticky header: title, online pill, settings gear
│   ├── BottomNav.tsx         Fixed 3-tab bar: Record | Visit Log | PHC Brief
│   ├── LanguagePills.tsx     Horizontal scrolling language selector
│   ├── MicButton.tsx         140px circular mic with pulsing rings
│   ├── Soundwave.tsx         5-bar animated equaliser (CSS keyframes)
│   ├── TranscriptBox.tsx     Editable textarea with interim voice overlay
│   ├── DemoScenarios.tsx     3 one-tap scenario cards with auto-analyze
│   ├── TriageCard.tsx        Full result card: badge, symptoms, guidance, actions
│   ├── EmergencyBanner.tsx   Pulsing red banner + tel:108 link (HIGH only)
│   ├── Toast.tsx             Accessible aria-live toast notification
│   ├── SettingsModal.tsx     OpenRouter API key management (password input, show/hide)
│   ├── VisitLog.tsx          KPI chips + filter pills + visit list
│   ├── VisitItem.tsx         Expandable visit card with delete
│   └── PHCBrief.tsx          End-of-day doctor handover + copy/WhatsApp
│
└── lib/
    ├── types.ts              Core TypeScript types (TriageResult, Visit, etc.)
    ├── storage.ts            Safe localStorage helpers (silent on quota error)
    ├── seed.ts               2 pre-seeded visits (1 HIGH maternal, 1 MEDIUM chronic)
    ├── triageParser.ts       Offline rule-based parser (Hindi/Hinglish/Devanagari)
    ├── openrouterClient.ts   OpenRouter AI client with JSON response parsing
    ├── analyze.ts            Hybrid engine: OpenRouter → local fallback
    ├── speech.ts             Web Speech API wrapper (continuous, auto-restart)
    ├── tts.ts                speechSynthesis with lang-matched voice selection
    └── whatsapp.ts           Referral slip builder + wa.me link + clipboard copy
```

---

## 🧠 Hybrid Triage Engine

```
analyze(text, lang)
  ├── if OpenRouter API key configured (.env or localStorage)
  │     → callOpenRouter(text, lang, key)  [REST: OpenRouter chat/completions]
  │         ✓ success → TriageResult { source: "openrouter" }
  │         ✗ failure → fall back silently → "Used offline parser" note
  └── else
        → parseLocal(text, lang)         [instant, fully offline]
              → TriageResult { source: "local" }
```

### Local Parser Logic
| Condition | Risk | Reason |
|-----------|------|--------|
| Pregnant + swelling + (headache OR blurred vision) | HIGH | Suspected Pre-eclampsia |
| Pregnant + bleeding | HIGH | Suspected APH |
| Pregnant + seizure | HIGH | Suspected Eclampsia |
| Child + fever + vomiting + (lethargy OR not drinking) | HIGH | Suspected Severe Dehydration |
| Child + fast breathing | HIGH | Suspected Pneumonia |
| Seizure, chest pain, breathlessness, heavy bleeding | HIGH | Emergency |
| Medicine khatam/finished | MEDIUM | Medicine Gap |
| No flags | LOW | — |

---

## 🌐 Language Support

| Code | Language | Script |
|------|----------|--------|
| `hi-IN` | Hindi | हिन्दी |
| `en-IN` | Hinglish | Hinglish |
| `bn-IN` | Bengali | বাংলা |
| `mr-IN` | Marathi | मराठी |
| `ta-IN` | Tamil | தமிழ் |

Guidance templates exist for all 5 languages × 7 risk rule types.

---

## 📱 Browser Compatibility

| Feature | Chrome/Edge | Firefox | Safari iOS |
|---------|-------------|---------|------------|
| Voice Input | ✅ Full | ❌ Graceful fallback | ⚠️ Limited |
| TTS Playback | ✅ | ✅ | ✅ |
| Offline Analysis | ✅ | ✅ | ✅ |
| WhatsApp Share | ✅ | ✅ | ✅ |

> Firefox users see: *"Voice not supported in this browser. Type, use dictation (e.g., Wispr Flow), or try a Demo Scenario."*

---

## 🔒 Privacy

- **No data leaves the device** unless an OpenRouter API key is configured.
- API key stored only in `.env` / `localStorage` on the user's own device.
- All triage, visits, and transcripts remain local.
- OpenRouter key can be removed at any time from Settings.

---

## ♿ Accessibility

- All interactive elements ≥ 48px touch targets
- `aria-label`, `aria-live`, `aria-pressed`, `aria-expanded`, `aria-current`
- `prefers-reduced-motion` respected — all animations disabled
- AA+ contrast ratios throughout
- Keyboard navigable (all buttons, modals)

---

## ⚠️ Disclaimer

> *Decision-support only. Not a diagnosis. In emergencies, call **108**.*
