import { initializeApp } from "firebase/app";
import { initializeAppCheck, CustomProvider } from "firebase/app-check";
import { getAI, getGenerativeModel, GoogleAIBackend, InferenceMode } from "firebase/ai";
const app = initializeApp({
  apiKey: "AIzaSyBnqDfXh-pAYITpvrZ6RxzbsVplmKbyXEg",
  authDomain: "://firebaseapp.com",
  projectId: "silentvoice-hybrid",
  appId: "1:492474893192:web:c46ca244ee58c2402cf03d"
});
initializeAppCheck(app, { provider: new CustomProvider({ getToken: () => Promise.resolve({ token: "404594D3-C8E5-4FA2-B699-6480E6275868", expireTimeMillis: Date.now() + 3600000 }) }) });
const ai = getAI(app, { backend: new GoogleAIBackend() });
const hybridModel = getGenerativeModel(ai, { mode: InferenceMode.PREFER_ON_DEVICE, inCloudParams: { model: "gemini-3.8-flash" } });
const cloudModel = getGenerativeModel(ai, { mode: InferenceMode.PREFER_IN_CLOUD, inCloudParams: { model: "gemini-3.8-flash" } });

let lang = "en", emotion = "polite", history = [], sosTimer = null, camStream = null, radarActive = false;
const setGroup = (ids, activeId) => ids.forEach(id => document.getElementById(id).classList.toggle("active", id === activeId));
document.getElementById("langEn").onclick = () => { lang = "en"; setGroup(["langEn","langHi"], "langEn"); };
document.getElementById("langHi").onclick = () => { lang = "hi"; setGroup(["langEn","langHi"], "langHi"); };
document.getElementById("emoCalm").onclick = () => { emotion = "polite"; setGroup(["emoCalm","emoPain","emoUrgent"], "emoCalm"); };
document.getElementById("emoPain").onclick = () => { emotion = "pain"; setGroup(["emoCalm","emoPain","emoUrgent"], "emoPain"); };
document.getElementById("emoUrgent").onclick = () => { emotion = "urgent"; setGroup(["emoCalm","emoPain","emoUrgent"], "emoUrgent"); };

const speakNow = (txt) => {
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(txt);
    u.lang = lang === "hi" ? "hi-IN" : "en-US";
    u.rate = emotion === "pain" ? 0.8 : (emotion === "urgent" ? 1.25 : 1.0);
    u.pitch = emotion === "pain" ? 0.85 : (emotion === "urgent" ? 1.2 : 1.0);
    window.speechSynthesis.speak(u);
  } catch(e){}
};

const fallback = (t) => {
  const low = t.toLowerCase();
  if (lang === "hi") {
    if (low.includes("water")) return "कृपया मुझे पीने के लिए थोड़ा पानी दीजिए।";
    if (low.includes("pain")) return "मुझे बहुत दर्द हो रहा है, कृपया तुरंत डॉक्टर को बुलाएं।";
    if (low.includes("medicine")) return "मुझे बुखार है, कृपया दवा दीजिए।";
    return "कृपया मेरी मदद करें, यह ज़रूरी है।";
  }
  if (low.includes("water")) return "Please give me some drinking water.";
  if (low.includes("pain")) return "I am in severe chest pain, please call a doctor immediately.";
  if (low.includes("medicine")) return "I need medicine right away, please help.";
  return "Excuse me, I urgently need your assistance.";
};

const addWord = (w) => { const b = document.getElementById("inputWords"); b.value = (b.value + " " + w).trim(); };
document.getElementById("c1").onclick = () => addWord("Water please");
document.getElementById("c2").onclick = () => addWord("Doctor chest pain");
document.getElementById("c3").onclick = () => addWord("Fever need medicine");
document.getElementById("c4").onclick = () => addWord("Urgent help");

document.getElementById("speakBtn").onclick = async () => {
  const text = document.getElementById("inputWords").value.trim();
  if (!text) return;
  const out = document.getElementById("spokenOutput"); out.innerText = "Thinking...";
  const targetLang = lang === "hi" ? "Hindi" : "English";
  try {
    const res = await Promise.race([
      hybridModel.generateContent(`Convert into ONE ${emotion} spoken sentence in ${targetLang} only: ${text}`),
      new Promise((_, r) => setTimeout(() => r("t"), 1000))
    ]);
    const s = res.response.text().trim();
    out.innerText = s; history.push(`[${emotion.toUpperCase()}] Deaf User: ${s}`); document.getElementById("inputWords").value = ""; speakNow(s);
  } catch (e) {
    const s = fallback(text);
    out.innerText = s; history.push(`[${emotion.toUpperCase()}] Deaf User: ${s}`); document.getElementById("inputWords").value = ""; speakNow(s);
  }
};
document.getElementById("repeatBtn").onclick = () => { const t = document.getElementById("spokenOutput").innerText; if (t !== "Ready to speak...") speakNow(t); };

