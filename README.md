# TwinMind — Live Suggestions Web App

A functional prototype for the **TwinMind AI Meeting Copilot**. This application records live microphone audio, transcribes it in real-time chunks, algorithmically parses conversation flow to provide actionable live suggestions, and offers a deep-dive contextual chat assistant based on the meeting timeline.

## 🚀 Setup & Execution

### Prerequisites
- Node.js (v18+ recommended)
- A valid [Groq API Key](https://console.groq.com/keys).

### Installation
1. Navigate to the project directory:
   ```bash
   cd TwinMind
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Open the displayed URL (e.g., `http://localhost:5173`) in modern browsers (Chrome/Brave/Edge/Safari).
5. Click **Settings** to securely inject your `Groq API Key`.
6. Press the microphone icon 🎧 and start conversing!

---

## 🏗️ Stack Choices

1. **Frontend Core:** `Vite` + `React (TypeScript)`
   - **Why:** Vite's instantaneous hot-module reloading and optimized builds provide incredibly fast iteration loops. React's functional state natively handles complex audio streams mapped against a DOM tree without losing reference tracks.
2. **Styling:** `Vanilla CSS`
   - **Why:** To rigorously enforce visual excellence, customized premium theming, and dark-mode aesthetic tokens natively without relying on heavy third-party utility loaders, preserving an exclusive brand identity.
3. **Backend/API:** `Serverless Direct Fetch (Fetch API)`
   - **Why:** Because this assignment inherently evaluates the prompt latency and response structures over system scale logistics, routing directly through Groq's low-latency proxy via the browser's native Fetch API prevents proxy roundtrip penalties, maximizing streaming speeds.
4. **Icons & Misc:** `Lucide React` & `UUID`
   - **Why:** Kept extremely lightweight to avoid monolithic bundle structures.

---

## 🧠 Prompt Strategy

The prompting foundation operates on two independent architectural tracks:

### 1. The Real-time Parser (Live Suggestions)
**Strategy:** *Categorical Context Sliding*
- I prompt `llama-3.3-70b-versatile` utilizing a strict schema-mapped framework.
- By defining an aggressive constraint (`Output MUST be valid JSON`), it completely ignores standard conversational latency blocks (such as "Here are your options...").
- I provided explicitly curated categorizations (`[FACT-CHECK, QUESTION TO ASK, TALKING POINT, CLARIFICATION]`). Defining exact scopes drastically boosts the model's accuracy, bypassing generic filler and forcing it to scan the transcript context rigorously for logic errors (Factorial checks) or open threads (Questions).

### 2. The Deep-Dive Handler (Chat)
**Strategy:** *Anchored RAG Simulation*
- Rather than standard zero-shot prompts, the Chat prompt aggregates the `[Full Transcript Context]`, plus the `[Clicked Live Suggestion]` string if triggered.
- It operates under a "Copilot Persona" constraint: `"Give a highly detailed elaboration utilizing only facts found in the transcript."` This heavily anchors the model against the transcript to limit external hallucinations while maintaining a high analytical depth.

---

## ⚖️ Tradeoffs & Technical Limitations

1. **Client-Side API Key Injection vs Backend Proxy:**
   - **Tradeoff:** Storing `gsk_...` keys in `localStorage` exposes them to the client. In an actual production environment scaling to millions, we would inject a secure `Node.js`/`Go` microservice proxy enforcing JWT rate limiting. This architecture was chosen entirely to satisfy the zero-persistence, Vercel-ready deployable constraint. 
2. **Audio Chunking vs WebSockets (WebRTC):**
   - **Tradeoff:** Currently, the system uses browser native `MediaRecorder` instances to slice the microphone feed natively every `~30` seconds safely building complete `.webm`/`.mp4` wrappers. While functional, it trades off absolute pure streaming capability. In production, TwinMind would likely use continuous bi-directional `WebSockets` mapping binary audio chunks to the server instantly for sub-second Transcription.
3. **Polling vs Event Hooks:**
   - The middle column relies on a 30-second interval poll to dispatch `Suggestions`. This allows the UI to feel "Alive" and reduces aggressive rate limits on Groq tokens. However, a more robust solution would be event-driven (`fetchSuggestions(transcript)` only triggers when a silence gap in the Speech Recognition tree is discovered).
4. **Whisper Hallucinations:**
   - OpenAI's Whisper model (hosted on Groq) famously hallucinates output strings (like `"Thank you."`) against background noise or room echoes. To offset this, the browser forces a strict `temperature: 0.2` and filters known false-positives at runtime through edge sanitization scripts.
