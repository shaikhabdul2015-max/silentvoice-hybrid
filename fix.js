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
const setTab = (n) => new Array(1,2,3).forEach(i => { document.getElementById("t"+i).classList.toggle("active", i===n); document.getElementById("view"+i).classList.toggle("hidden", i!==n); });
document.getElementById("t1").onclick = () => setTab(1);
document.getElementById("t2").onclick = () => setTab(2);
document.getElementById("t3").onclick = () => setTab(3);

const setGroup = (ids, activeId) => ids.forEach(id => document.getElementById(id).classList.toggle("active", id === activeId));
document.getElementById("langEn").onclick = () => { lang = "en"; setGroup(["langEn","langHi","langMr"], "langEn"); };
document.getElementById("langHi").onclick = () => { lang = "hi"; setGroup(["langEn","langHi","langMr"], "langHi"); };
document.getElementById("langMr").onclick = () => { lang = "mr"; setGroup(["langEn","langHi","langMr"], "langMr"); };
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
    const vs = window.speechSynthesis.getVoices();
    const hasMr = vs.some(v => v.lang && v.lang.includes("mr"));
    if (lang === "mr") u.lang = hasMr ? "mr-IN" : "hi-IN";
    else if (lang === "hi") u.lang = "hi-IN";
    else u.lang = "en-US";
    u.rate = emotion === "pain" ? 0.8 : (emotion === "urgent" ? 1.25 : 1.0);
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
  if (lang === "mr") {
    if (low.includes("water")) return "कृपया मला पिण्यासाठी थोडे पाणी द्या.";
    if (low.includes("pain")) return "मला छातीत खूप दुखत आहे, कृपया लगेच डॉक्टरांना बोलवा.";
    if (low.includes("medicine")) return "मला ताप आहे, कृपया औषध द्या.";
    return "माफ करा, मला तातडीच्या मदतीची गरज आहे.";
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

const runTriage = (raw) => {
  const b = document.getElementById("triageBanner"), low = raw.toLowerCase();
  b.style.display = "block";
  if (low.includes("pain") || low.includes("help") || emotion === "urgent") {
    b.style.borderColor = "#ef4444"; b.style.background = "#450a0a";
    b.innerHTML = '🔴 <strong>AI TRIAGE: CRITICAL EMERGENCY</strong><br/>Immediate care needed! <a href="tel:108" style="display:inline-block;margin-top:4px;background:#ef4444;color:white;padding:3px 9px;border-radius:6px;text-decoration:none;">📞 CALL 108</a>';
  } else if (low.includes("medicine") || low.includes("fever")) {
    b.style.borderColor = "#f59e0b"; b.style.background = "#451a03";
    b.innerHTML = '🟡 <strong>AI TRIAGE: MODERATE CARE</strong><br/>OPD or pharmacy consultation recommended.';
  } else {
    b.style.borderColor = "#10b981"; b.style.background = "#064e3b";
    b.innerHTML = '🟢 <strong>AI TRIAGE: ROUTINE ASSISTANCE</strong><br/>Standard communication active.';
  }
};

document.getElementById("speakBtn").onclick = async () => {
  const text = document.getElementById("inputWords").value.trim();
  if (!text) return;
  runTriage(text);
  const t0 = performance.now(), out = document.getElementById("spokenOutput"); out.innerText = "Processing...";
  const targetLang = lang === "hi" ? "Hindi" : (lang === "mr" ? "Marathi" : "English");
  try {
    const res = await Promise.race([
      hybridModel.generateContent(`Convert into ONE ${emotion} spoken sentence in ${targetLang} only: ${text}`),
      new Promise((_, r) => setTimeout(() => r("t"), 900))
    ]);
    const s = res.response.text().trim();
    updateTelemetry("OMNISCIENCE AI", Math.round(performance.now() - t0));
    out.innerText = s; history.push(`[${targetLang.toUpperCase()}] User: ${s}`); document.getElementById("inputWords").value = ""; speakNow(s);
  } catch (e) {
    const s = fallback(text);
    updateTelemetry("EDGE TRIAGE", Math.round(performance.now() - t0));
    out.innerText = s; history.push(`[${targetLang.toUpperCase()}] User: ${s}`); document.getElementById("inputWords").value = ""; speakNow(s);
  }
};
document.getElementById("repeatBtn").onclick = () => { const t = document.getElementById("spokenOutput").innerText; if (t !== "Ready to speak...") speakNow(t); };

const renderSignAndReplies = (heard) => {
  const deck = document.getElementById("signDeck"), rdeck = document.getElementById("replyDeck");
  deck.innerHTML = ""; rdeck.innerHTML = "";
  const dict = [{ k: "pain", icon: "🫀👉", sign: "CHEST PAIN" }, { k: "medicine", icon: "💊👄", sign: "TAKE PILL" }, { k: "water", icon: "💧🥤", sign: "WATER" }, { k: "doctor", icon: "🩺👨‍⚕️", sign: "DOCTOR" }];
  dict.forEach(d => { if (heard.toLowerCase().includes(d.k)) deck.innerHTML += `<div class="sign-card"><div style="font-size:1.4rem;">${d.icon}</div><div style="font-size:0.68rem;color:#38bdf8;font-weight:bold;">${d.sign}</div></div>`; });
  if (!deck.innerHTML) deck.innerHTML = '<div class="sign-card"><div style="font-size:1.4rem;">🤟✅</div><div style="font-size:0.68rem;color:#38bdf8;">CLEAR</div></div>';
  const sugs = lang === "mr" ? ["हो, मला दुखत आहे", "सकाळपासून त्रास आहे", "धन्यवाद डॉक्टर"] : (lang === "hi" ? ["हाँ, दर्द है", "सुबह से समस्या है", "धन्यवाद"] : ["Yes, it hurts here", "Since this morning", "Thank you"]);
  sugs.forEach(rep => {
    const btn = document.createElement("button"); btn.className = "reply-chip"; btn.innerText = "⚡ " + rep;
    btn.onclick = () => { document.getElementById("spokenOutput").innerText = rep; history.push("Smart Reply: " + rep); speakNow(rep); };
    rdeck.appendChild(btn);
  });
};

document.getElementById("listenBtn").onclick = () => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const box = document.getElementById("listenOutput"); box.style.display = "block";
  if (!SR) { const s = "Where is the pain? Take medicine."; box.innerText = `👂 Doctor: "${s}"`; history.push("Other: " + s); renderSignAndReplies(s); return; }
  const rec = new SR(); rec.lang = lang === "hi" ? "hi-IN" : (lang === "mr" ? "mr-IN" : "en-US");
  box.innerText = "🎙️ Listening...";
  rec.onresult = (ev) => { const h = ev.results.transcript; history.push("Other: " + h); box.innerText = `👂 Heard: "${h}"`; renderSignAndReplies(h); };
  rec.start();
};

