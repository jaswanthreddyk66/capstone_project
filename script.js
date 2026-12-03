
const scriptText = document.getElementById("scriptText");
const charCount = document.getElementById("charCount");
const clearBtn = document.getElementById("clearBtn");
const generateBtn = document.getElementById("generateBtn");

const speed = document.getElementById("speed");
const pitch = document.getElementById("pitch");

scriptText.addEventListener("input", () => {
    charCount.textContent = scriptText.value.length + " characters";
});

clearBtn.addEventListener("click", () => {
    scriptText.value = "";
    charCount.textContent = "0 characters";
});

speed.addEventListener("input", () => {
    document.getElementById("speedValue").textContent =
        Number(speed.value).toFixed(1) + "x";
});

pitch.addEventListener("input", () => {
    document.getElementById("pitchValue").textContent =
        Number(pitch.value).toFixed(1) + "x";
});

// SAMPLE SCRIPTS

const samples = {
    welcome: "Welcome to VoiceOver AI. Transform your written words into natural and professional AI voiceovers using the power of artificial intelligence.",

    story: "Once upon a time, in a beautiful village, there lived a young person who dreamed of building something extraordinary. With determination and technology, that dream became reality.",

    education: "Artificial intelligence is transforming the world. It helps people learn, communicate and create new opportunities through innovative technologies."
};

document.querySelectorAll(".sample-btn").forEach(button => {
    button.addEventListener("click", () => {
        scriptText.value = samples[button.dataset.sample];
        charCount.textContent = scriptText.value.length + " characters";
    });
});

// NAVIGATION

const pages = {
    studio: document.getElementById("studioPage"),
    history: document.getElementById("historyPage"),
    voices: document.getElementById("voicesPage")
};

document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", event => {
        event.preventDefault();

        const selectedPage = link.dataset.page;

        Object.values(pages).forEach(page => {
            page.classList.add("hidden");
        });

        pages[selectedPage].classList.remove("hidden");

        document.querySelectorAll(".nav-link").forEach(item => {
            item.classList.remove("active");
        });

        link.classList.add("active");

        const titles = {
            studio: "Voice Studio",
            history: "Generation History",
            voices: "AI Voice Library"
        };

        document.getElementById("pageTitle").textContent =
            titles[selectedPage];
    });
});

// BACKEND CONNECTION

// Works when opened through Flask (port 5000) and also through Live Server (port 5500)
const API_BASE = location.port === "5000" ? "" : "http://127.0.0.1:5000";

const voiceSelect = document.getElementById("voice");
const voiceGrid = document.getElementById("voiceGrid");
const audioEmpty = document.getElementById("audioEmpty");
const audioResult = document.getElementById("audioResult");
const audioPlayer = document.getElementById("audioPlayer");
const downloadBtn = document.getElementById("downloadBtn");
const historyList = document.getElementById("historyList");

let currentFilename = null;

function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
}

// Built-in ElevenLabs voices (always available, even before the server responds)
const DEFAULT_VOICES = [
    { voice_id: "21m00Tcm4TlvDq8ikWAM", name: "Rachel - Female", category: "Female · English" },
    { voice_id: "pNInz6obpgDQGcFmaJgB", name: "Adam - Male", category: "Male · English" },
    { voice_id: "EXAVITQu4vr4xnSytoL", name: "Bella - Female", category: "Female · English" },
    { voice_id: "ErXwobaYiN019PkySvjV", name: "Antoni - Male", category: "Male · English" },
    { voice_id: "TxGEqnHWrfWFTfGW9XjX", name: "Josh - Male", category: "Male · English" },
    { voice_id: "MF3mGyEYCl7XYWbV9V6O", name: "Elli - Female", category: "Female · English" },
    { voice_id: "AZnzlk1XvdvUeBnXmlld", name: "Domi - Female", category: "Female · English" },
    { voice_id: "VR6AewLTigWG4xSOukaG", name: "Arnold - Male", category: "Male · English" },
    { voice_id: "yoZ06aMxZJJ28mfd3POQ", name: "Sam - Male", category: "Male · English" }
];

