/**
 * Sakhi AI Knowledge Base & Response Engine
 * Sakhi (सखी) is an empathetic, evidence-informed health companion for PCOS awareness,
 * lifestyle support, and clinical consultation preparation.
 */
import { getApiBaseUrl } from '@/config/env';
import { CycleInsight, PeriodEntry } from '@/services/periodTracker';

export interface ChatMessage {
  id: string;
  sender: 'user' | 'sakhi';
  text: string;
  timestamp: number;
  suggestions?: string[];
  source?: 'llm' | 'local';
}

export const INITIAL_SUGGESTIONS = [
  'Summarize my reports & cycle records',
  'What should I do based on my scan?',
  'Analyze my period tracker history',
  'What foods should I eat or avoid?',
  'What exercises help with PCOS?',
  'What should I ask my gynecologist?',
];

export const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'welcome_1',
    sender: 'sakhi',
    text: "Hello! I am Sakhi (सखी), your PCOS health companion and friend. 🌸\n\nI can help you with:\n• 🩸 Understanding and tracking your cycle\n• 🥗 Anti-inflammatory diet & nutrition\n• 🧘‍♀️ PCOS-friendly exercise routines\n• 🔬 Ultrasound screening results\n• 📋 Doctor appointment preparation\n\nHow can I support you today?",
    timestamp: Date.now(),
    suggestions: INITIAL_SUGGESTIONS,
  },
];

export interface ContextData {
  userName?: string;
  prediction?: string;
  confidence?: number;
  pcosProb?: number;
  normalProb?: number;
  age?: number;
  weight?: number;
  symptoms?: string;
  cycleInsights?: CycleInsight;
  recentPeriods?: PeriodEntry[];
}

function buildRecordSnapshot(context?: ContextData): string {
  if (!context) return '';
  const lines: string[] = [];
  if (context.prediction) {
    const probText =
      context.pcosProb !== undefined && context.normalProb !== undefined
        ? ` (PCOS: ${context.pcosProb.toFixed(1)}%, Normal: ${context.normalProb.toFixed(1)}%)`
        : '';
    lines.push(`• 🔬 **Ultrasound Report:** **${context.prediction}** — ${context.confidence?.toFixed(1) ?? '—'}% confidence${probText}`);
  }
  if (context.age || context.weight) {
    lines.push(`• 👤 **Clinical Vitals:** Age ${context.age ?? '—'} yrs, Weight ${context.weight ?? '—'} kg`);
  }
  if (context.symptoms && context.symptoms !== 'None') {
    lines.push(`• 🩺 **Reported Symptoms:** ${context.symptoms}`);
  }
  const ci = context.cycleInsights;
  if (ci && ci.totalCycles > 0) {
    lines.push(`• 📅 **Period Records:** ${ci.totalCycles} cycle(s) logged • Last start: **${ci.lastPeriodStart}**`);
    if (ci.averageCycleLength) {
      lines.push(
        `• 📊 **Cycle Pattern:** Avg **${ci.averageCycleLength} days** (${ci.shortestCycle}–${ci.longestCycle}d) — **${ci.isIrregular ? 'Irregular' : 'Regular'}**`
      );
    }
    if (ci.nextPredictedStart) {
      lines.push(`• 🔮 **Next Predicted Period:** ${ci.nextPredictedStart}`);
    }
  }
  return lines.join('\n');
}

/**
 * Generates an empathetic, evidence-based response from Sakhi,
 * fetching and citing the user's live ultrasound report and period tracker records.
 */
