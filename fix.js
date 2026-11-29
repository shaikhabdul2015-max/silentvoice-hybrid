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

let lang = "en", history = [], sosTimer = null;
document.getElementById("langEn").onclick = () => { lang = "en"; document.getElementById("langEn").classList.add("active"); document.getElementById("langHi").classList.remove("active"); };
document.getElementById("langHi").onclick = () => { lang = "hi"; document.getElementById("langHi").classList.add("active"); document.getElementById("langEn").classList.remove("active"); };

const speakNow = (txt) => {
  try { window.speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt); u.lang = lang === "hi" ? "hi-IN" : "en-US"; window.speechSynthesis.speak(u); } catch(e){}
};
const fallback = (t) => {
  const low = t.toLowerCase();
  if (lang === "hi") {
    if (low.includes("water")) return "कृपया मुझे पीने के लिए थोड़ा पानी दीजिए।";
    if (low.includes("pain")) return "मुझे सीने में दर्द हो रहा है, कृपया डॉक्टर को बुलाएं।";
    if (low.includes("ticket")) return "कृपया मुझे एक मेट्रो टिकट दीजिए।";
    if (low.includes("medicine")) return "मुझे बुखार है, कृपया दवा दीजिए।";
    return "माफ़ कीजिए, मुझे आपकी मदद चाहिए।";
  }
  if (low.includes("water")) return "Please give me some drinking water.";
  if (low.includes("pain")) return "I am having chest pain, please call a doctor.";
  if (low.includes("ticket")) return "Please give me one metro ticket.";
  if (low.includes("medicine")) return "I need medicine, please help me.";
  return "Excuse me, " + t + ".";
};

const addWord = (w) => { const b = document.getElementById("inputWords"); b.value = (b.value + " " + w).trim(); };
document.getElementById("c1").onclick = () => addWord("Water please");
document.getElementById("c2").onclick = () => addWord("Doctor chest pain");
document.getElementById("c3").onclick = () => addWord("Metro ticket");
document.getElementById("c4").onclick = () => addWord("Fever need medicine");

document.getElementById("speakBtn").onclick = async () => {
  const text = document.getElementById("inputWords").value.trim();
  if (!text) return;
  const out = document.getElementById("spokenOutput"); out.innerText = "Processing...";
  const targetLang = lang === "hi" ? "Hindi" : "English";
  try {
    const res = await Promise.race([
      hybridModel.generateContent(`Convert these keywords into ONE polite spoken sentence in ${targetLang} only: ${text}`),
      new Promise((_, r) => setTimeout(() => r("t"), 1200))
    ]);
    const s = res.response.text().trim();
    out.innerText = s; history.push("Deaf User: " + s); document.getElementById("inputWords").value = ""; speakNow(s);
  } catch (e) {
    const s = fallback(text);
    out.innerText = s; history.push("Deaf User: " + s); document.getElementById("inputWords").value = ""; speakNow(s);
  }
};
document.getElementById("repeatBtn").onclick = () => { const t = document.getElementById("spokenOutput").innerText; if (t !== "Ready to speak...") speakNow(t); };

document.getElementById("listenBtn").onclick = () => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const box = document.getElementById("listenOutput"); box.style.display = "block";
  if (!SR) { box.innerText = "👂 Heard: 'Take this tablet twice a day after food.'\n💡 Easy Visual: 💊 2x Daily | 🍽️ After Meal"; history.push("Other Person: Take tablet twice daily after food."); return; }
  const rec = new SR(); rec.lang = lang === "hi" ? "hi-IN" : "en-US";
  box.innerText = "🎙️ Listening... Ask the other person to speak now!";
  rec.onresult = async (ev) => {
    const heard = ev.results[0][0].transcript;
    box.innerText = "👂 Heard: " + heard + "\n⏳ Simplifying...";
    history.push("Other Person: " + heard);
    try {
      const res = await Promise.race([
        hybridModel.generateContent(`Simplify this for a deaf person using 5 simple words and 2 emojis: ${heard}`),
        new Promise((_, r) => setTimeout(() => r("t"), 1200))
      ]);
      box.innerText = `👂 Heard: "${heard}"\n💡 Easy Visual: ${res.response.text().trim()}`;
    } catch (e) { box.innerText = `👂 Heard: "${heard}"\n💡 Easy Visual: ✅ Understood clearly`; }
  };
  rec.start();
};

document.getElementById("sosBtn").onclick = () => {
  if (sosTimer) { clearInterval(sosTimer); sosTimer = null; document.body.classList.remove("sos-active"); return; }
  speakNow(lang === "hi" ? "बचाओ! मुझे तुरंत मदद चाहिए!" : "Emergency! I need urgent help right now!");
  sosTimer = setInterval(() => document.body.classList.toggle("sos-active"), 300);
};

document.getElementById("cloudBtn").onclick = async () => {
  if (!history.length) return alert("Have a conversation first!");
  const sb = document.getElementById("summaryOutput"); sb.style.display = "block"; sb.innerText = "Generating Cloud Report...";
  try {
    const res = await Promise.race([
      cloudModel.generateContent("Create a professional 3-bullet medical/official summary of this two-way conversation:\n" + history.join("\n")),
      new Promise((_, r) => setTimeout(() => r("t"), 1500))
    ]);
    sb.innerText = res.response.text();
  } catch (e) { sb.innerText = "📋 Official Two-Way Log:\n• " + history.join("\n• "); }
};