function renderVoices(voices) {
    const previous = voiceSelect.value;
    voiceSelect.innerHTML = "";
    voiceGrid.innerHTML = "";
    voices.forEach(v => {
        const opt = document.createElement("option");
        opt.value = v.voice_id;
        opt.textContent = v.name;
        voiceSelect.appendChild(opt);

        const card = document.createElement("div");
        card.className = "voice-card";
        card.innerHTML = "🎙️ <b>" + escapeHtml(v.name) + "</b><span>" + escapeHtml(v.category) + "</span>";
        voiceGrid.appendChild(card);
    });
    if (previous && voices.some(v => v.voice_id === previous)) voiceSelect.value = previous;
}

async function loadVoices() {
    renderVoices(DEFAULT_VOICES);
    // Try to replace with the full list from your ElevenLabs account (silent if server is off)
    try {
        const res = await fetch(API_BASE + "/api/voices");
        const data = await res.json();
        if (data.success && data.voices.length) renderVoices(data.voices);
    } catch (err) {
        console.warn("Using built-in voices:", err.message);
    }
}

// HISTORY (saved in browser localStorage)

function getHistory() {
    try { return JSON.parse(localStorage.getItem("voiceHistory") || "[]"); }
    catch { return []; }
}

function saveHistory(item) {
    const list = [item, ...getHistory()].slice(0, 20);
    localStorage.setItem("voiceHistory", JSON.stringify(list));
    renderHistory();
}

function showAudio(filename) {
    currentFilename = filename;
    audioPlayer.src = API_BASE + "/api/audio/" + filename;
    audioPlayer.defaultPlaybackRate = Number(speed.value);
    audioPlayer.playbackRate = Number(speed.value);
    audioEmpty.classList.add("hidden");
    audioResult.classList.remove("hidden");
}

function renderHistory() {
    const list = getHistory();
    if (!list.length) {
        historyList.className = "empty-message";
        historyList.textContent = "No saved generations yet.";
        return;
    }
    historyList.className = "";
    historyList.innerHTML = "";
    list.forEach(item => {
        const row = document.createElement("div");
        row.className = "voice-card";
        row.style.marginBottom = "12px";
        row.innerHTML = "🎧 <b>" + escapeHtml(item.voiceName) + "</b><span>" +
            escapeHtml(item.text.slice(0, 90)) + (item.text.length > 90 ? "..." : "") +
            " · " + new Date(item.time).toLocaleString() + "</span>";
        const btn = document.createElement("button");
        btn.className = "text-btn";
        btn.textContent = "▶ Play";
        btn.addEventListener("click", () => {
            document.querySelector('.nav-link[data-page="studio"]').click();
            showAudio(item.filename);
            audioPlayer.play().catch(() => {});
        });
        row.appendChild(btn);
        historyList.appendChild(row);
    });
}

// GENERATE

// Browser voice fallback: works with no server and no API key
const LANG_CODES = { en: "en-US", te: "te-IN", hi: "hi-IN", ta: "ta-IN", kn: "kn-IN", ml: "ml-IN" };
const FEMALE_HINTS = ["female", "zira", "samantha", "hazel", "susan", "heera", "swara", "shruti", "neerja", "priya", "veena", "lekha", "google"];
const MALE_HINTS = ["male", "david", "mark", "george", "ravi", "prabhat", "madhur", "valluvar", "hemant"];

function pickBrowserVoice(langCode, wantFemale) {
    const all = window.speechSynthesis.getVoices();
    const base = langCode.split("-")[0];
    const inLang = all.filter(v => v.lang.toLowerCase().startsWith(base));
    const pool = inLang;
    const hints = wantFemale ? FEMALE_HINTS : MALE_HINTS;
    const other = wantFemale ? MALE_HINTS : FEMALE_HINTS;
    return pool.find(v => hints.some(h => v.name.toLowerCase().includes(h)) &&
                          !other.some(h => v.name.toLowerCase().includes(h))) || pool[0] || null;
}

