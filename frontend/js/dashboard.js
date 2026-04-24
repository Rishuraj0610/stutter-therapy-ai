/* ============================================================
   VoiceWell — Dashboard JS
   All interactions, API calls, Groq AI chat
   ============================================================ */

const API = "http://localhost:5000";

// ── State ──────────────────────────────────────────────────
let user         = null;
let chatHistory  = [];          // for Groq multi-turn context
let isRecording  = false;
let recognition  = null;
let scriptIdx    = 0;
let twisterIdx   = 0;
let exercises    = [];
let completedEx  = new Set();
let bookingDoc   = null;
let bookingDocId = null;
let activeExIdx  = null;

// ── Init ───────────────────────────────────────────────────
window.addEventListener("DOMContentLoaded", () => {
  user = JSON.parse(localStorage.getItem("vw_user"));
  if (!user) { window.location.href = "login.html"; return; }

  setUserUI();
  loadHomeStats();
  loadExercises();
  loadTwister();
  loadDoctors();
  loadMyAppointments();
  loadAiInsight();
  animateProgressBars();
});

function setUserUI() {
  const init = user.name.charAt(0).toUpperCase();
  const first = user.name.split(" ")[0];
  document.getElementById("sidebarAvatar").textContent = init;
  document.getElementById("topbarAvatar").textContent  = init;
  document.getElementById("sidebarName").textContent   = user.name;
  document.getElementById("welcomeName").textContent   = first + " 👋";

  // Streak logic
  const today = new Date().toDateString();
  const lastVisit = localStorage.getItem("vw_lastVisit");
  let streak = parseInt(localStorage.getItem("vw_streak") || "0");

  if (lastVisit === today) {
    // same day, keep streak
  } else if (lastVisit === new Date(Date.now() - 86400000).toDateString()) {
    // visited yesterday, increment
    streak += 1;
    localStorage.setItem("vw_streak", streak);
    localStorage.setItem("vw_lastVisit", today);
  } else {
    // missed a day, reset to 1
    streak = 1;
    localStorage.setItem("vw_streak", streak);
    localStorage.setItem("vw_lastVisit", today);
  }

  document.getElementById("streakCount").textContent = streak;
}

// ── Navigation ─────────────────────────────────────────────
function navigate(sectionId) {
  document.querySelectorAll(".section").forEach(s => s.classList.remove("active"));
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));

  const section = document.getElementById(sectionId);
  if (section) section.classList.add("active");

  const btn = document.querySelector(`.nav-btn[data-section="${sectionId}"]`);
  if (btn) btn.classList.add("active");

  const titles = {
    home: "Dashboard", practice: "AI Practice",
    exercises: "Exercises", analysis: "My Analysis", appointments: "Appointments"
  };
  document.getElementById("pageTitle").textContent = titles[sectionId] || sectionId;

  // Close sidebar on mobile
  document.getElementById("sidebar").classList.remove("open");

  if (sectionId === "analysis") setTimeout(animateProgressBars, 200);
}

// Wire sidebar nav buttons
document.querySelectorAll(".nav-btn[data-section]").forEach(btn => {
  btn.addEventListener("click", () => navigate(btn.dataset.section));
});

function toggleSidebar() {
  document.getElementById("sidebar").classList.toggle("open");
}

function logout() {
  localStorage.removeItem("vw_user");
  window.location.href = "login.html";
}

// ── Home stats ─────────────────────────────────────────────
function loadHomeStats() {
  // Simulated progress (replace with real DB data)
  const stats = { fluency: 72, sessions: 24, confidence: 80, accuracy: 76 };
  document.getElementById("statFluency").textContent    = stats.fluency + "%";
  document.getElementById("statSessions").textContent   = stats.sessions;
  document.getElementById("statConfidence").textContent = stats.confidence + "%";
  document.getElementById("statAccuracy").textContent   = stats.accuracy + "%";
}

