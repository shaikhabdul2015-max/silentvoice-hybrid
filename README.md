# SilentVoice Pro — Two-Way Hybrid AI Assistive Communicator

Built for the **#BuildHybridAI 2026 Hackathon** using **Firebase AI Logic** (`PREFER_ON_DEVICE` + `PREFER_IN_CLOUD`) and **Firebase App Check**.

## 🌟 Problem & Social Impact
Over 430 million people worldwide experience disabling hearing or speech loss. In urgent or low-connectivity spaces (hospitals, subways, rural clinics), cloud-only tools fail due to latency or poor internet, leaving deaf and mute individuals unable to communicate quickly.

## 🚀 Key Features
1. **⚡ Speak for Me (On-Device Priority AI):** Converts broken keywords into polite, natural spoken sentences with zero latency and offline fallback via Web Speech Synthesis.
2. **🎙️ Listen to Other Person (Two-Way Live Caption + AI Simplifier):** Captures spoken words from doctors/officials via Speech Recognition and simplifies them into easy visual text + emojis.
3. **🌐 Bilingual Support (English & Hindi):** Instant switching between English (`en-US`) and Hindi (`hi-IN`) for real-world accessibility.
4. **🚨 One-Tap Emergency SOS:** Visual screen strobe + urgent audio alert for critical safety situations.
5. **☁️ Cloud Medical/Official Report (`gemini-3.8-flash`):** Synthesizes the entire two-way conversation log into a structured 3-bullet summary for doctors or officials.

## 🛠️ Architecture
- **Frontend:** Vanilla JS + Vite (Lightweight, mobile-first PWA architecture)
- **Hybrid AI:** Firebase AI Logic SDK (`InferenceMode.PREFER_ON_DEVICE` & `PREFER_IN_CLOUD`)
- **Security:** Firebase App Check enforced (`CustomProvider` / Debug Token verification)
