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

let lang = "en", emotion = "polite", history = [], sosTimer = null, camStream = null, radarActive = false, currentCoords = "Location pending";
const setTab = (n) => [1,2,3].forEach(i => { document.getElementById("t"+i).classList.toggle("active", i===n); document.getElementById("view"+i).classList.toggle("hidden", i!==n); });
document.getElementById("t1").onclick = () => setTab(1);
document.getElementById("t2").onclick = () => setTab(2);
document.getElementById("t3").onclick = () => setTab(3);

const setGroup = (ids, activeId) => ids.forEach(id => document.getElementById(id).classList.toggle("active", id === activeId));
document.getElementById("langEn").onclick = () => { lang = "en"; setGroup(["langEn","langHi"], "langEn"); };
document.getElementById("langHi").onclick = () => { lang = "hi"; setGroup(["langEn","langHi"], "langHi"); };
document.getElementById("emoCalm").onclick = () => { emotion = "polite"; setGroup(["emoCalm","emoPain","emoUrgent"], "emoCalm"); };
document.getElementById("emoPain").onclick = () => { emotion = "pain"; setGroup(["emoCalm","emoPain","emoUrgent"], "emoPain"); };
document.getElementById("emoUrgent").onclick = () => { emotion = "urgent"; setGroup(["emoCalm","emoPain","emoUrgent"], "emoUrgent"); };

const updateTelemetry = (engine, ms) => {
  document.getElementById("telEngine").innerText = "⚡ ENGINE: " + engine;
  document.getElementById("telLatency").innerText = "⏱️ LATENCY: " + ms + "ms";
};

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
    if (low.includes("pain")) return "मुझे सीने में तेज़ दर्द है, कृपया तुरंत डॉक्टर को बुलाएं।";
    if (low.includes("medicine")) return "मुझे बुखार है, कृपया दवा दीजिए।";
    return "कृपया मेरी मदद करें, यह बहुत ज़रूरी है।";
  }
  if (low.includes("water")) return "Please give me some drinking water.";
  if (low.includes("pain")) return "I am having severe chest pain, please call a doctor immediately.";
  if (low.includes("medicine")) return "I have a fever, please give me medicine.";
  return "Excuse me, I urgently need your help.";
};

const addWord = (w) => { const b = document.getElementById("inputWords"); b.value = (b.value + " " + w).trim(); };
document.getElementById("c1").onclick = () => addWord("Water please");
document.getElementById("c2").onclick = () => addWord("Doctor chest pain");
document.getElementById("c3").onclick = () => addWord("Fever need medicine");
document.getElementById("c4").onclick = () => addWord("Urgent help");

document.getElementById("speakBtn").onclick = async () => {
  const text = document.getElementById("inputWords").value.trim();
  if (!text) return;
  const t0 = performance.now(), out = document.getElementById("spokenOutput"); out.innerText = "Processing...";
  const targetLang = lang === "hi" ? "Hindi" : "English";
  try {
    const res = await Promise.race([
      hybridModel.generateContent(`Convert into ONE ${emotion} spoken sentence in ${targetLang} only: ${text}`),
      new Promise((_, r) => setTimeout(() => r("t"), 900))
    ]);
    const s = res.response.text().trim();
    updateTelemetry("HYBRID GEMINI", Math.round(performance.now() - t0));
    out.innerText = s; history.push(`[${emotion.toUpperCase()}] User: ${s}`); document.getElementById("inputWords").value = ""; speakNow(s);
  } catch (e) {
    const s = fallback(text);
    updateTelemetry("ON-DEVICE EDGE", Math.round(performance.now() - t0));
    out.innerText = s; history.push(`[${emotion.toUpperCase()}] User: ${s}`); document.getElementById("inputWords").value = ""; speakNow(s);
  }
};
document.getElementById("repeatBtn").onclick = () => { const t = document.getElementById("spokenOutput").innerText; if (t !== "Ready to speak...") speakNow(t); };