// ── Exercise plan ──────────────────────────────────────────
async function loadExercises(forceRefresh = false) {
  const grid = document.getElementById("exercisesGrid");
  const homeList = document.getElementById("homeTodayList");

  // Show skeleton
  grid.innerHTML = `
    <div class="ex-card skeleton-card"></div>
    <div class="ex-card skeleton-card"></div>
    <div class="ex-card skeleton-card"></div>
    <div class="ex-card skeleton-card"></div>`;

  try {
    const res  = await fetch(`${API}/api/exercise-plan`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userName: user.name, level: "intermediate", focus: "fluency" })
    });
    const data = await res.json();
    exercises = data.exercises || getDefaultExercises();
  } catch {
    exercises = getDefaultExercises();
  }

  renderExercises(grid);
  renderHomeExercises(homeList);
  updateDoneTodayCount();
}

function renderExercises(container) {
  container.innerHTML = exercises.map((ex, i) => `
    <div class="ex-card ${completedEx.has(i) ? 'done' : ''}" onclick="openExModal(${i})">
      <div class="ex-card-icon">${ex.icon}</div>
      <div class="ex-card-title">${ex.title}</div>
      <div class="ex-card-desc">${ex.description}</div>
      <div class="ex-card-footer">
        <span class="ex-duration">⏱ ${ex.duration}</span>
        <span class="ex-difficulty diff-${(ex.difficulty||'Easy').toLowerCase()}">${ex.difficulty}</span>
        <span class="ex-done-mark">✅</span>
      </div>
    </div>
  `).join("");
}

function renderHomeExercises(container) {
  const colors = ["ico-teal", "ico-amber", "ico-purple", "ico-pink"];
  container.innerHTML = exercises.slice(0, 4).map((ex, i) => `
    <li class="ex-item">
      <div class="ex-ico ${colors[i % colors.length]}">${ex.icon}</div>
      <div>
        <div class="ex-title-txt">${ex.title}</div>
        <div class="ex-desc-txt">${ex.duration} · ${ex.difficulty}</div>
      </div>
      <span class="ex-badge ${completedEx.has(i) ? 'badge-done' : 'badge-todo'}">
        ${completedEx.has(i) ? 'Done ✓' : 'Start'}
      </span>
    </li>
  `).join("");
}

function updateDoneTodayCount() {
  document.getElementById("doneTodayCount").textContent = completedEx.size;
}

// ── Exercise Modal ─────────────────────────────────────────
function openExModal(idx) {
  const ex = exercises[idx];
  activeExIdx = idx;
  document.getElementById("exModalIcon").textContent  = ex.icon;
  document.getElementById("exModalTitle").textContent = ex.title;
  document.getElementById("exModalDesc").textContent  = ex.description;
  document.getElementById("exModalSteps").innerHTML   = (ex.steps || []).map((s, i) => `
    <div class="ex-step">
      <div class="step-num">${i+1}</div>
      <span>${s}</span>
    </div>`).join("");
  document.getElementById("exModalOverlay").classList.add("open");
}

function closeExModal(e) {
  if (!e || e.target === document.getElementById("exModalOverlay"))
    document.getElementById("exModalOverlay").classList.remove("open");
}

function markExDone() {
  if (activeExIdx === null) return;
  completedEx.add(activeExIdx);
  renderExercises(document.getElementById("exercisesGrid"));
  renderHomeExercises(document.getElementById("homeTodayList"));
  updateDoneTodayCount();
  closeExModal();
  showToast("✅ Exercise marked complete! Great work.", "success");
}

// ── Practice scripts ───────────────────────────────────────
const SCRIPTS = [
  { text: '"The rain in Spain stays mainly in the plain."',                       level: "Beginner",     focus: "Fluency & Rhythm" },
  { text: '"She sells seashells by the seashore."',                               level: "Beginner",     focus: "Articulation" },
  { text: '"How much wood would a woodchuck chuck if a woodchuck could chuck wood?"', level: "Intermediate", focus: "Speed & Clarity" },
  { text: '"Peter Piper picked a peck of pickled peppers."',                      level: "Intermediate", focus: "P-sounds" },
  { text: '"Unique New York, you know you need unique New York."',                level: "Advanced",     focus: "Word Linking" },
  { text: '"Betty Botter bought some butter but she said this butter\'s bitter."',level: "Advanced",     focus: "B-sounds" },
  { text: '"Red lorry, yellow lorry, red lorry, yellow lorry."',                  level: "Advanced",     focus: "Consonant Alternation" },
];

