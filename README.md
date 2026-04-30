# 🎙️ VoiceWell — AI-Powered Speech Therapy Platform

> An intelligent web application that helps people manage stuttering and fluency disorders through AI-driven therapy, progress tracking, and doctor appointment booking.

---

## 📌 About the Project

VoiceWell is a full-stack AI speech therapy platform powered by **Groq AI** (LLaMA model). Users interact with **Dr. Aria**, an empathetic AI speech therapist that provides evidence-based therapy techniques, personalized exercise plans, and real-time speech analysis — all from the browser.

---

## ✨ Features

- 🤖 **AI Chat Therapy** — Conversational AI therapist (Dr. Aria) powered by Groq LLaMA
- 🗣️ **Speech Analysis** — Analyze speech patterns and get personalized feedback
- 📋 **Exercise Plan Generator** — AI-generated custom therapy exercise plans
- 📅 **Appointment Booking** — Book sessions with real speech therapists
- 👨‍⚕️ **Doctor Directory** — Browse specialists with ratings and expertise tags
- 📈 **Progress Tracking** — Track fluency, accuracy, and confidence scores over time
- 🔐 **User Authentication** — Register and login with secure session management

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Backend | Node.js, Express.js |
| AI/LLM | Groq SDK (LLaMA model) |
| Database | MySQL2 |
| Environment | dotenv |
| API | RESTful API with CORS |

---

## 📂 Project Structure

```
stutter-therapy-ai/
│
├── backend/
│   ├── server.js          # Express server + all API routes
│   ├── setup.sql          # MySQL database schema + seed data
│   ├── package.json       # Dependencies
│   └── .env               # Environment variables (create this)
│
└── frontend/
    ├── login.html         # Login page
    ├── register.html      # Registration page
    ├── dashboard.html     # Main app dashboard
    ├── css/
    │   ├── auth.css       # Login/Register styles
    │   └── dashboard.css  # Dashboard styles
    └── js/
        ├── auth.js        # Authentication logic
        └── dashboard.js   # Dashboard & AI chat logic
```

---

## ⚙️ API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/register` | Register new user |
| POST | `/api/login` | User login |
| POST | `/api/chat` | Chat with Dr. Aria (AI therapist) |
| POST | `/api/analyze-speech` | Analyze speech input |
| POST | `/api/exercise-plan` | Generate custom exercise plan |
| GET | `/api/doctors` | Get all available doctors |
| POST | `/api/appointments` | Book an appointment |
| GET | `/api/appointments/:userId` | Get user's appointments |
| POST | `/api/progress` | Save progress entry |
| GET | `/api/progress/:userId` | Get user's progress history |

---

## 🚀 Getting Started

### Prerequisites
- Node.js v18+
- MySQL Server
- Groq API Key — [Get one free at console.groq.com](https://console.groq.com)

### 1. Clone the Repository

```bash
git clone https://github.com/Rishuraj0610/stutter-therapy-ai.git
cd stutter-therapy-ai
```

### 2. Set Up the Database

```bash
# Open MySQL terminal and run:
source backend/setup.sql
```

This creates the `stutter_db` database with all tables and seeds 4 doctors automatically.

### 3. Configure Environment Variables

Create a `.env` file inside the `backend/` folder:

```env
GROQ_API_KEY=your_groq_api_key_here
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=stutter_db
PORT=3000
```

### 4. Install Dependencies & Start Server

```bash
cd backend
npm install
npm start
```

Server runs at: `http://localhost:3000`

### 5. Open the Frontend

Open `frontend/login.html` directly in your browser — no build step needed!

---

## 🧠 AI Therapist — Dr. Aria

Dr. Aria is powered by Groq's LLaMA model and is trained to:

- Use **stuttering modification therapy** (cancellations, pull-outs, preparatory sets)
- Apply **fluency shaping** (slow speech, prolonged speech, easy onset)
- Teach **breathing techniques** (diaphragmatic, costal breathing)
- Guide **desensitization and mindfulness** for speech anxiety
- Provide **articulation exercises** and daily practice routines

---

## 🗄️ Database Schema

| Table | Purpose |
|---|---|
| `users` | Stores registered users |
| `doctors` | Doctor profiles with specialization and ratings |
| `appointments` | User-doctor appointment bookings |
| `progress` | Fluency, accuracy, and confidence score tracking |


## 🔮 Future Improvements

- [ ] Voice input for real-time speech analysis
- [ ] JWT-based authentication
- [ ] Video consultation integration
- [ ] Mobile app (React Native)
- [ ] Admin panel for doctors

---

## 🙋‍♂️ Author

**Rishu Raj**
- GitHub: [@Rishuraj0610](https://github.com/Rishuraj0610)
- LinkedIn: *(Add your LinkedIn URL)*

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

---

> ⭐ If you found this project helpful, please give it a star on GitHub!