function speakInBrowser(text) {
    if (!("speechSynthesis" in window)) {
        alert("Your browser does not support speech. Please use Chrome or Edge.");
        return;
    }
    window.speechSynthesis.cancel();
    const langCode = LANG_CODES[document.getElementById("language").value] || "en-US";
    const label = voiceSelect.options[voiceSelect.selectedIndex].text.toLowerCase();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = langCode;
    utter.rate = Number(speed.value);
    utter.pitch = Number(pitch.value);
    const voice = pickBrowserVoice(langCode, !/- male/.test(label));
    if (!voice && langCode !== "en-US") {
        alert("Your browser has no " + document.getElementById("language").selectedOptions[0].text +
              " voice, and the AI server is not running.\n\nStart the server (python backend/app.py) and open http://127.0.0.1:5000 to get " +
              document.getElementById("language").selectedOptions[0].text + " speech.");
        return;
    }
    if (voice) utter.voice = voice;
    window.speechSynthesis.speak(utter);

    audioEmpty.querySelector("h3").textContent = "Playing voiceover...";
    audioEmpty.querySelector("p").textContent = "Speaking with a built-in voice (" + (voice ? voice.name : "default") + ").";
    audioEmpty.classList.remove("hidden");
    audioResult.classList.add("hidden");
    utter.onend = () => {
        audioEmpty.querySelector("h3").textContent = "Finished playing";
        audioEmpty.querySelector("p").textContent = "Click Generate AI Voice to play it again.";
    };
}

if ("speechSynthesis" in window) {
    window.speechSynthesis.getVoices();
    window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
}

generateBtn.addEventListener("click", async () => {
    const text = scriptText.value.trim();

    if (!text) {
        alert("Please enter your script first!");
        return;
    }

    const originalLabel = generateBtn.textContent;
    generateBtn.disabled = true;
    generateBtn.textContent = "Generating...";

    try {
        const res = await fetch(API_BASE + "/api/generate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                text: text,
                voice_id: voiceSelect.value,
                language: document.getElementById("language").value,
                speed: Math.min(Number(speed.value), 1.2)
            })
        });
        const data = await res.json();
        if (!res.ok || !data.success) throw new Error(data.error || "Generation failed");

        showAudio(data.filename);
        audioPlayer.play().catch(() => {});
        saveHistory({
            filename: data.filename,
            text: text,
            voiceName: voiceSelect.options[voiceSelect.selectedIndex].text,
            time: Date.now()
        });
    } catch (err) {
        // Server off / no API key / quota problem: use the browser voice instead
        console.warn("AI server problem:", err.message);
        const isNetworkError = err instanceof TypeError; // server not running
        if (!isNetworkError && languageSelect.value !== "en") {
            alert("Error: " + err.message);   // real server error (e.g. gTTS missing, no internet)
        } else {
            speakInBrowser(text);
        }
    } finally {
        generateBtn.disabled = false;
        generateBtn.textContent = originalLabel;
    }
});

downloadBtn.addEventListener("click", () => {
    if (!currentFilename) return;
    window.location.href = API_BASE + "/api/download/" + currentFilename;
});

loadVoices();
renderHistory();

// Telugu, Hindi, etc. use one native voice per language
const languageSelect = document.getElementById("language");
const settingsNote = document.querySelector(".settings-note");

function onLanguageChange() {
    const isEnglish = languageSelect.value === "en";
    voiceSelect.disabled = !isEnglish;
    settingsNote.textContent = isEnglish
        ? "Uses ElevenLabs when the server is running, otherwise your browser's built-in voice."
        : "Speaks in " + languageSelect.selectedOptions[0].text + " using a native voice. Keep the server running.";
}
languageSelect.addEventListener("change", onLanguageChange);
onLanguageChange();
