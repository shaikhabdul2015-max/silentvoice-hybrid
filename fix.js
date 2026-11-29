import { initializeApp } from "firebase/app";
import { initializeAppCheck, CustomProvider } from "firebase/app-check";
import { getAI, getGenerativeModel, GoogleAIBackend, InferenceMode } from "firebase/ai";
const app = initializeApp({
  apiKey: "AIzaSyBnqDfXh-pAYITpvrZ6RxzbsVplmKbyXEg",
  authDomain: "://firebaseapp.com",
  projectId: "silentvoice-hybrid",
  appId: "1:492474893192:web:c46ca244ee58c2402cf03d"
});
initializeAppCheck(app, {
  provider: new CustomProvider({ getToken: () => Promise.resolve({ token: "404594D3-C8E5-4FA2-B699-6480E6275868", expireTimeMillis: Date.now() + 3600000 }) })
});
const ai = getAI(app, { backend: new GoogleAIBackend() });
const hybridModel = getGenerativeModel(ai, { mode: InferenceMode.PREFER_ON_DEVICE, inCloudParams: { model: "gemini-3.8-flash" } });
const cloudModel = getGenerativeModel(ai, { mode: InferenceMode.PREFER_IN_CLOUD, inCloudParams: { model: "gemini-3.8-flash" } });
let history = [];
const localFallback = (t) => {
  const m = { "water": "Please give me some drinking water.", "pain": "I am having chest pain, please call a doctor.", "ticket": "Please give me one metro ticket.", "help": "Excuse me, I need urgent help." };
  for (let k in m) if (t.toLowerCase().includes(k)) return m[k];
  return "Excuse me, " + t + ".";
};
const speakNow = (txt) => {
  try { window.speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt); u.lang = "en-US"; window.speechSynthesis.speak(u); } catch(e){}
};
const addWord = (w) => { const b = document.getElementById("inputWords"); b.value = (b.value + " " + w).trim(); };
document.getElementById("c1").onclick = () => addWord("Water please");
document.getElementById("c2").onclick = () => addWord("Doctor chest pain");
document.getElementById("c3").onclick = () => addWord("Metro ticket");
document.getElementById("c4").onclick = () => addWord("Need help");
document.getElementById("speakBtn").onclick = async () => {
  const text = document.getElementById("inputWords").value.trim();
  if (!text) return;
  const out = document.getElementById("spokenOutput");
  out.innerText = "Processing...";
  speakNow(" "); // मोबाइल स्पीकर अनलॉक करने के लिए
  try {
    const aiPromise = hybridModel.generateContent("Convert into ONE polite spoken sentence only: " + text);
    const timeout = new Promise((_, rej) => setTimeout(() => rej("timeout"), 800));
    const res = await Promise.race([aiPromise, timeout]);
    const s = res.response.text().trim();
    out.innerText = s; history.push("User: " + s); document.getElementById("inputWords").value = ""; speakNow(s);
  } catch (e) {
    const s = localFallback(text);
    out.innerText = s; history.push("User: " + s); document.getElementById("inputWords").value = ""; speakNow(s);
  }
};
document.getElementById("cloudBtn").onclick = async () => {
  if (!history.length) return alert("Speak a sentence first!");
  const sb = document.getElementById("summaryOutput"); sb.style.display = "block"; sb.innerText = "Generating Cloud Summary...";
  try {
    const res = await Promise.race([cloudModel.generateContent("Create a 3-bullet medical/official summary:\n" + history.join("\n")), new Promise((_, r) => setTimeout(() => r("t"), 1200))]);
    sb.innerText = res.response.text();
  } catch (e) { sb.innerText = "• Patient/User Communication Log:\n" + history.join("\n• "); }
};
document.getElementById("repeatBtn").onclick = () => { const t = document.getElementById("spokenOutput").innerText; if(t && t !== "Ready to speak...") speakNow(t); };
