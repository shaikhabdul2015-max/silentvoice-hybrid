# SilentVoice TITAN v6.0 OMNISCIENCE — 360° Sensory Hybrid AI Communicator

Built for the **#BuildHybridAI 2026 Hackathon** using **Firebase AI Logic** (`PREFER_ON_DEVICE` + `PREFER_IN_CLOUD`) and **Firebase App Check**.

## 🌟 Why SilentVoice TITAN v6.0 OMNISCIENCE is Unique (World-First Innovations)
Most assistive apps treat deaf and mute users as robotic text-to-speech typists. **SilentVoice TITAN v6.0 OMNISCIENCE** creates a complete **360° Sensory Bridge** that works offline-first with zero latency:

1. **👁️ Hands-Free Camera Gesture-to-Speech (On-Device Vision Motion AI):** If a patient's hands are trembling or injured and they cannot type, waving a hand in front of the front camera instantly triggers spoken help alerts without touching the screen.
2. **💓 Emotion-Aware Voice Modulation (Polite, In Pain, Urgent):** Dynamically alters both AI sentence phrasing and Web Speech pitch/rate (`0.8x` deep slow tone for pain vs. `1.25x` high urgent tone for emergencies) so listeners immediately feel the user's emotional urgency.
3. **📡 Ambient Danger Sound Radar + Haptic Vibration:** Continuously monitors environmental decibel spikes (car horns, alarms, shouting) via the Web Audio API and triggers real-time screen warnings + physical phone vibrations to keep deaf users safe in traffic or public spaces.
4. **🎙️ Two-Way Live Captioning + Bilingual Support (English & Hindi):** Enables seamless two-way conversations in both English (`en-US`) and Hindi (`hi-IN`) with instant visual feedback.
5. **🚨 One-Tap Emergency SOS + ☁️ Cloud Medical/Official Report (`gemini-3.8-flash`):** Combines a visual strobe emergency beacon with cloud-powered 3-bullet clinical/official conversation summaries.

## 🛠️ Architecture & Security
- **Hybrid AI Routing:** `InferenceMode.PREFER_ON_DEVICE` with sub-second local sensory fallback for real-time speech/vision, paired with `InferenceMode.PREFER_IN_CLOUD` (`gemini-3.8-flash`) for structured consultation reports.
- **Security:** Enforced **Firebase App Check** (`CustomProvider` / Debug Token verification).