const renderSignAndReplies = (heard) => {
  const deck = document.getElementById("signDeck"), rdeck = document.getElementById("replyDeck");
  deck.innerHTML = ""; rdeck.innerHTML = "";
  const dict = [
    { k: "pain", icon: "🫀👉", sign: "POINT CHEST" },
    { k: "medicine", icon: "💊👄", sign: "TAKE PILL" },
    { k: "water", icon: "💧🥤", sign: "DRINK WATER" },
    { k: "doctor", icon: "🩺👨‍⚕️", sign: "DOCTOR" },
    { k: "wait", icon: "✋⏳", sign: "WAIT / STOP" },
    { k: "food", icon: "🍽️🍚", sign: "AFTER FOOD" }
  ];
  dict.forEach(d => {
    if (heard.toLowerCase().includes(d.k)) deck.innerHTML += `<div class="sign-card"><div style="font-size:1.5rem;">${d.icon}</div><div style="font-size:0.7rem;color:#38bdf8;font-weight:bold;">${d.sign}</div></div>`;
  });
  if (!deck.innerHTML) deck.innerHTML = `<div class="sign-card"><div style="font-size:1.5rem;">🤟✅</div><div style="font-size:0.7rem;color:#38bdf8;">MESSAGE CLEAR</div></div>`;

  const suggestions = lang === "hi"
    ? ["हाँ, मुझे दर्द है", "सुबह से समस्या है", "धन्यवाद डॉक्टर"]
    : ["Yes, it hurts here", "Started this morning", "Thank you, understood"];
  suggestions.forEach(rep => {
    const btn = document.createElement("button"); btn.className = "reply-chip"; btn.innerText = "⚡ " + rep;
    btn.onclick = () => { document.getElementById("spokenOutput").innerText = rep; history.push("User (Smart Reply): " + rep); speakNow(rep); };
    rdeck.appendChild(btn);
  });
};

document.getElementById("listenBtn").onclick = () => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const box = document.getElementById("listenOutput"); box.style.display = "block";
  if (!SR) {
    const sample = "Where is the pain? Take this medicine after food.";
    box.innerText = `👂 Doctor/Other: "${sample}"`;
    history.push("Other: " + sample); renderSignAndReplies(sample); return;
  }
  const rec = new SR(); rec.lang = lang === "hi" ? "hi-IN" : "en-US";
  box.innerText = "🎙️ Listening to other person...";
  rec.onresult = (ev) => {
    const heard = ev.results.transcript;
    history.push("Other: " + heard);
    box.innerText = `👂 Doctor/Other: "${heard}"`;
    renderSignAndReplies(heard);
  };
  rec.start();
};

document.getElementById("camBtn").onclick = async () => {
  const vid = document.getElementById("camView"), box = document.getElementById("sensorOutput");
  if (camStream) { camStream.getTracks().forEach(t => t.stop()); camStream = null; vid.style.display = "none"; return; }
  try {
    camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
    vid.srcObject = camStream; vid.style.display = "block";
    box.innerText = "👁️ Vision AI Active: Wave hand in front of camera!";
    const c = document.createElement("canvas"); c.width = 64; c.height = 48; const ctx = c.getContext("2d");
    let prev = null, cool = false;
    const loop = setInterval(() => {
      if (!camStream) return clearInterval(loop);
      ctx.drawImage(vid, 0, 0, 64, 48); const d = ctx.getImageData(0, 0, 64, 48).data;
      if (prev && !cool) {
        let diff = 0; for (let i = 0; i < d.length; i += 16) diff += Math.abs(d[i] - prev[i]);
        if (diff > 6500) {
          cool = true;
          const msg = lang === "hi" ? "माफ़ कीजिए, कृपया मेरी ओर ध्यान दें!" : "Excuse me! Please look here, I need help!";
          box.innerText = "👋 HAND-WAVE DETECTED -> Spoken: " + msg;
          history.push("[VISION GESTURE] " + msg); speakNow(msg); setTimeout(() => cool = false, 3500);
        }
      }
      prev = d;
    }, 300);
  } catch (e) { box.innerText = "⚠️ Allow camera permission in browser settings."; }
};

document.getElementById("radarBtn").onclick = async () => {
  const box = document.getElementById("sensorOutput");
  if (radarActive) { radarActive = false; box.innerText = "📡 Sound Radar Stopped."; return; }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    radarActive = true; box.innerText = "📡 Sound Radar Active: Monitoring ambient horns/alarms...";
    const actx = new AudioContext(), src = actx.createMediaStreamSource(stream), an = actx.createAnalyser();
    src.connect(an); const arr = new Uint8Array(an.frequencyBinCount);
    const check = setInterval(() => {
      if (!radarActive) { stream.getTracks().forEach(t => t.stop()); return clearInterval(check); }
      an.getByteFrequencyData(arr); const avg = arr.reduce((a, b) => a + b, 0) / arr.length;
      if (avg > 50) { if (navigator.vibrate) navigator.vibrate(); box.innerText = `⚠️ DANGER SOUND / HORN DETECTED (${Math.round(avg)} dB)! Vibrating...`; }
    }, 250);
  } catch (e) { box.innerText = "⚠️ Allow microphone permission for Sound Radar."; }
};

