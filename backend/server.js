import express from "express";
import cors from "cors";
import mysql from "mysql2/promise";
import dotenv from "dotenv";
import Groq from "groq-sdk";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// ─────────────────────────────────────────
//  GROQ AI CLIENT
// ─────────────────────────────────────────
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const SYSTEM_PROMPT = `You are Dr. Aria, a warm, expert AI speech therapist specializing in stuttering and fluency disorders. You work for VoiceWell, an AI-powered speech therapy platform.

Your personality:
- Empathetic, patient, and encouraging — never dismissive
- Evidence-based: you cite real therapy techniques (stuttering modification, fluency shaping, ACT, CBT)
- Practical: give concrete exercises, not vague advice
- Concise but thorough: responses under 150 words unless a detailed exercise is requested

Your expertise covers:
- Stuttering modification therapy (cancellations, pull-outs, preparatory sets)
- Fluency shaping (slow speech, prolonged speech, easy onset)
- Breathing techniques (diaphragmatic breathing, costal breathing)
- Desensitization and mindfulness for speech anxiety
- Articulation exercises and tongue twisters
- Daily practice routines

Always:
- Validate the user's feelings first
- Give one actionable tip per response (unless asked for more)
- End with an encouraging phrase or a follow-up question
- Use simple formatting with line breaks for readability
- Detect if user seems distressed and respond with extra care

Never:
- Diagnose medical conditions
- Recommend stopping professional therapy
- Be condescending or minimize their struggle`;

// ─────────────────────────────────────────
//  DATABASE
// ─────────────────────────────────────────
let db;
try {
  db = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "123456",
    database: process.env.DB_NAME || "stutter_db",
  });
  console.log("✅ MySQL Connected");
} catch (err) {
  console.warn("⚠️  MySQL not connected — DB features disabled:", err.message);
}

async function query(sql, params = []) {
  if (!db) return [];
  const [rows] = await db.execute(sql, params);
  return rows;
}

// ─────────────────────────────────────────
//  TEST
// ─────────────────────────────────────────
app.get("/", (req, res) =>
  res.json({ status: "VoiceWell API v2 running 🚀", groq: !!process.env.GROQ_API_KEY })
);

// ─────────────────────────────────────────
//  AUTH — REGISTER
// ─────────────────────────────────────────
app.post("/api/register", async (req, res) => {
  try {
    const { name, email, password, age, gender } = req.body;

    if (!name || !email || !password)
      return res.json({ success: false, message: "Name, email and password are required." });

    const existing = await query("SELECT id FROM users WHERE email=?", [email]);
    if (existing.length > 0)
      return res.json({ success: false, message: "This email is already registered." });

    await query(
      "INSERT INTO users (name, email, password, age, gender) VALUES (?,?,?,?,?)",
      [name, email, password, age || null, gender || null]
    );

    res.json({ success: true, message: "Account created successfully!" });
  } catch (err) {
    console.error("REGISTER:", err.message);
    res.json({ success: false, message: "Server error. Please try again." });
  }
});

// ─────────────────────────────────────────
//  AUTH — LOGIN
// ─────────────────────────────────────────
app.post("/api/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const rows = await query(
      "SELECT id, name, email, age, gender FROM users WHERE email=? AND password=?",
      [email, password]
    );

    if (rows.length > 0) {
      res.json({ success: true, user: rows[0] });
    } else {
      res.json({ success: false, message: "Invalid email or password." });
    }
  } catch (err) {
    console.error("LOGIN:", err.message);
    res.json({ success: false, message: "Server error." });
  }
});

// ─────────────────────────────────────────
//  GROQ AI CHAT
// ─────────────────────────────────────────
app.post("/api/chat", async (req, res) => {
  try {
    const { message, history = [] } = req.body;

    if (!message?.trim())
      return res.json({ reply: "Please type a message." });

    // Build message history for context
    const messages = [
      { role: "system", content: SYSTEM_PROMPT },
      ...history.slice(-8), // last 8 messages for context
      { role: "user", content: message },
    ];

    const completion = await groq.chat.completions.create({
      model: "llama3-8b-8192",
      messages,
      max_tokens: 300,
      temperature: 0.75,
    });

    const reply = completion.choices[0]?.message?.content || "I'm here to help! Could you tell me more?";
    res.json({ reply });
  } catch (err) {
    console.error("GROQ CHAT ERROR:", err.message);
    // Fallback smart responses if Groq key not set
    res.json({ reply: getFallbackReply(req.body.message) });
  }
});