export function generateSakhiResponse(userMessage: string, context?: ContextData): { reply: string; suggestions?: string[] } {
  const query = userMessage.toLowerCase().trim();
  const greeting = context?.userName ? `${context.userName}, ` : '';
  const snapshot = buildRecordSnapshot(context);

  // 0. Fetch & Explain User's Live Reports & Period Records
  if (
    query.includes('report') ||
    query.includes('record') ||
    query.includes('my result') ||
    query.includes('my scan') ||
    query.includes('my period') ||
    query.includes('my cycle') ||
    query.includes('summarize') ||
    query.includes('based on my') ||
    query.includes('analyze my')
  ) {
    const hasScan = Boolean(context?.prediction);
    const hasPeriods = Boolean(context?.cycleInsights && context.cycleInsights.totalCycles > 0);

    if (!hasScan && !hasPeriods) {
      return {
        reply: `${greeting}I checked your records, and you don't have an ultrasound screening report or logged period dates in this session yet. 📋\n\n**To let me personalize your guidance:**\n1. Run a scan in **Ultrasound Screening** so I can read your confidence score & Grad-CAM report.\n2. Add your period start date in **Period Tracker** so I can analyze your cycle regularity.`,
        suggestions: [
          'How do I track my periods?',
          'Explain ultrasound signs of PCOS',
          'What exercises help with PCOS?',
        ],
      };
    }

    const isPcos = context?.prediction === 'PCOS Detected';
    const isIrregular = Boolean(context?.cycleInsights?.isIrregular);

    let interpretation = '';
    if (hasScan) {
      interpretation += isPcos
        ? `\n\n🔬 **What Your Ultrasound Report Means:**\nYour scan flagged **PCOS Detected** (${context?.confidence?.toFixed(1)}% confidence). Under the **Rotterdam Criteria**, ultrasound morphology is 1 of 3 diagnostic pillars (alongside irregular periods and elevated androgens/acne/hirsutism).`
        : `\n\n🔬 **What Your Ultrasound Report Means:**\nYour scan showed **No PCOS** (${context?.confidence?.toFixed(1)}% confidence). However, PCOS can still be diagnosed clinically if you experience irregular cycles and hormonal symptoms.`;
    }
    if (hasPeriods) {
      interpretation += isIrregular
        ? `\n\n📅 **What Your Period Records Show:**\nYour logged cycles vary between **${context?.cycleInsights?.shortestCycle}–${context?.cycleInsights?.longestCycle} days** (average ${context?.cycleInsights?.averageCycleLength}d), which falls outside the typical 21–35 day window and is a key PCOS indicator to share with your gynecologist.`
        : context?.cycleInsights?.averageCycleLength
          ? `\n\n📅 **What Your Period Records Show:**\nYour average cycle length is **${context.cycleInsights.averageCycleLength} days** (regular 21–35 day range). Keep logging dates each month so we catch any shifts early.`
          : `\n\n📅 **What Your Period Records Show:**\nYou have **1 period date** logged (${context?.cycleInsights?.lastPeriodStart}). Add one more cycle date in Period Tracker to calculate your average cycle length and regularity.`;
    }

    return {
      reply: `Here is what I fetched from your live **PCOSDetect Records**, ${context?.userName || 'friend'}:\n\n${snapshot}${interpretation}\n\n💡 **Recommended Next Steps:**\n• Share this summary & your Grad-CAM heatmap with your gynecologist.\n• Try the **Animated PCOS Exercises** (Butterfly Pose & Post-Meal Walk) in the Tracker → Exercise tab.`,
      suggestions: [
        'What should I ask my gynecologist?',
        'What foods should I eat or avoid?',
        'What exercises help with PCOS?',
      ],
    };
  }

  // 1. Ultrasound scan & results context
  if (
    query.includes('ultrasound') ||
    query.includes('scan') ||
    query.includes('heatmap') ||
    query.includes('grad-cam') ||
    query.includes('result') ||
    query.includes('my test')
  ) {
    let contextNote = '';
    if (context?.prediction) {
      contextNote = `\n\n📌 Regarding your recent screening in the app: It indicated **${context.prediction}** (${context.confidence?.toFixed(1)}% confidence). Remember that an AI scan is a screening indicator to share with your gynecologist, not a final clinical diagnosis.`;
    }

    return {
      reply: `In pelvic ultrasound for PCOS, doctors look for specific anatomical features under the **Rotterdam Criteria**:${contextNote}

1. **Antral Follicle Count (AFC)**: Presence of 20 or more small, immature follicles (2–9 mm diameter) per ovary.
2. **"String of Pearls" Sign**: Follicles arranged peripherally around an enlarged, echogenic central stroma.
3. **Ovarian Volume**: Enlarged ovary volume (>10 cm³ or mL) without a dominant active cyst.

💡 **Explainability Note**: The Grad-CAM heatmap in PCOSDetect highlights regions (stroma and follicle clusters) that most influenced the CNN model's feature extraction.`,
      suggestions: [
        'What should I ask my gynecologist?',
        'What foods should I eat or avoid?',
        'How does insulin resistance link to PCOS?',
      ],
    };
  }

  // 2. Nutrition and Diet
  if (
    query.includes('diet') ||
    query.includes('food') ||
    query.includes('eat') ||
    query.includes('nutrition') ||
    query.includes('sugar') ||
    query.includes('dairy') ||
    query.includes('meal') ||
    query.includes('tea')
  ) {
    return {
      reply: `Nutrition is one of the most powerful tools for managing PCOS naturally. Here are evidence-backed dietary strategies:

🥗 **What to Focus On:**
- **Low Glycemic Index (GI) Carbohydrates**: Rolled oats, quinoa, lentils, chickpeas, and sweet potatoes help prevent insulin spikes.
- **Healthy Fats**: Avocado, extra virgin olive oil, walnuts, chia seeds, and wild salmon support hormone synthesis.
- **Abundant Fiber**: Leafy greens (spinach, kale), broccoli, berries, and flaxseeds feed the gut microbiome and clear excess estrogen.
- **Lean Protein**: Tofu, paneer, eggs, pulses, and lean poultry at every meal to stabilize blood sugar.

🍵 **Special PCOS Helpers:**
- **Spearmint Tea**: 1–2 cups daily has been clinically shown to help reduce excess androgens (helping with facial hair and acne).
- **Cinnamon & Fenugreek (Methi)**: Can aid insulin sensitivity.

⚠️ **What to Moderate:**
- Refined flours (maida), sugary sodas, packaged pastries, and trans fats, which trigger systemic inflammation.`,
      suggestions: [
        'What exercises help with PCOS?',
        'Supplements like Inositol?',
        'Why does PCOS cause irregular periods?',
      ],
    };
  }

  // 3. Exercise and Workouts
  if (
    query.includes('exercise') ||
    query.includes('workout') ||
    query.includes('gym') ||
    query.includes('cardio') ||
    query.includes('yoga') ||
    query.includes('weight loss') ||
    query.includes('lose weight')
  ) {
    return {
      reply: `For PCOS, **how** you exercise matters just as much as how often. The goal is improving insulin sensitivity without elevating chronic cortisol (stress hormone):

💪 **1. Strength & Resistance Training (2–3x/week)**:
- Building muscle is the best way to clear glucose from your bloodstream naturally.
- Dumbbells, resistance bands, or bodyweight exercises (squats, lunges, push-ups).

🚶‍♀️ **2. Low-Intensity Steady State (LISS)**:
- Daily 30–45 minute brisk walks, especially a 10-minute stroll right after meals.
- Keeps cortisol low while lowering post-meal glucose spikes.

🧘‍♀️ **3. Mindful Movement & Yoga**:
- Helps calm the autonomic nervous system and lower adrenal androgen production.
- Poses like Supta Baddha Konasana (Reclining Bound Angle) and Malasana (Garland Pose) improve pelvic circulation.

⚠️ **Caution with Intense HIIT**: Excessive high-intensity cardio every day can spike cortisol, which can worsen stubborn belly fat. Balance is key!`,
      suggestions: [
        'What foods should I eat or avoid?',
        'How does insulin resistance link to PCOS?',
        'What should I ask my gynecologist?',
      ],
    };
  }

  // 4. Symptoms: Irregular periods, acne, hair growth, hair thinning
  if (
    query.includes('period') ||
    query.includes('cycle') ||
    query.includes('bleed') ||
    query.includes('hair') ||
    query.includes('acne') ||
    query.includes('facial hair') ||
    query.includes('hirsutism') ||
    query.includes('thinning') ||
    query.includes('bald')
  ) {
    return {
      reply: `These symptoms are interconnected and stem from hormonal imbalances:

🩸 **Irregular or Missed Periods (Oligomenorrhea)**:
- High levels of androgens (male hormones) and elevated insulin prevent the ovarian follicle from maturing and releasing an egg (anovulation).
- Without ovulation, progesterone is not produced, leading to delayed or unpredictable cycles.

🪒 **Excess Hair Growth (Hirsutism) & Acne**:
- Higher circulating androgens (testosterone and DHEA-S) stimulate facial/body hair follicles and increase sebum (oil) production, causing deep cystic acne along the jawline.

💇‍♀️ **Hair Thinning (Androgenic Alopecia)**:
- High dihydrotestosterone (DHT) can miniaturize hair follicles at the scalp crown and temples.

🌿 **Gentle Care Tips**:
- Balancing insulin through low-GI nutrition and sleep consistency directly lowers ovary androgen production.
- Dermatologists and gynecologists often evaluate anti-androgens or topical treatments to protect hair follicles.`,
      suggestions: [
        'What should I ask my gynecologist?',
        'What foods should I eat or avoid?',
        'Supplements like Inositol?',
      ],
    };
  }

  // 5. Insulin Resistance
  if (
    query.includes('insulin') ||
    query.includes('glucose') ||
    query.includes('diabetes') ||
    query.includes('metabolic')
  ) {
    return {
      reply: `Insulin resistance is considered the central metabolic engine behind up to **70–80%** of PCOS cases:

🔍 **How It Works:**
1. Cells become sluggish in responding to insulin.
2. The pancreas pumps out higher amounts of insulin to force glucose into cells.
3. **The Ovarian Link**: High circulating insulin acts directly on the ovaries, stimulating the theca cells to overproduce **testosterone**.
4. High insulin also suppresses **SHBG** (Sex Hormone-Binding Globulin) in the liver, leaving more free, active testosterone in the bloodstream.

✨ **Reversing Insulin Resistance**:
- Pair all carbohydrates with protein and fiber.
- Regular strength training.
- 7–8 hours of restorative sleep (poor sleep spikes insulin resistance the next day by 30%).
- Discuss Inositol or Metformin with your physician.`,
      suggestions: [
        'Supplements like Inositol?',
        'What foods should I eat or avoid?',
        'What should I ask my gynecologist?',
      ],
    };
  }

  // 6. Supplements: Inositol, Vitamin D, etc.
  if (
    query.includes('supplement') ||
    query.includes('inositol') ||
    query.includes('vitamin') ||
    query.includes('medication') ||
    query.includes('medicine')
  ) {
    return {
      reply: `Several research-supported supplements are frequently discussed in clinical practice for PCOS:

🌸 **1. Myo-Inositol & D-Chiro-Inositol (40:1 Ratio)**:
- Acts as a secondary messenger for insulin.
- Clinical trials indicate it helps restore regular ovulation, improve egg quality, and reduce androgen levels.

☀️ **2. Vitamin D3 + K2**:
- Up to 85% of women with PCOS have suboptimal Vitamin D levels, which correlates with insulin resistance and ovulatory issues.

🐟 **3. Omega-3 Fatty Acids (EPA/DHA)**:
- Reduces systemic inflammation, supports cardiovascular health, and assists in lowering testosterone.

🧪 **4. Magnesium Glycinate & Zinc**:
- Magnesium helps regulate blood glucose and calms stress; Zinc inhibits 5-alpha-reductase, reducing DHT conversion for clearer skin and hair health.

⚠️ *Always review supplement dosages and interactions with your healthcare provider before starting.*`,
      suggestions: [
        'What should I ask my gynecologist?',
        'What foods should I eat or avoid?',
        'Why does PCOS cause irregular periods?',
      ],
    };
  }

  // 7. Doctor Visit Preparation
  if (
    query.includes('doctor') ||
    query.includes('ask') ||
    query.includes('gynecologist') ||
    query.includes('endocrinologist') ||
    query.includes('test') ||
    query.includes('blood') ||
    query.includes('clinic')
  ) {
    return {
      reply: `Preparing for your doctor's appointment empowers you to get thorough, personalized care. Here is your medical checklist:

📋 **Key Questions to Ask:**
1. *"Can we order a comprehensive hormonal profile (LH, FSH, Total & Free Testosterone, DHEA-S, and AMH)?"*
2. *"Can we check fasting insulin and fasting glucose to assess my HOMA-IR index?"*
3. *"Does my pelvic ultrasound fulfill the Rotterdam criteria for polycystic ovarian morphology?"*
4. *"Can we check thyroid levels (TSH, Free T3/T4) and Prolactin to rule out mimicking conditions?"*
5. *"What lifestyle, dietary, and medical strategies do you recommend for my specific PCOS phenotype?"*

📝 **What to Bring With You:**
- Your period tracker history (cycle lengths over the last 6–12 months).
- List of medications, supplements, and family history of diabetes/PCOS.
- Any ultrasound images or screening reports you have.`,
      suggestions: [
        'Explain ultrasound signs of PCOS',
        'What foods should I eat or avoid?',
        'What exercises help with PCOS?',
      ],
    };
  }

  // 7.5 Period Tracking
  if (
    query.includes('track') ||
    query.includes('log period') ||
    query.includes('cycle log') ||
    query.includes('next period') ||
    query.includes('period tracker') ||
    query.includes('calendar')
  ) {
    return {
      reply: `Tracking your menstrual cycle is one of the most powerful steps you can take for PCOS management! 📅\n\n🩸 **In the Period Tracker (tap "Cycle" on the Tracker screen):**\n1. Tap **"Log Period"** → enter start date, flow level, and symptoms.\n2. The calendar highlights your period days in pink/red.\n3. After 2+ cycles, PCOSDetect predicts your **next period** automatically.\n\n📊 **What to track beyond dates:**\n- **Flow**: Light / Medium / Heavy helps spot hormonal changes.\n- **Symptoms**: Cramps, bloating, mood swings, acne — patterns guide your doctor.\n- **Notes**: Write any observations or medication effects.\n\n💡 **PCOS Cycle Tips:**\n- A normal cycle is 21–35 days; PCOS often causes 35–90+ day cycles.\n- Bring your last 6 months of logs to every gynecology appointment!\n- Consistency in sleep (same bedtime) is the #1 lifestyle hack for cycle regularity.`,
      suggestions: [
        'Why does PCOS cause irregular periods?',
        'What exercises help with PCOS?',
        'What foods should I eat or avoid?',
      ],
    };
  }


  const recordHeader = snapshot
    ? `\n\n📋 **From Your Records:**\n${snapshot}`
    : '';

  return {
    reply: `${greeting}I understand! Managing hormonal health can feel overwhelming, but you are not alone on this journey. 🌸${recordHeader}\n\nWith the right combination of **nutrition, movement, stress management, and clinical guidance**, PCOS symptoms can be significantly improved.\n\nAsk me to **"Summarize my reports & cycle records"** anytime, or explore:\n- 🩸 **Period tracking & cycle analysis**\n- 🥗 **Nutrition & anti-inflammatory meal planning**\n- 🧘‍♀️ **Animated PCOS exercises** (Tracker → Exercise tab)\n- 📋 **Questions for your gynecologist**`,
    suggestions: [
      'Summarize my reports & cycle records',
      'What foods should I eat or avoid?',
      'What should I ask my gynecologist?',
      'What exercises help with PCOS?',
    ],
  };
}