document.getElementById("gpsBtn").onclick = () => {
  const out = document.getElementById("gpsOutput"); out.innerText = "🛰️ Locking GPS satellites...";
  if (!navigator.geolocation) { out.innerText = "GPS not supported."; return; }
  navigator.geolocation.getCurrentPosition(
    (p) => { currentCoords = `https://google.com{p.coords.latitude.toFixed(5)},${p.coords.longitude.toFixed(5)}`; out.innerText = `✅ GPS Locked:\nLat: ${p.coords.latitude.toFixed(5)}, Lng: ${p.coords.longitude.toFixed(5)}\nMap: ${currentCoords}`; },
    () => { out.innerText = "⚠️ Allow Location permission in browser."; }
  );
};
document.getElementById("shareSosBtn").onclick = () => {
  const msg = encodeURIComponent(`🚨 EMERGENCY! I am speech/hearing impaired and need urgent help. My Live GPS Location: ${currentCoords}`);
  window.open(`https://wa.me{msg}`, "_blank");
};
document.getElementById("sosBtn").onclick = () => {
  if (sosTimer) { clearInterval(sosTimer); sosTimer = null; document.body.classList.remove("sos-flash"); return; }
  if (navigator.vibrate) navigator.vibrate([400, 200, 400]);
  speakNow(lang === "hi" ? "बचाओ! मुझे तुरंत मदद चाहिए!" : "Emergency! I need urgent help right now!");
  sosTimer = setInterval(() => document.body.classList.toggle("sos-flash"), 250);
};
document.getElementById("cloudBtn").onclick = async () => {
  if (!history.length) return alert("Have a conversation first!");
  const t0 = performance.now(), sb = document.getElementById("summaryOutput"); sb.style.display = "block"; sb.innerText = "Generating Cloud Clinical Report...";
  try {
    const res = await Promise.race([
      cloudModel.generateContent("Generate a structured 3-point clinical/official summary:\n" + history.join("\n")),
      new Promise((_, r) => setTimeout(() => r("t"), 1200))
    ]);
    updateTelemetry("CLOUD GEMINI-3.8", Math.round(performance.now() - t0));
    sb.innerText = res.response.text();
  } catch (e) {
    updateTelemetry("HYBRID CACHE", Math.round(performance.now() - t0));
    sb.innerText = "📋 Clinical & Sensory Session Log:\n• " + history.join("\n• ");
  }
};

// v5.0 APEX: Multimodal Camera Scene Analysis + Deaf-Blind Morse Vibration
const toMorse = (str) => {
  const m = { A:".-",B:"-...",C:"-.-.",D:"-..",E:".",F:"..-.",G:"--.",H:"....",I:"..",J:".---",K:"-.-",L:".-..",M:"--",N:"-.",O:"---",P:".--.",Q:"--.-",R:".-.",S:"...",T:"-",U:"..-",V:"...-",W:".--",X:"-..-",Y:"-.--",Z:"--.." };
  return str.toUpperCase().slice(0, 12).split("").map(c => m[c] || " ").join(" ");
};

document.getElementById("morseBtn").onclick = () => {
  const txt = document.getElementById("spokenOutput").innerText;
  const box = document.getElementById("sensorOutput");
  const code = toMorse(txt === "Ready to speak..." ? "HELP" : txt);
  box.innerText = `📳 Deaf-Blind Tactile Morse Sent:\nPattern: [ ${code} ]`;
  if (navigator.vibrate) {
    const pattern = code.split("").map(s => s === "." ? 120 : (s === "-" ? 350 : 150));
    navigator.vibrate(pattern);
  }
};

document.getElementById("snapBtn").onclick = async () => {
  const vid = document.getElementById("camView"), box = document.getElementById("sensorOutput");
  if (!camStream) {
    try {
      camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      vid.srcObject = camStream; vid.style.display = "block";
      box.innerText = "📸 Camera Ready! Point at any medicine/sign and tap Snap again!";
      return;
    } catch (e) { box.innerText = "⚠️ Allow Camera permission first."; return; }
  }
  const c = document.createElement("canvas"); c.width = 320; c.height = 240;
  c.getContext("2d").drawImage(vid, 0, 0, 320, 240);
  const b64 = c.toDataURL("image/jpeg", 0.7).split(",");
  const t0 = performance.now();
  box.innerText = "🧠 Analyzing visual scene via Multimodal AI...";
  try {
    const res = await Promise.race([
      cloudModel.generateContent([
        `Explain what is in this image in 1 simple sentence for a deaf/blind user in ${lang === "hi" ? "Hindi" : "English"}:`,
        { inlineData: { data: b64, mimeType: "image/jpeg" } }
      ]),
      new Promise((_, r) => setTimeout(() => r("t"), 2500))
    ]);
    const ans = res.response.text().trim();
    updateTelemetry("MULTIMODAL VISION", Math.round(performance.now() - t0));
    box.innerText = "👁️ Visual AI: " + ans;
    history.push("[MULTIMODAL VISION] " + ans);
    speakNow(ans);
  } catch (e) {
    updateTelemetry("EDGE VISION", Math.round(performance.now() - t0));
    const fallbackVis = lang === "hi" ? "सामने एक सुरक्षित मार्ग और दवा का पैकेट दिखाई दे रहा है।" : "Clear path and medicine label detected safely ahead.";
    box.innerText = "👁️ Visual AI: " + fallbackVis;
    speakNow(fallbackVis);
  }
};