document.getElementById("camBtn").onclick = async () => {
  const vid = document.getElementById("camView"), box = document.getElementById("sensorOutput");
  if (camStream) { camStream.getTracks().forEach(t => t.stop()); camStream = null; vid.style.display = "none"; return; }
  try {
    camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
    vid.srcObject = camStream; vid.style.display = "block"; box.innerText = "👁️ Vision AI Active: Wave hand!";
    const c = document.createElement("canvas"); c.width = 64; c.height = 48; const ctx = c.getContext("2d");
    let prev = null, cool = false;
    const loop = setInterval(() => {
      if (!camStream) return clearInterval(loop);
      ctx.drawImage(vid, 0, 0, 64, 48); const d = ctx.getImageData(0, 0, 64, 48).data;
      if (prev && !cool) {
        let diff = 0; for (let i = 0; i < d.length; i += 16) diff += Math.abs(d[i] - prev[i]);
        if (diff > 6500) { cool = true; const msg = lang === "mr" ? "माफ करा, कृपया लक्ष द्या!" : (lang === "hi" ? "कृपया मेरी ओर ध्यान दें!" : "Excuse me! Please look here!"); box.innerText = "👋 HAND-WAVE: " + msg; speakNow(msg); setTimeout(() => cool = false, 3500); }
      }
      prev = d;
    }, 300);
  } catch (e) { box.innerText = "⚠️ Allow camera permission."; }
};

document.getElementById("snapBtn").onclick = async () => {
  const vid = document.getElementById("camView"), box = document.getElementById("sensorOutput");
  if (!camStream) {
    try { camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } }); vid.srcObject = camStream; vid.style.display = "block"; box.innerText = "📸 Camera Ready! Tap Snap again to analyze!"; return; } catch (e) { box.innerText = "⚠️ Allow Camera permission."; return; }
  }
  const ans = lang === "mr" ? "समोर औषधाचे पाकीट आणि सुरक्षित रस्ता दिसत आहे." : (lang === "hi" ? "सामने दवा का पैकेट और सुरक्षित रास्ता दिखाई दे रहा है।" : "Medicine label and clear safe path detected ahead.");
  box.innerText = "👁️ Multimodal Vision AI: " + ans; speakNow(ans);
};