function nextScript() {
  scriptIdx = (scriptIdx + 1) % SCRIPTS.length;
  const s = SCRIPTS[scriptIdx];
  document.getElementById("scriptText").textContent = s.text;
  document.getElementById("scriptMeta").textContent = `Difficulty: ${s.level} · Focus: ${s.focus}`;
  document.getElementById("analysisResult").style.display = "none";
}

function readScript() {
  const raw = document.getElementById("scriptText").textContent.replace(/"/g, "");
  speak(raw, 0.82);
}

function speak(text, rate = 0.9) {
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = rate;
  window.speechSynthesis.speak(u);
}

// ── Voice Recording + AI Analysis ─────────────────────────
function toggleRecord() {
  if (isRecording) { stopRecording(); return; }

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { showToast("❌ Speech recognition not supported in this browser.", "error"); return; }

  recognition = new SR();
  recognition.lang = "en-US";
  recognition.continuous = false;
  recognition.interimResults = false;

  recognition.onresult = async (e) => {
    const transcript = e.results[0][0].transcript;
    const target     = document.getElementById("scriptText").textContent.replace(/"/g, "");
    stopRecording();
    await analyzeWithAI(transcript, target);
  };

  recognition.onerror = () => { stopRecording(); showToast("❌ Could not hear clearly. Try again.", "error"); };
  recognition.onend   = () => { if (isRecording) stopRecording(); };

  recognition.start();
  isRecording = true;
  const btn = document.getElementById("recBtn");
  btn.classList.add("recording");
  btn.innerHTML = `<span class="rec-dot"></span> Stop Recording`;
  document.getElementById("recStatus").textContent = "🔴 Listening…";
}

function stopRecording() {
  isRecording = false;
  if (recognition) { try { recognition.stop(); } catch {} }
  const btn = document.getElementById("recBtn");
  btn.classList.remove("recording");
  btn.innerHTML = `<span class="rec-dot"></span> Start Recording`;
  document.getElementById("recStatus").textContent = "Ready";
}

async function analyzeWithAI(transcript, target) {
  document.getElementById("recStatus").textContent = "Analyzing with AI…";
  const box = document.getElementById("analysisResult");
  box.style.display = "block";
  document.getElementById("scoreFluency").textContent  = "…";
  document.getElementById("scoreAccuracy").textContent = "…";
  document.getElementById("scorePace").textContent     = "…";
  document.getElementById("analysisFeedback").textContent = "Analyzing your speech…";
  document.getElementById("analysisTip").textContent   = "";

  try {
    const res  = await fetch(`${API}/api/analyze-speech`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ transcript, targetScript: target })
    });
    const data = await res.json();
    const a    = data.analysis;

    document.getElementById("scoreFluency").textContent  = a.fluencyScore + "%";
    document.getElementById("scoreAccuracy").textContent = a.accuracyScore + "%";
    document.getElementById("scorePace").textContent     = a.paceScore + "%";
    document.getElementById("analysisFeedback").textContent = a.feedback;
    document.getElementById("analysisTip").textContent   = "💡 " + a.tip;
    showToast("✅ " + a.encouraging, "success");
  } catch {
    document.getElementById("analysisFeedback").textContent = "Analysis unavailable. Please check server.";
  }

  document.getElementById("recStatus").textContent = "Ready";
}

