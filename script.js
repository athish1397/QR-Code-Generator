// QR Studio - Interactive QR Code Generator
// QRCode.js is loaded from the CDN in index.html.

const contentInput = document.getElementById("contentInput");
const generateButton = document.getElementById("generateButton");
const downloadButton = document.getElementById("downloadButton");
const copyButton = document.getElementById("copyButton");
const qrOutput = document.getElementById("qrOutput");
const qrPlaceholder = document.getElementById("qrPlaceholder");
const qrCaption = document.getElementById("qrCaption");
const errorMessage = document.getElementById("errorMessage");
const qrSize = document.getElementById("qrSize");
const sizeValue = document.getElementById("sizeValue");
const foreground = document.getElementById("foreground");
const background = document.getElementById("background");
const charCount = document.getElementById("charCount");
const historyList = document.getElementById("historyList");

let selectedType = "text";
let currentContent = "";
let qrInstance = null;
let historyItems = [];

const typeSettings = {
  text: { label: "Your text", hint: "Add any message, note or information.", placeholder: "Type something you want to share..." },
  url: { label: "Website URL", hint: "Include a website address, e.g. https://example.com", placeholder: "https://example.com" },
  email: { label: "Email address", hint: "A mail app can open with this address.", placeholder: "hello@example.com" },
  phone: { label: "Phone number", hint: "Include country code when needed, e.g. +91 9876543210", placeholder: "+91 9876543210" }
};

function getPayload(value) {
  if (selectedType === "url") {
    let url = value;
    if (!/^https?:\/\//i.test(url)) url = "https://" + url;
    try {
      new URL(url);
      return url;
    } catch {
      throw new Error("Please enter a valid website address.");
    }
  }
  if (selectedType === "email") {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      throw new Error("Please enter a valid email address.");
    }
    return "mailto:" + value;
  }
  if (selectedType === "phone") {
    if (!/^\+?[0-9\s()-]{7,20}$/.test(value)) {
      throw new Error("Please enter a valid phone number.");
    }
    return "tel:" + value.replace(/[^\d+]/g, "");
  }
  return value;
}

function renderQRCode(payload, saveToHistory = true) {
  if (typeof QRCode === "undefined") {
    throw new Error("QR library could not load. Check your internet connection and refresh.");
  }

  const size = Number(qrSize.value);
  qrOutput.innerHTML = "";
  qrOutput.style.display = "block";
  qrPlaceholder.style.display = "none";

  qrInstance = new QRCode(qrOutput, {
    text: payload,
    width: size,
    height: size,
    colorDark: foreground.value,
    colorLight: background.value,
    correctLevel: QRCode.CorrectLevel.H
  });

  currentContent = payload;
  downloadButton.disabled = false;
  copyButton.disabled = false;
  qrCaption.textContent = "Your QR code is ready to scan";
  document.getElementById("downloadHint").textContent = "Looking good! Save your QR code as a PNG.";
  if (saveToHistory) addHistory(payload);
}

function showError(message) {
  errorMessage.textContent = message;
  errorMessage.style.color = "#ff8585";
}

function addHistory(payload) {
  historyItems.unshift({ payload, type: selectedType, time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) });
  historyItems = historyItems.slice(0, 5);
  renderHistory();
}

function renderHistory() {
  historyList.innerHTML = "";
  if (!historyItems.length) {
    historyList.innerHTML = '<div class="empty-history">Your recent QR codes will show up here.</div>';
    return;
  }
  historyItems.forEach((item, index) => {
    const row = document.createElement("div");
    row.className = "history-item";
    const thumb = document.createElement("div");
    thumb.className = "history-thumb";
    thumb.textContent = "▦";
    const info = document.createElement("div");
    info.className = "history-info";
    const title = document.createElement("strong");
    title.textContent = item.payload;
    const meta = document.createElement("span");
    meta.textContent = item.type.toUpperCase() + " · " + item.time;
    info.append(title, meta);
    const load = document.createElement("button");
    load.className = "history-load";
    load.textContent = "Load";
    load.addEventListener("click", () => {
      selectedType = item.type;
      updateTabs();
      contentInput.value = item.type === "url" ? item.payload.replace(/^https:\/\//, "") :
        item.type === "email" ? item.payload.replace(/^mailto:/, "") :
        item.type === "phone" ? item.payload.replace(/^tel:/, "") : item.payload;
      updateInputDetails();
      try { renderQRCode(item.payload, false); errorMessage.textContent = ""; }
      catch (error) { showError(error.message); }
    });
    row.append(thumb, info, load);
    historyList.appendChild(row);
  });
}

function updateTabs() {
  document.querySelectorAll(".type-tab").forEach(tab => {
    const active = tab.dataset.type === selectedType;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", String(active));
  });
}

function updateInputDetails() {
  const setting = typeSettings[selectedType];
  document.getElementById("inputLabel").textContent = setting.label;
  document.getElementById("inputHint").textContent = setting.hint;
  contentInput.placeholder = setting.placeholder;
  updateCount();
}

function updateCount() {
  charCount.textContent = `${contentInput.value.length} / 1500`;
}

document.querySelectorAll(".type-tab").forEach(tab => {
  tab.addEventListener("click", () => {
    selectedType = tab.dataset.type;
    updateTabs();
    updateInputDetails();
    errorMessage.textContent = "";
  });
});

contentInput.addEventListener("input", updateCount);

generateButton.addEventListener("click", () => {
  const value = contentInput.value.trim();
  errorMessage.textContent = "";
  if (!value) {
    showError("Please enter some content before generating a QR code.");
    contentInput.focus();
    return;
  }
  if (value.length > 1500) {
    showError("Please keep your content under 1500 characters.");
    return;
  }
  try {
    const payload = getPayload(value);
    renderQRCode(payload);
    errorMessage.textContent = "";
  } catch (error) {
    showError(error.message);
  }
});

function getQRCanvas() {
  return qrOutput.querySelector("canvas");
}

downloadButton.addEventListener("click", () => {
  const canvas = getQRCanvas();
  if (!canvas) return;
  const link = document.createElement("a");
  link.download = "qr-studio-code.png";
  link.href = canvas.toDataURL("image/png");
  link.click();
  document.getElementById("downloadHint").textContent = "Downloaded: qr-studio-code.png";
});

copyButton.addEventListener("click", async () => {
  if (!currentContent) return;
  try {
    await navigator.clipboard.writeText(currentContent);
    copyButton.textContent = "Copied ✓";
    setTimeout(() => copyButton.textContent = "Copy content", 1500);
  } catch {
    showError("Clipboard access is unavailable in this browser. You can copy the text manually.");
  }
});

function refreshCurrentQR() {
  if (!currentContent) return;
  try { renderQRCode(currentContent, false); }
  catch (error) { showError(error.message); }
}

[foreground, background].forEach(input => {
  input.addEventListener("input", () => {
    document.getElementById(input.id + "Value").textContent = input.value.toUpperCase();
    refreshCurrentQR();
  });
});

qrSize.addEventListener("input", () => {
  sizeValue.textContent = qrSize.value + " px";
  refreshCurrentQR();
});

document.getElementById("clearHistory").addEventListener("click", () => {
  historyItems = [];
  renderHistory();
});

document.getElementById("themeToggle").addEventListener("click", () => {
  document.body.classList.toggle("light");
  const isLight = document.body.classList.contains("light");
  document.getElementById("themeToggle").textContent = isLight ? "☾" : "☼";
  document.querySelector('meta[name="theme-color"]').content = isLight ? "#f1f4f8" : "#10172a";
});

// Initial setup
updateInputDetails();
renderHistory();