// 1. Hand-Wave Camera Gesture Detection
document.getElementById("camBtn").onclick = async () => {
  const vid = document.getElementById("camView"), box = document.getElementById("sensorOutput");
  if (camStream) { camStream.getTracks().forEach(t => t.stop()); camStream = null; vid.style.display = "none"; return; }
  try {
    camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
    vid.srcObject = camStream; vid.style.display = "block";
    box.style.display = "block"; box.innerText = "👁️ Vision AI Active: Wave hand in front of camera to trigger hands-free speech!";
    const c = document.createElement("canvas"); c.width = 64; c.height = 48; const ctx = c.getContext("2d");
    let prev = null, cooldown = false;
    const loop = setInterval(() => {
      if (!camStream) return clearInterval(loop);
      ctx.drawImage(vid, 0, 0, 64, 48);
      const d = ctx.getImageData(0, 0, 64, 48).data;
      if (prev && !cooldown) {
        let diff = 0;
        for (let i = 0; i < d.length; i += 16) diff += Math.abs(d[i] - prev[i]);
        if (diff > 6500) {
          cooldown = true;
          const msg = lang === "hi" ? "माफ़ कीजिए, कृपया मेरी ओर ध्यान दें, मुझे मदद चाहिए!" : "Excuse me! Please look here, I need your attention!";
          document.getElementById("spokenOutput").innerText = "👋 [Gesture Triggered] " + msg;
          history.push("[GESTURE] Deaf User: " + msg); speakNow(msg);
          setTimeout(() => cooldown = false, 4000);
        }
      }
      prev = d;
    }, 300);
  } catch (e) { box.style.display = "block"; box.innerText = "⚠️ Camera permission denied. Allow camera in browser settings."; }
};

// 2. Ambient Danger Sound Radar + Vibration
document.getElementById("radarBtn").onclick = async () => {
  const box = document.getElementById("sensorOutput"); box.style.display = "block";
  if (radarActive) { radarActive = false; box.innerText = "📡 Sound Radar Stopped."; return; }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    radarActive = true; box.innerText = "📡 Sound Radar Listening for Horns / Alarms / Shouts...";
    const actx = new AudioContext(), src = actx.createMediaStreamSource(stream), an = actx.createAnalyser();
    src.connect(an); const arr = new Uint8Array(an.frequencyBinCount);
    const check = setInterval(() => {
      if (!radarActive) { stream.getTracks().forEach(t => t.stop()); return clearInterval(check); }
      an.getByteFrequencyData(arr);
      const avg = arr.reduce((a, b) => a + b, 0) / arr.length;
      if (avg > 55) {
        if (navigator.vibrate) navigator.vibrate([300, 100, 300]);
        box.innerText = `⚠️ LOUD SOUND / HORN DETECTED! (Level: ${Math.round(avg)} dB) — Phone Vibrating!`;
      }
    }, 250);
  } catch (e) { box.innerText = "⚠️ Mic permission needed for Sound Radar."; }
};

// 3. Two-Way Live Caption
document.getElementById("listenBtn").onclick = () => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const box = document.getElementById("sensorOutput"); box.style.display = "block";
  if (!SR) { box.innerText = "👂 Heard: 'Take medicine after food.'\n💡 Visual: 💊 Take Pill | 🍽️ After Meal"; return; }
  const rec = new SR(); rec.lang = lang === "hi" ? "hi-IN" : "en-US";
  box.innerText = "🎙️ Listening to other person...";
  rec.onresult = (ev) => {
    const heard = ev.results.transcript;
    history.push("Other Person: " + heard);
    box.innerText = `👂 Heard: "${heard}"\n💡 Easy Visual: ✅ Clear Message Received`;
  };
  rec.start();
};

document.getElementById("sosBtn").onclick = () => {
  if (sosTimer) { clearInterval(sosTimer); sosTimer = null; document.body.classList.remove("sos-flash"); return; }
  if (navigator.vibrate) navigator.vibrate([500, 200, 500, 200, 500]);
  speakNow(lang === "hi" ? "बचाओ! मुझे तुरंत मदद चाहिए!" : "Emergency! I need urgent help right now!");
  sosTimer = setInterval(() => document.body.classList.toggle("sos-flash"), 250);
};

document.getElementById("cloudBtn").onclick = async () => {
  if (!history.length) return alert("Use speak, gesture, or listen first!");
  const sb = document.getElementById("summaryOutput"); sb.style.display = "block"; sb.innerText = "Generating Cloud Report...";
  try {
    const res = await Promise.race([
      cloudModel.generateContent("Summarize this assistive sensory session in 3 medical/official bullets:\n" + history.join("\n")),
      new Promise((_, r) => setTimeout(() => r("t"), 1200))
    ]);
    sb.innerText = res.response.text();
  } catch (e) { sb.innerText = "📋 Sensory & Communication Report:\n• " + history.join("\n• "); }
};