// ── AI Chat (Groq via backend) ─────────────────────────────
async function sendChat() {
  const input = document.getElementById("chatInput");
  const msg   = input.value.trim();
  if (!msg) return;

  input.value = "";
  appendMsg("user", msg, "You");
  chatHistory.push({ role: "user", content: msg });

  // Typing indicator
  const typingId = "typing_" + Date.now();
  appendTyping(typingId);

  try {
    const res  = await fetch(`${API}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: msg, history: chatHistory.slice(-8) })
    });
    const data = await res.json();
    const reply = data.reply || "I'm here to help!";

    removeEl(typingId);
    appendMsg("ai", reply, "Dr. Aria · AI Therapist");
    chatHistory.push({ role: "assistant", content: reply });
  } catch {
    removeEl(typingId);
    appendMsg("ai", "Connection error — please make sure the backend server is running.", "Dr. Aria");
  }
}

function appendMsg(role, text, sender) {
  const box = document.getElementById("chatMessages");
  const div = document.createElement("div");
  div.className = `chat-msg ${role}`;
  div.innerHTML = `
    <div class="msg-meta">${sender}</div>
    <div class="msg-bubble">${text.replace(/\n/g, "<br>").replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")}</div>`;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
}

function appendTyping(id) {
  const box = document.getElementById("chatMessages");
  const div = document.createElement("div");
  div.className = "chat-msg ai";
  div.id = id;
  div.innerHTML = `
    <div class="msg-meta">Dr. Aria · AI Therapist</div>
    <div class="msg-bubble typing-dots">
      <span></span><span></span><span></span>
    </div>`;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
}

function removeEl(id) {
  const el = document.getElementById(id);
  if (el) el.remove();
}

// Voice input for chat
function startVoiceInput() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { showToast("Voice input not supported in this browser.", "error"); return; }

  const btn = document.getElementById("voiceInputBtn");
  const r   = new SR();
  r.lang    = "en-US";

  btn.classList.add("active");
  r.onresult = (e) => {
    document.getElementById("chatInput").value = e.results[0][0].transcript;
    sendChat();
  };
  r.onend   = () => btn.classList.remove("active");
  r.onerror = () => { btn.classList.remove("active"); showToast("❌ Couldn't hear you.", "error"); };
  r.start();
}

// ── Tongue Twisters ────────────────────────────────────────
const TWISTERS = [
  { text: "She sells seashells by the seashore.",                                     level: "Beginner" },
  { text: "How much wood would a woodchuck chuck if a woodchuck could chuck wood?",   level: "Intermediate" },
  { text: "Red lorry, yellow lorry, red lorry, yellow lorry.",                        level: "Intermediate" },
  { text: "Peter Piper picked a peck of pickled peppers.",                            level: "Intermediate" },
  { text: "Betty Botter bought some butter but the butter Betty Botter bought was bitter.", level: "Advanced" },
  { text: "Unique New York, unique New York, you know you need unique New York.",     level: "Advanced" },
  { text: "Freshly fried flying fish, freshly fried flesh.",                          level: "Advanced" },
  { text: "A proper copper coffee pot.",                                              level: "Beginner" },
];

function loadTwister() {
  showTwister();
}

function newTwister() {
  twisterIdx = (twisterIdx + 1) % TWISTERS.length;
  showTwister();
}

function showTwister() {
  const t = TWISTERS[twisterIdx];
  document.getElementById("twisterText").textContent  = `"${t.text}"`;
  document.getElementById("twisterLevel").textContent = `Level: ${t.level}`;
}

function readTwister() {
  speak(TWISTERS[twisterIdx].text, 0.78);
}

function practiceTwister() {
  navigate("practice");
  const s = TWISTERS[twisterIdx];
  document.getElementById("scriptText").textContent = `"${s.text}"`;
  document.getElementById("scriptMeta").textContent = `Level: ${s.level} · Tongue Twister`;
  showToast("Script set! Press record to practice.", "success");
}

// ── Progress Bars Animation ────────────────────────────────
function animateProgressBars() {
  document.querySelectorAll(".prog-fill[data-target]").forEach(bar => {
    const target = bar.dataset.target;
    setTimeout(() => { bar.style.width = target + "%"; }, 100);
  });
}

// ── AI Insight (Groq) ──────────────────────────────────────
async function loadAiInsight() {
  const body = document.getElementById("aiInsightBody");
  body.innerHTML = `<div class="skeleton-line"></div><div class="skeleton-line short"></div>`;

  try {
    const res  = await fetch(`${API}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: `Generate a brief (3-4 sentence) personalized weekly insight for a speech therapy patient named ${user.name.split(" ")[0]} who has completed 12 sessions this week with 72% fluency, 80% confidence, and 68% smoothness scores. Give one specific actionable suggestion and end with encouragement. Be warm and personal.`,
        history: []
      })
    });
    const data = await res.json();
    body.innerHTML = data.reply
      .replace(/\n/g, "<br>")
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
  } catch {
    body.textContent = "Connect the backend to get your personalized AI weekly insight powered by Groq.";
  }
}

// ── Doctors ────────────────────────────────────────────────
const DOC_COLORS = [
  "linear-gradient(135deg,#0d9488,#0f766e)",
  "linear-gradient(135deg,#8b5cf6,#7c3aed)",
  "linear-gradient(135deg,#ec4899,#db2777)",
  "linear-gradient(135deg,#f59e0b,#d97706)",
];
const DOC_EMOJIS = ["👩‍⚕️","👨‍⚕️","👩‍⚕️","👨‍⚕️"];
const DOC_TAGS = [
  ["Stuttering","Fluency","Adults"],
  ["Children","Articulation","Anxiety"],
  ["Advanced","Group Therapy","CBT"],
  ["Neurogenic","Teens","Confidence"],
];
const DOC_REVIEWS = [238, 185, 312, 156];

async function loadDoctors() {
  const grid = document.getElementById("doctorsGrid");
  try {
    const res  = await fetch(`${API}/api/doctors`);
    const data = await res.json();
    const docs = data.doctors && data.doctors.length ? data.doctors : getDefaultDoctors();
    renderDoctors(grid, docs);
  } catch {
    renderDoctors(grid, getDefaultDoctors());
  }
}

function renderDoctors(grid, docs) {
  grid.innerHTML = docs.map((d, i) => `
    <div class="doctor-card">
      <div class="doc-header">
        <div class="doc-avatar" style="background:${DOC_COLORS[i % DOC_COLORS.length]}">${DOC_EMOJIS[i % 4]}</div>
        <div>
          <div class="doc-name">${d.name}</div>
          <div class="doc-spec">${d.specialization}</div>
          <div class="doc-exp">${d.experience} years experience</div>
        </div>
      </div>
      <div class="doc-rating">
        ${"⭐".repeat(Math.round(d.rating))}
        <span>${d.rating} · ${DOC_REVIEWS[i % 4]} reviews</span>
      </div>
      <div class="doc-tags">
        ${(DOC_TAGS[i % 4]).map(t => `<span class="tag">${t}</span>`).join("")}
      </div>
      <button class="book-btn" onclick="openBooking('${d.name}', ${d.id})">Book Appointment</button>
    </div>
  `).join("");
}

// ── Booking Modal ──────────────────────────────────────────
function openBooking(docName, docId) {
  bookingDoc   = docName;
  bookingDocId = docId;
  document.getElementById("modalTitle").textContent = "Book with " + docName;
  document.getElementById("modalSub").textContent   = "Choose your preferred date and session type";

  const today = new Date().toISOString().split("T")[0];
  document.getElementById("bookDate").min   = today;
  document.getElementById("bookDate").value = today;

  document.getElementById("modalOverlay").classList.add("open");
}

function closeModal(e) {
  if (!e || e.target === document.getElementById("modalOverlay"))
    document.getElementById("modalOverlay").classList.remove("open");
}

async function confirmBooking() {
  const date = document.getElementById("bookDate").value;
  const time = document.getElementById("bookTime").value;
  const mode = document.getElementById("bookMode").value;
  if (!date) { showToast("Please select a date.", "error"); return; }

  try {
    await fetch(`${API}/api/appointments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: user.id, doctor_id: bookingDocId, date_time: `${date} ${time}:00`, mode })
    });
  } catch { /* still show in UI */ }

  document.getElementById("modalOverlay").classList.remove("open");
  showToast(`✅ Appointment confirmed with ${bookingDoc}!`, "success");
  addApptToUI(bookingDoc, date, time, mode);
  addHomeAppt(bookingDoc, date, time, mode);
}