/**
 * Queries the live LLM-powered Sakhi backend (/chat) and falls back to the
 * built-in evidence-based PCOS knowledge base if the LLM API is unavailable.
 */
export async function askSakhiAI(
  userMessage: string,
  history: ChatMessage[],
  context?: ContextData
): Promise<{ reply: string; suggestions?: string[]; source: 'llm' | 'local'; notice?: string }> {
  const baseUrl = getApiBaseUrl();
  const localFallback = generateSakhiResponse(userMessage, context);

  if (!baseUrl) {
    return {
      ...localFallback,
      source: 'local',
      notice: 'Backend URL not configured; using built-in PCOS knowledge base.',
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25_000);

  try {
    const res = await fetch(`${baseUrl}/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'ngrok-skip-browser-warning': 'true',
      },
      body: JSON.stringify({
        message: userMessage,
        history: history.slice(-8).map((m) => ({ sender: m.sender, text: m.text })),
        context: context || {},
      }),
      signal: controller.signal,
    });

    clearTimeout(timer);

    const data = await res.json().catch(() => null);
    if (res.ok && data?.status === 'success' && data.reply) {
      return {
        reply: data.reply,
        suggestions: localFallback.suggestions,
        source: 'llm',
      };
    }

    const errMsg = data?.error || `LLM returned HTTP ${res.status}`;
    return {
      ...localFallback,
      source: 'local',
      notice: errMsg,
    };
  } catch (err: any) {
    clearTimeout(timer);
    return {
      ...localFallback,
      source: 'local',
      notice: err?.message || 'Unable to reach Sakhi AI backend.',
    };
  }
}