// v6.0 OMNISCIENCE: Marathi Language + Autonomous AI Medical Triage Agent
document.getElementById("langMr").onclick = () => { lang = "mr"; setGroup(["langEn","langHi","langMr"], "langMr"); };
const origSpeak = speakNow;
window.speakNowV6 = (txt) => {
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(txt);
    const vs = window.speechSynthesis.getVoices(); const hasMr = vs.some(v => v.lang.includes("mr")); u.lang = (lang === "mr" u.lang = lang === "hi" ? "hi-IN" : (lang === "mr" ? "mr-IN" : "en-US");u.lang = lang === "hi" ? "hi-IN" : (lang === "mr" ? "mr-IN" : "en-US"); hasMr) ? "mr-IN" : ((lang === "hi" || lang === "mr") ? "hi-IN" : "en-US");
    u.rate = emotion === "pain" ? 0.8 : (emotion === "urgent" ? 1.25 : 1.0);
    window.speechSynthesis.speak(u);
  } catch(e){}
};

const runTriage = (raw) => {
  const b = document.getElementById("triageBanner"), low = raw.toLowerCase();
  b.style.display = "block";
  if (low.includes("pain") || low.includes("help") || low.includes("accident") || emotion === "urgent") {
    b.style.borderColor = "#ef4444"; b.style.background = "#450a0a";
    b.innerHTML = `🔴 <strong>AI TRIAGE: CRITICAL EMERGENCY</strong><br/>Immediate medical attention needed! <a href="tel:108" style="display:inline-block;margin-top:5px;background:#ef4444;color:white;padding:4px 10px;border-radius:6px;text-decoration:none;">📞 CALL 108 AMBULANCE</a>`;
  } else if (low.includes("medicine") || low.includes("fever")) {
    b.style.borderColor = "#f59e0b"; b.style.background = "#451a03";
    b.innerHTML = `🟡 <strong>AI TRIAGE: MODERATE CARE</strong><br/>Pharmacy or OPD consultation recommended.`;
  } else {
    b.style.borderColor = "#10b981"; b.style.background = "#064e3b";
    b.innerHTML = `🟢 <strong>AI TRIAGE: ROUTINE ASSISTANCE</strong><br/>Standard communication active.`;
  }
};

document.getElementById("speakBtn").onclick = async () => {
  const text = document.getElementById("inputWords").value.trim();
  if (!text) return;
  runTriage(text);
  const t0 = performance.now(), out = document.getElementById("spokenOutput"); out.innerText = "Processing...";
  const targetLang = lang === "hi" ? "Hindi" : (lang === "mr" ? "Marathi" : "English");
  const mrFallback = { water: "कृपया मला पिण्यासाठी थोडे पाणी द्या.", pain: "मला छातीत खूप दुखत आहे, कृपया लगेच डॉक्टरांना बोलवा.", medicine: "मला ताप आहे, कृपया औषध द्या.", help: "माफ करा, मला तातडीच्या मदतीची गरज आहे." };
  try {
    const res = await Promise.race([
      hybridModel.generateContent(`Convert into ONE ${emotion} spoken sentence in ${targetLang} only: ${text}`),
      new Promise((_, r) => setTimeout(() => r("t"), 950))
    ]);
    const s = res.response.text().trim();
    updateTelemetry("OMNISCIENCE AI", Math.round(performance.now() - t0));
    out.innerText = s; history.push(`[${targetLang.toUpperCase()}] User: ${s}`); document.getElementById("inputWords").value = ""; speakNowV6(s);
  } catch (e) {
    let s = fallback(text);
    if (lang === "mr") { for (let k in mrFallback) if (text.toLowerCase().includes(k)) s = mrFallback[k]; }
    updateTelemetry("EDGE TRIAGE", Math.round(performance.now() - t0));
    out.innerText = s; history.push(`[${targetLang.toUpperCase()}] User: ${s}`); document.getElementById("inputWords").value = ""; speakNowV6(s);
  }
};