function addApptToUI(docName, date, time, mode) {
  const list = document.getElementById("myApptList");
  const empty = list.querySelector(".empty-state");
  if (empty) empty.remove();

  const d   = new Date(date);
  const day = d.getDate();
  const mon = d.toLocaleString("default", { month: "short" });

  const div = document.createElement("div");
  div.className = "my-appt-row";
  div.innerHTML = `
    <div class="appt-date-box">
      <div class="date-day">${day}</div>
      <div class="date-mon">${mon}</div>
    </div>
    <div>
      <div class="appt-detail-name">${docName}</div>
      <div class="appt-detail-sub">${time} · ${mode}</div>
    </div>
    <span class="confirmed-badge">Confirmed ✓</span>`;
  list.prepend(div);
}

function addHomeAppt(docName, date, time, mode) {
  const container = document.getElementById("homeApptList");
  const empty = container.querySelector(".empty-state");
  if (empty) empty.remove();

  const colors = ["teal","purple","pink","amber"];
  const color  = colors[Math.floor(Math.random() * colors.length)];
  const init   = docName.split(" ").slice(-1)[0].charAt(0);

  const div = document.createElement("div");
  div.className = "home-appt";
  div.innerHTML = `
    <div class="appt-av ${color}">${init}</div>
    <div>
      <div class="appt-name-txt">${docName}</div>
      <div class="appt-time-txt">${date} · ${time}</div>
    </div>
    <span class="appt-mode-tag">${mode}</span>`;
  container.prepend(div);
}