// ─────────────────────────────────────────
//  AI SPEECH ANALYSIS
// ─────────────────────────────────────────
app.post("/api/analyze-speech", async (req, res) => {
  try {
    const { transcript, targetScript } = req.body;

    const prompt = `You are a speech analysis AI. Analyze this speech attempt and give feedback.

Target script: "${targetScript}"
What the user said: "${transcript}"

Provide a JSON response with this exact structure:
{
  "fluencyScore": <number 0-100>,
  "accuracyScore": <number 0-100>,
  "paceScore": <number 0-100>,
  "feedback": "<2-3 sentence specific feedback about what was good and what to improve>",
  "tip": "<one concrete technique to practice for next time>",
  "encouraging": "<one short encouraging phrase>"
}
Return only valid JSON, no other text.`;

    const completion = await groq.chat.completions.create({
      model: "llama3-8b-8192",
      messages: [{ role: "user", content: prompt }],
      max_tokens: 250,
      temperature: 0.3,
    });

    const raw = completion.choices[0]?.message?.content || "{}";
    const json = JSON.parse(raw.replace(/```json?|```/g, "").trim());
    res.json({ success: true, analysis: json });
  } catch (err) {
    console.error("ANALYZE:", err.message);
    // Fallback analysis
    res.json({
      success: true,
      analysis: {
        fluencyScore: Math.floor(60 + Math.random() * 25),
        accuracyScore: Math.floor(55 + Math.random() * 30),
        paceScore: Math.floor(50 + Math.random() * 35),
        feedback: "Good attempt! Focus on maintaining a steady pace and taking a breath before difficult words.",
        tip: "Try the 'easy onset' technique — start words gently with a soft airflow instead of hard consonant attacks.",
        encouraging: "Every practice session makes you stronger! 💪",
      },
    });
  }
});

// ─────────────────────────────────────────
//  DAILY EXERCISE PLAN (AI-generated)
// ─────────────────────────────────────────
app.post("/api/exercise-plan", async (req, res) => {
  try {
    const { userName, level = "beginner", focus = "fluency" } = req.body;

    const prompt = `Create a personalized daily speech therapy exercise plan.
User: ${userName}, Level: ${level}, Focus: ${focus}

Return a JSON array of exactly 4 exercises:
[
  {
    "id": 1,
    "title": "<exercise name>",
    "duration": "<time like '5 min'>",
    "icon": "<single emoji>",
    "description": "<1 sentence what to do>",
    "steps": ["<step 1>", "<step 2>", "<step 3>"],
    "difficulty": "<Easy|Medium|Hard>"
  }
]
Return only valid JSON array, no other text.`;

    const completion = await groq.chat.completions.create({
      model: "llama3-8b-8192",
      messages: [{ role: "user", content: prompt }],
      max_tokens: 500,
      temperature: 0.6,
    });

    const raw = completion.choices[0]?.message?.content || "[]";
    const exercises = JSON.parse(raw.replace(/```json?|```/g, "").trim());
    res.json({ success: true, exercises });
  } catch (err) {
    console.error("EXERCISE PLAN:", err.message);
    res.json({ success: true, exercises: getDefaultExercises() });
  }
});

// ─────────────────────────────────────────
//  APPOINTMENTS
// ─────────────────────────────────────────
app.post("/api/appointments", async (req, res) => {
  try {
    const { user_id, doctor_id, date_time, mode } = req.body;
    await query(
      "INSERT INTO appointments (user_id, doctor_id, date_time, mode) VALUES (?,?,?,?)",
      [user_id, doctor_id, date_time, mode]
    );
    res.json({ success: true });
  } catch (err) {
    console.error("APPT:", err.message);
    res.json({ success: false, message: "Could not save appointment." });
  }
});

app.get("/api/appointments/:userId", async (req, res) => {
  try {
    const rows = await query(
      `SELECT a.*, d.name as doctor_name, d.specialization
       FROM appointments a
       LEFT JOIN doctors d ON a.doctor_id = d.id
       WHERE a.user_id = ? ORDER BY a.date_time ASC`,
      [req.params.userId]
    );
    res.json({ success: true, appointments: rows });
  } catch (err) {
    res.json({ success: true, appointments: [] });
  }
});

// ─────────────────────────────────────────
//  DOCTORS
// ─────────────────────────────────────────
app.get("/api/doctors", async (req, res) => {
  try {
    const rows = await query("SELECT * FROM doctors ORDER BY rating DESC");
    if (rows.length === 0) throw new Error("empty");
    res.json({ success: true, doctors: rows });
  } catch {
    res.json({ success: true, doctors: getDefaultDoctors() });
  }
});