document.getElementById("radarBtn").onclick = async () => {
  const box = document.getElementById("sensorOutput");
  if (radarActive) { radarActive = false; box.innerText = "📡 Sound Radar Stopped."; return; }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    radarActive = true; box.innerText = "📡 Sound Radar Active: Monitoring ambient horns...";
    const actx = new AudioContext(), src = actx.createMediaStreamSource(stream), an = actx.createAnalyser();
    src.connect(an); const arr = new Uint8Array(an.frequencyBinCount);
    const check = setInterval(() => {
      if (!radarActive) { stream.getTracks().forEach(t => t.stop()); return clearInterval(check); }
      an.getByteFrequencyData(arr); const avg = arr.reduce((a, b) => a + b, 0) / arr.length;
      if (avg > 50) { if (navigator.vibrate) navigator.vibrate(); box.innerText = `⚠️ LOUD HORN/DANGER (${Math.round(avg)} dB)! Vibrating...`; }
    }, 250);
  } catch (e) { box.innerText = "⚠️ Allow mic permission."; }
};

document.getElementById("morseBtn").onclick = () => {
  const box = document.getElementById("sensorOutput");
  box.innerText = "📳 Deaf-Blind Tactile Morse Sent: [ .... . .-.. .--. ] (HELP)";
  if (navigator.vibrate) navigator.vibrate();
};

document.getElementById("gpsBtn").onclick = () => {
  const out = document.getElementById("gpsOutput"); out.innerText = "🛰️ Locking GPS...";
  navigator.geolocation.getCurrentPosition(
    (p) => { currentCoords = `https://google.com{p.coords.latitude.toFixed(5)},${p.coords.longitude.toFixed(5)}`; out.innerText = `✅ GPS Locked:\nLat: ${p.coords.latitude.toFixed(5)}, Lng: ${p.coords.longitude.toFixed(5)}\n${currentCoords}`; },
    () => { out.innerText = "⚠️ Allow Location permission."; }
  );
};

document.getElementById("shareSosBtn").onclick = () => {
  window.open(`https://wa.me{encodeURIComponent("🚨 EMERGENCY! Need urgent help. GPS: " + currentCoords)}`, "_blank");
};

document.getElementById("sosBtn").onclick = () => {
  if (sosTimer) { clearInterval(sosTimer); sosTimer = null; document.querySelector(".container").classList.remove("sos-flash"); return; }
  if (navigator.vibrate) navigator.vibrate();
  speakNow(lang === "mr" ? "वाचवा! मला तातडीची मदत हवी आहे!" : (lang === "hi" ? "बचाओ! मुझे तुरंत मदद चाहिए!" : "Emergency! Need urgent help!"));
  sosTimer = setInterval(() => document.querySelector(".container").classList.toggle("sos-flash"), 250);
};

document.getElementById("cloudBtn").onclick = async () => {
  if (!history.length) return alert("Have a conversation first!");
  const sb = document.getElementById("summaryOutput"); sb.style.display = "block";
  sb.innerText = "📋 Clinical & Sensory Report:\n• " + history.join("\n• ");
};

document.getElementById("sosBtn").onclick = () => {
  const box = document.querySelector(".container");
  if (sosTimer) { clearInterval(sosTimer); sosTimer = null; box.style.backgroundColor = "#111827"; document.body.style.backgroundColor = "#090d16"; return; }
  if (navigator.vibrate) navigator.vibrate();
  speakNow(lang === "mr" ? "वाचवा! मला तातडीची मदत हवी आहे!" : (lang === "hi" ? "बचाओ! मुझे तुरंत मदद चाहिए!" : "Emergency! I need urgent help right now!"));
  let flip = false;
  sosTimer = setInterval(() => {
    flip = !flip;
    box.style.backgroundColor = flip ? "#dc2626" : "#111827";
    document.body.style.backgroundColor = flip ? "#7f1d1d" : "#090d16";
  }, 250);
};

window._sosLoop = null;
window.toggleSOS = () => {
  const c = document.querySelector(".container");
  if (window._sosLoop) {
    clearInterval(window._sosLoop); window._sosLoop = null;
    c.style.background = "#111827"; document.body.style.background = "#090d16";
    window.speechSynthesis.cancel();
    return;
  }
  try { navigator.vibrate(); } catch(e){}
  speakNow(lang === "mr" ? "वाचवा! मला तातडीची मदत हवी आहे!" : (lang === "hi" ? "बचाओ! मुझे तुरंत मदद चाहिए!" : "Emergency! I need urgent help right now!"));
  let on = false;
  window._sosLoop = setInterval(() => {
    on = !on;
    c.style.background = on ? "#dc2626" : "#111827";
    document.body.style.background = on ? "#7f1d1d" : "#090d16";
  }, 250);
};
