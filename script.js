// DOM Elements
const startBtn = document.getElementById("startBtn");
const resetBtn = document.getElementById("resetBtn");
const startBtnText = document.getElementById("startBtnText");
const startBtnIcon = startBtn.querySelector("svg");

const inputArea = document.getElementById("input-area");
const countdownText = document.getElementById("countdown-text");

const hoursInput = document.getElementById("hours");
const minutesInput = document.getElementById("minutes");
const secondsInput = document.getElementById("seconds");

const progressRing = document.getElementById("progress-ring");
const radius = progressRing.r.baseVal.value;
const circumference = 2 * Math.PI * radius;

// New Elements for Presets
const presetsGrid = document.getElementById("presets-grid");
const toggleEditBtn = document.getElementById("toggleEditBtn");

let uiUpdateInterval = null;
let isEditingPresets = false;

// Default Presets Data (Fallback)
const defaultPresets = [
  { label: "Japanese", minutes: 60 },
  { label: "Coding", minutes: 45 },
  { label: "Reading", minutes: 30 },
  { label: "Break", minutes: 10 },
];

// --- SVG Icons ---
const playIcon = `<polygon points="5 3 19 12 5 21 5 3"></polygon>`;
const pauseIcon = `<rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect>`;
const editIcon = `<path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>`;
// TICK ICON (For Save button)
const saveButtonIcon = `<polyline points="20 6 9 17 4 12"></polyline>`;

// Initialize progress ring
progressRing.style.strokeDasharray = `${circumference} ${circumference}`;
progressRing.style.strokeDashoffset = circumference;

// --- PRESET FUNCTIONS ---

function loadPresets() {
  chrome.storage.local.get(["userPresets"], (result) => {
    const presets = result.userPresets || defaultPresets;
    renderPresets(presets);
  });
}

function savePresetsFromDOM() {
  const newPresets = [];

  // Select all container blocks we created
  const editContainers = document.querySelectorAll(".preset-edit-container");

  editContainers.forEach((container) => {
    const nameInput = container.querySelector(".name-input");
    const timeInput = container.querySelector(".time-input");

    if (nameInput && timeInput) {
      // Get current typed values
      let labelVal = nameInput.value.trim();
      let minsVal = parseInt(timeInput.value);

      // Fallback defaults if user leaves empty
      if (!labelVal) labelVal = "Task";
      if (isNaN(minsVal) || minsVal < 1) minsVal = 1;

      newPresets.push({
        label: labelVal,
        minutes: minsVal,
      });
    }
  });

  // Save to storage
  chrome.storage.local.set({ userPresets: newPresets }, () => {
    // Render the new values immediately
    renderPresets(newPresets);
  });
}

function renderPresets(presets) {
  presetsGrid.innerHTML = "";

  presets.forEach((preset) => {
    const div = document.createElement("div");
    div.className = "preset-card";

    if (isEditingPresets) {
      // --- EDIT MODE ---
      div.innerHTML = `
                <div class="preset-edit-container">
                    <input type="text" class="preset-input name-input" placeholder="Name">
                    <input type="number" class="preset-input time-input" min="1" placeholder="Min">
                </div>
            `;
      // Set values manually to ensure they appear correctly
      const nameIn = div.querySelector(".name-input");
      const timeIn = div.querySelector(".time-input");
      nameIn.value = preset.label;
      timeIn.value = preset.minutes;

      // Save on Enter key
      const handleEnter = (e) => {
        if (e.key === "Enter") toggleEditBtn.click();
      };
      nameIn.addEventListener("keypress", handleEnter);
      timeIn.addEventListener("keypress", handleEnter);

      div.style.cursor = "default";
    } else {
      // --- VIEW MODE ---
      div.innerHTML = `
                <div class="preset-name">${preset.label}</div>
                <div class="preset-time">${preset.minutes} min</div>
            `;
      // Click to start timer
      div.addEventListener("click", () => {
        if (!isEditingPresets) {
          startPresetTimer(preset.minutes);
        }
      });
    }
    presetsGrid.appendChild(div);
  });
}

function startPresetTimer(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;

  hoursInput.value = h;
  minutesInput.value = m;
  secondsInput.value = 0;

  handleTimerAction();
}

// --- Toggle Edit/Save Button Logic ---
toggleEditBtn.addEventListener("click", () => {
  // 1. Toggle State
  isEditingPresets = !isEditingPresets;

  // Clear previous icon
  toggleEditBtn.innerHTML = "";

  if (isEditingPresets) {
    // === Switching TO Edit Mode ===

    // Show Tick Icon
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("width", "24");
    svg.setAttribute("height", "24");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "#22c55e"); // Green color
    svg.setAttribute("stroke-width", "3");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.innerHTML = saveButtonIcon;
    toggleEditBtn.appendChild(svg);

    // Load inputs
    loadPresets();
  } else {
    // === Switching TO Save Mode (Saving) ===

    // Show Pencil Icon
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("width", "20");
    svg.setAttribute("height", "20");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.innerHTML = editIcon;
    toggleEditBtn.appendChild(svg);

    // Perform Save
    savePresetsFromDOM();
  }
});