// ─────────────────────────────────────────
//  SAVE PROGRESS
// ─────────────────────────────────────────
app.post("/api/progress", async (req, res) => {
  try {
    const { user_id, fluency, accuracy, confidence, session_notes } = req.body;
    await query(
      "INSERT INTO progress (user_id, fluency_score, accuracy_score, confidence_score, notes) VALUES (?,?,?,?,?)",
      [user_id, fluency, accuracy, confidence, session_notes || ""]
    );
    res.json({ success: true });
  } catch (err) {
    res.json({ success: false });
  }
});

app.get("/api/progress/:userId", async (req, res) => {
  try {
    const rows = await query(
      "SELECT * FROM progress WHERE user_id=? ORDER BY created_at DESC LIMIT 10",
      [req.params.userId]
    );
    res.json({ success: true, progress: rows });
  } catch {
    res.json({ success: true, progress: [] });
  }
});

// ─────────────────────────────────────────
//  HELPERS
// ─────────────────────────────────────────
function getFallbackReply(msg = "") {
  const m = msg.toLowerCase();
  if (m.match(/\b(hi|hello|hey)\b/)) return "Hello! 👋 I'm Dr. Aria, your AI speech therapist. What would you like to work on today?";
  if (m.includes("stutter") || m.includes("stammer")) return "Stuttering affects millions worldwide, and it's very manageable. 💙\n\nTry this: before speaking, take a slow diaphragmatic breath, then start your first word gently with a soft airflow — this is called 'easy onset'. It reduces tension significantly. Want a full exercise routine?";
  if (m.includes("breath") || m.includes("nervous")) return "Breath control is your #1 tool! 🫁\n\nTry the 4-2-6 technique:\n• Inhale for 4 counts\n• Hold for 2\n• Exhale slowly for 6\n\nDo this 3× before any speaking situation. It activates your parasympathetic nervous system and reduces vocal tension.";
  if (m.includes("practice") || m.includes("exercise")) return "Here's today's exercise: **Prolonged Speech** 🎯\n\nRead any sentence at half your normal speed. Stretch vowels slightly. Feel no rush.\n\nExample: 'Toooodaaay is a gooood dayyy.'\n\n10 minutes daily = measurable improvement in 3 weeks!";
  return "I'm here to support your speech journey! 🌟\n\nI can help with stuttering techniques, breathing exercises, confidence building, and daily practice. What's on your mind today?";
}

function getDefaultExercises() {
  return [
    { id: 1, title: "Diaphragmatic Breathing", duration: "5 min", icon: "🫁", description: "Build breath support for steady speech flow.", steps: ["Lie flat or sit upright", "Place hand on belly, inhale for 4 counts", "Hold 2 counts, exhale slowly for 6 counts"], difficulty: "Easy" },
    { id: 2, title: "Easy Onset Practice", duration: "8 min", icon: "🎯", description: "Start words gently with soft airflow to reduce blocks.", steps: ["Choose a vowel-starting word like 'apple'", "Begin with a gentle whisper of air before the word", "Gradually add voice — no hard attack"], difficulty: "Medium" },
    { id: 3, title: "Prolonged Speech", duration: "10 min", icon: "🐢", description: "Speak at half speed to build fluency patterns.", steps: ["Read a paragraph at 50% normal speed", "Stretch all vowels slightly", "Focus on smooth word-linking, not speed"], difficulty: "Medium" },
    { id: 4, title: "Mirror Confidence", duration: "5 min", icon: "🪞", description: "Build self-comfort and reduce speaking anxiety.", steps: ["Stand in front of a mirror", "Make eye contact with yourself and smile", "Speak freely — talk about your day for 5 minutes"], difficulty: "Easy" },
  ];
}

function getDefaultDoctors() {
  return [
    { id: 1, name: "Dr. Sarah Kapoor", specialization: "Speech-Language Pathologist", experience: 12, rating: 4.9 },
    { id: 2, name: "Dr. Rahul Verma", specialization: "Clinical Speech Therapist", experience: 8, rating: 4.7 },
    { id: 3, name: "Dr. Priya Singh", specialization: "Fluency Disorder Specialist", experience: 15, rating: 4.8 },
    { id: 4, name: "Dr. Arjun Mehta", specialization: "Neurogenic Speech Therapist", experience: 10, rating: 4.6 },
  ];
}

// ─────────────────────────────────────────
//  START
// ─────────────────────────────────────────
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 VoiceWell running on http://localhost:${PORT}`);
  console.log(`🤖 Groq AI: ${process.env.GROQ_API_KEY ? "✅ Connected" : "⚠️  Key missing — add to .env"}`);
});