async function loadMyAppointments() {
  try {
    const res  = await fetch(`${API}/api/appointments/${user.id}`);
    const data = await res.json();
    const list = document.getElementById("myApptList");
    if (data.appointments && data.appointments.length) {
      list.innerHTML = data.appointments.map(a => {
        const d   = new Date(a.date_time);
        const day = d.getDate();
        const mon = d.toLocaleString("default", { month: "short" });
        const time = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        return `<div class="my-appt-row">
          <div class="appt-date-box"><div class="date-day">${day}</div><div class="date-mon">${mon}</div></div>
          <div>
            <div class="appt-detail-name">${a.doctor_name || "Doctor"}</div>
            <div class="appt-detail-sub">${time} · ${a.mode}</div>
          </div>
          <span class="confirmed-badge">Confirmed ✓</span>
        </div>`;
      }).join("");
    }
  } catch {}
}

// ── Toast ──────────────────────────────────────────────────
function showToast(msg, type = "success") {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.className   = `toast ${type} show`;
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => t.classList.remove("show"), 3800);
}

// ── Defaults ───────────────────────────────────────────────
function getDefaultExercises() {
  return [
    { id: 1, title: "Diaphragmatic Breathing", duration: "5 min", icon: "🫁", description: "Build breath support for steady, fluent speech flow.", steps: ["Sit upright or lie flat, one hand on belly", "Inhale slowly for 4 counts — feel belly rise", "Hold for 2 counts", "Exhale slowly for 6 counts — belly falls", "Repeat 10 times"], difficulty: "Easy" },
    { id: 2, title: "Easy Onset Practice",     duration: "8 min", icon: "🎯", description: "Start words gently with soft airflow to reduce hard blocks.", steps: ["Choose a vowel-starting word: 'apple', 'easy', 'open'", "Begin with a whisper of air just before the word", "Gradually add voice — no hard attack", "Practice 5 words, then 5 short phrases"], difficulty: "Medium" },
    { id: 3, title: "Prolonged Speech",        duration: "10 min", icon: "🐢", description: "Speak at half-speed to build smooth fluency patterns.", steps: ["Read any paragraph at 50% of normal speed", "Stretch vowels very slightly", "Focus on smooth word-linking, not speed", "Gradually increase pace as you feel comfortable"], difficulty: "Medium" },
    { id: 4, title: "Mirror Confidence",       duration: "5 min", icon: "🪞", description: "Reduce speaking anxiety through self-comfort practice.", steps: ["Stand in front of a mirror, make eye contact with yourself", "Smile and take 3 slow breaths", "Talk about your day for 5 minutes — no pressure", "Notice your face: try to look relaxed and open"], difficulty: "Easy" },
  ];
}

function getDefaultDoctors() {
  return [
    { id: 1, name: "Dr. Sarah Kapoor", specialization: "Speech-Language Pathologist", experience: 12, rating: 4.9 },
    { id: 2, name: "Dr. Rahul Verma",  specialization: "Clinical Speech Therapist",   experience: 8,  rating: 4.7 },
    { id: 3, name: "Dr. Priya Singh",  specialization: "Fluency Disorder Specialist", experience: 15, rating: 4.8 },
    { id: 4, name: "Dr. Arjun Mehta",  specialization: "Neurogenic Speech Therapist", experience: 10, rating: 4.6 },
  ];
}