// --- UI Rendering Functions ---

function setProgress(percent) {
  const offset = circumference - (percent / 100) * circumference;
  progressRing.style.strokeDashoffset = offset;
}

function updateTimerDisplay(ms, totalDuration) {
  if (ms < 0) ms = 0;
  const hours = Math.floor(ms / 3600000);
  const minutes = Math.floor((ms % 3600000) / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);

  countdownText.textContent = `${String(hours).padStart(2, "0")}:${String(
    minutes
  ).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  if (totalDuration > 0) {
    const remainingPercent = (ms / totalDuration) * 100;
    setProgress(remainingPercent);
  } else {
    setProgress(100);
  }
}

function renderUI(data) {
  const {
    timerState = "stopped",
    endTime,
    totalDuration,
    remainingOnPause,
  } = data;

  if (uiUpdateInterval) clearInterval(uiUpdateInterval);

  if (timerState === "running") {
    inputArea.classList.add("hidden");
    countdownText.classList.remove("hidden");
    startBtnText.textContent = "Pause";
    startBtnIcon.innerHTML = pauseIcon;

    // Disable edit/presets while running
    toggleEditBtn.disabled = true;
    toggleEditBtn.style.opacity = "0.3";
    presetsGrid.style.pointerEvents = "none";
    presetsGrid.style.opacity = "0.5";

    uiUpdateInterval = setInterval(() => {
      const remaining = endTime - Date.now();
      if (remaining <= 0) {
        updateTimerDisplay(0, totalDuration);
        clearInterval(uiUpdateInterval);
      } else {
        updateTimerDisplay(remaining, totalDuration);
      }
    }, 100);
  } else if (timerState === "paused") {
    inputArea.classList.add("hidden");
    countdownText.classList.remove("hidden");
    startBtnText.textContent = "Resume";
    startBtnIcon.innerHTML = playIcon;

    toggleEditBtn.disabled = true;
    toggleEditBtn.style.opacity = "0.3";
    presetsGrid.style.pointerEvents = "none";
    presetsGrid.style.opacity = "0.5";

    updateTimerDisplay(remainingOnPause, totalDuration);
  } else {
    // 'stopped' state
    inputArea.classList.remove("hidden");
    countdownText.classList.add("hidden");
    startBtnText.textContent = "Start";
    startBtnIcon.innerHTML = playIcon;

    // Enable edit/presets
    toggleEditBtn.disabled = false;
    toggleEditBtn.style.opacity = "1";
    presetsGrid.style.pointerEvents = "auto";
    presetsGrid.style.opacity = "1";

    updateTimerDisplay(0, 0);
    setProgress(100);
  }
}

// --- Event Handlers ---

async function handleTimerAction() {
  const data = await chrome.storage.local.get([
    "timerState",
    "remainingOnPause",
    "totalDuration",
  ]);
  const currentState = data.timerState || "stopped";

  if (currentState === "running") {
    // --- PAUSE ---
    const { endTime } = await chrome.storage.local.get("endTime");
    const remaining = endTime - Date.now();
    await chrome.storage.local.set({
      timerState: "paused",
      remainingOnPause: remaining,
    });
    chrome.runtime.sendMessage({ command: "pause" });
  } else if (currentState === "paused") {
    // --- RESUME ---
    const newEndTime = Date.now() + data.remainingOnPause;
    await chrome.storage.local.set({
      timerState: "running",
      endTime: newEndTime,
    });
    chrome.runtime.sendMessage({ command: "start" });
  } else {
    // --- START ---
    const hours = parseInt(hoursInput.value) || 0;
    const minutes = parseInt(minutesInput.value) || 0;
    const seconds = parseInt(secondsInput.value) || 0;
    const totalMs = hours * 3600000 + minutes * 60000 + seconds * 1000;

    if (totalMs <= 0) return;

    const endTime = Date.now() + totalMs;
    await chrome.storage.local.set({
      timerState: "running",
      endTime: endTime,
      totalDuration: totalMs,
    });
    chrome.runtime.sendMessage({ command: "start" });
  }
}

function resetTimer() {
  chrome.runtime.sendMessage({ command: "reset" });
}

// --- Initialization and Listeners ---

document.addEventListener("DOMContentLoaded", () => {
  loadPresets();
  chrome.storage.local.get(null, (data) => {
    renderUI(data);
  });
});

// Update UI if background changes something (like timer finishes)
chrome.storage.onChanged.addListener((changes, namespace) => {
  if (namespace === "local") {
    chrome.storage.local.get(null, (data) => {
      renderUI(data);
    });
  }
});

startBtn.addEventListener("click", handleTimerAction);
resetBtn.addEventListener("click", resetTimer);
