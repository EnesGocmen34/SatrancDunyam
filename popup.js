const DEFAULT_SETTINGS = {
  enabled: true,
  volume: 0.9,
  ttsFallback: false,
  showToast: true,
  onlyMyMoves: false,
  disabledEvents: {},
};

const enabledEl = document.getElementById("enabled");
const showToastEl = document.getElementById("showToast");
const onlyMyMovesEl = document.getElementById("onlyMyMoves");
const volumeEl = document.getElementById("volume");
const volLabelEl = document.getElementById("vol-label");
const boardStatusEl = document.getElementById("board-status");
const toggleAllBtn = document.getElementById("toggle-all-btn");
const listEl = document.getElementById("soundboard-list");

let customSounds = {};
let disabledEvents = {};
let previewAudio = null;
const previewIdx = {};

function updateVolLabel() {
  if (volLabelEl) {
    volLabelEl.textContent = `${Math.round(parseFloat(volumeEl.value) * 100)}%`;
  }
}

function saveSettings() {
  updateVolLabel();
  chrome.storage.sync.set({
    enabled: enabledEl.checked,
    showToast: showToastEl.checked,
    ttsFallback: false,
    onlyMyMoves: onlyMyMovesEl.checked,
    volume: parseFloat(volumeEl.value),
    disabledEvents,
  });
}

function updateToggleAllLabel() {
  if (!toggleAllBtn) return;
  const events = window.YE_EVENTS || [];
  const allOff = events.length > 0 && events.every((e) => Boolean(disabledEvents[e.id]));
  toggleAllBtn.textContent = allOff ? "Tümünü Aç" : "Tümünü Kapat";
}

function playPopupPreview(ev) {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs && tabs[0];
    if (tab && tab.id && tab.url && (tab.url.includes("chess.com") || tab.url.includes("lichess.org"))) {
      chrome.tabs.sendMessage(tab.id, { type: "PLAY_TEST_EVENT", eventId: ev.id }, () => {
        if (chrome.runtime.lastError) {
          playLocalPreview(ev);
        }
      });
    } else {
      playLocalPreview(ev);
    }
  });
}

function playLocalPreview(ev) {
  const vol = parseFloat(volumeEl.value) || 0.9;
  if (previewAudio) {
    previewAudio.pause();
    previewAudio = null;
  }
  const filesList = Array.isArray(ev.files) && ev.files.length ? ev.files : ev.file ? [ev.file] : [];
  const idx = (previewIdx[ev.id] || 0) % Math.max(1, filesList.length);
  previewIdx[ev.id] = idx + 1;
  const src = customSounds[ev.id] || chrome.runtime.getURL(`sounds/${filesList[idx]}`);
  previewAudio = new Audio(src);
  previewAudio.volume = vol;
  previewAudio.play().catch(() => {});
}

function renderSoundboard() {
  listEl.innerHTML = "";
  updateToggleAllLabel();
  for (const ev of window.YE_EVENTS || []) {
    const hasCustom = Boolean(customSounds[ev.id]);
    const isOff = Boolean(disabledEvents[ev.id]);
    const count = Array.isArray(ev.files) ? ev.files.length : 1;
    const tagText = hasCustom ? "ÖZEL MP3" : count > 1 ? `${count} MP3` : "MP3";
    const row = document.createElement("div");
    row.className = `sb-item ${isOff ? "sb-item-off" : ""}`;
    row.innerHTML = `
      <input type="checkbox" class="sb-toggle" ${isOff ? "" : "checked"} title="Bu sesi aç / kapat" />
      <div class="sb-info">
        <div class="sb-title">${ev.emoji} ${ev.title} <span class="sb-mp3-tag">${tagText}</span></div>
        <div class="sb-sub" title="${ev.lines[0]}">"${ev.lines[0]}"</div>
      </div>
      <div class="sb-actions">
        <button class="sb-btn" data-action="play" title="Dinle / Test Et">▶</button>
        <button class="sb-btn" data-action="upload" title="Kendi MP3 klibinle değiştir">📁</button>
        ${hasCustom ? '<button class="sb-btn sb-btn-del" data-action="delete" title="Varsayılan MP3\'e dön">🗑</button>' : ""}
      </div>
    `;

    row.querySelector(".sb-toggle").addEventListener("change", (e) => {
      if (e.target.checked) {
        delete disabledEvents[ev.id];
      } else {
        disabledEvents[ev.id] = true;
      }
      saveSettings();
      row.classList.toggle("sb-item-off", !e.target.checked);
      updateToggleAllLabel();
    });

    row.querySelector('[data-action="play"]').addEventListener("click", () => playPopupPreview(ev));

    row.querySelector('[data-action="upload"]').addEventListener("click", () => {
      const inp = document.createElement("input");
      inp.type = "file";
      inp.accept = "audio/*";
      inp.onchange = () => {
        const file = inp.files && inp.files[0];
        if (!file) return;
        if (file.size > 2 * 1024 * 1024) {
          alert("Lütfen 2 MB altında bir ses klibi (.mp3/.wav) seçin.");
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          customSounds[ev.id] = reader.result;
          chrome.storage.local.set({ customSounds }, renderSoundboard);
        };
        reader.readAsDataURL(file);
      };
      inp.click();
    });

    const delBtn = row.querySelector('[data-action="delete"]');
    if (delBtn) {
      delBtn.addEventListener("click", () => {
        delete customSounds[ev.id];
        chrome.storage.local.set({ customSounds }, renderSoundboard);
      });
    }

    listEl.appendChild(row);
  }
}

chrome.storage.sync.get(DEFAULT_SETTINGS, (stored) => {
  enabledEl.checked = Boolean(stored.enabled);
  showToastEl.checked = Boolean(stored.showToast);
  onlyMyMovesEl.checked = Boolean(stored.onlyMyMoves);
  volumeEl.value = String(stored.volume ?? 0.9);
  disabledEvents = stored.disabledEvents && typeof stored.disabledEvents === "object"
    ? { ...stored.disabledEvents }
    : {};
  updateVolLabel();
  renderSoundboard();
});

if (toggleAllBtn) {
  toggleAllBtn.addEventListener("click", () => {
    const events = window.YE_EVENTS || [];
    const allOff = events.every((e) => Boolean(disabledEvents[e.id]));
    disabledEvents = {};
    if (!allOff) {
      for (const e of events) disabledEvents[e.id] = true;
    }
    saveSettings();
    renderSoundboard();
  });
}

chrome.storage.local.get({ customSounds: {} }, (stored) => {
  customSounds = stored.customSounds || {};
  renderSoundboard();
});

// Check live board connection on active tab
chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  const tab = tabs && tabs[0];
  if (!tab || !tab.id || !boardStatusEl) return;
  if (tab.url && (tab.url.includes("chess.com") || tab.url.includes("lichess.org"))) {
    chrome.tabs.sendMessage(tab.id, { type: "GET_BOARD_STATUS" }, (res) => {
      if (chrome.runtime.lastError || !res) {
        boardStatusEl.textContent = "⚠️ Sekmeyi F5 ile yenileyin";
        return;
      }
      boardStatusEl.textContent = res.detected
        ? `🟢 ${res.site} Tahtası Bağlı!`
        : `⚪ ${res.site} — Oyun tahtası bekleniyor`;
    });
  }
});

enabledEl.addEventListener("change", saveSettings);
showToastEl.addEventListener("change", saveSettings);
onlyMyMovesEl.addEventListener("change", saveSettings);
volumeEl.addEventListener("input", saveSettings);
