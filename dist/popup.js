// src/popup.js
var originalBlob = null;
var resultBlob = null;
var originalObjectUrl = null;
var resultObjectUrl = null;
var API_KEY_STORAGE_KEY = "clipdrop_api_key";
var ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
var MAX_FILE_SIZE = 30 * 1024 * 1024;
var dropZone = document.getElementById("dropZone");
var fileInput = document.getElementById("fileInput");
var processingView = document.getElementById("processingView");
var processingSubtext = document.getElementById("processingSubtext");
var resultView = document.getElementById("resultView");
var originalImage = document.getElementById("originalImage");
var resultImage = document.getElementById("resultImage");
var downloadBtn = document.getElementById("downloadBtn");
var newImageBtn = document.getElementById("newImageBtn");
var apiKeySection = document.getElementById("apiKeySection");
var apiKeyInput = document.getElementById("apiKeyInput");
var saveApiKeyBtn = document.getElementById("saveApiKeyBtn");
var changeApiKeyBtn = document.getElementById("changeApiKeyBtn");
var errorBanner = document.getElementById("errorBanner");
async function getApiKey() {
  const result = await chrome.storage.local.get(API_KEY_STORAGE_KEY);
  return result[API_KEY_STORAGE_KEY];
}
async function setApiKey(key) {
  await chrome.storage.local.set({ [API_KEY_STORAGE_KEY]: key });
}
async function clearApiKey() {
  await chrome.storage.local.remove(API_KEY_STORAGE_KEY);
}
function showApiKeySection() {
  apiKeySection.classList.remove("hidden");
  dropZone.classList.add("hidden");
  processingView.classList.add("hidden");
  resultView.classList.add("hidden");
  apiKeyInput.focus();
}
function hideApiKeySection() {
  apiKeySection.classList.add("hidden");
  dropZone.classList.remove("hidden");
}
async function saveApiKeyFromInput() {
  const key = apiKeyInput.value.trim();
  if (!key) {
    showError("\u05D0\u05E0\u05D0 \u05D4\u05D3\u05D1\u05E7 \u05DE\u05E4\u05EA\u05D7 API \u05EA\u05E7\u05D9\u05DF");
    return;
  }
  await setApiKey(key);
  apiKeyInput.value = "";
  clearError();
  hideApiKeySection();
}
function showError(message) {
  errorBanner.textContent = message;
  errorBanner.classList.remove("hidden");
}
function clearError() {
  errorBanner.textContent = "";
  errorBanner.classList.add("hidden");
}
function setOriginalPreview(blob) {
  if (originalObjectUrl) URL.revokeObjectURL(originalObjectUrl);
  originalObjectUrl = URL.createObjectURL(blob);
  originalImage.src = originalObjectUrl;
}
function setResultPreview(blob) {
  if (resultObjectUrl) URL.revokeObjectURL(resultObjectUrl);
  resultObjectUrl = URL.createObjectURL(blob);
  resultImage.src = resultObjectUrl;
}
function revokePreviews() {
  if (originalObjectUrl) {
    URL.revokeObjectURL(originalObjectUrl);
    originalObjectUrl = null;
  }
  if (resultObjectUrl) {
    URL.revokeObjectURL(resultObjectUrl);
    resultObjectUrl = null;
  }
}
dropZone.addEventListener("click", () => fileInput.click());
dropZone.addEventListener("dragover", (e) => {
  e.preventDefault();
  e.stopPropagation();
  dropZone.classList.add("drag-over");
});
dropZone.addEventListener("dragleave", (e) => {
  e.preventDefault();
  e.stopPropagation();
  dropZone.classList.remove("drag-over");
});
dropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  e.stopPropagation();
  dropZone.classList.remove("drag-over");
  const files = e.dataTransfer.files;
  if (files.length > 0) {
    handleFile(files[0]);
  }
});
fileInput.addEventListener("change", (e) => {
  if (e.target.files.length > 0) {
    handleFile(e.target.files[0]);
  }
});
downloadBtn.addEventListener("click", downloadResult);
newImageBtn.addEventListener("click", resetToInitial);
saveApiKeyBtn.addEventListener("click", saveApiKeyFromInput);
apiKeyInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") saveApiKeyFromInput();
});
changeApiKeyBtn.addEventListener("click", () => {
  clearError();
  showApiKeySection();
});
async function init() {
  const apiKey = await getApiKey();
  if (!apiKey) {
    showApiKeySection();
  }
}
init();
async function handleFile(file) {
  clearError();
  if (!ACCEPTED_TYPES.includes(file.type)) {
    showError("\u05E4\u05D5\u05E8\u05DE\u05D8 \u05DC\u05D0 \u05E0\u05EA\u05DE\u05DA. \u05D0\u05E0\u05D0 \u05D4\u05E2\u05DC\u05D4 \u05EA\u05DE\u05D5\u05E0\u05EA JPG, PNG \u05D0\u05D5 WebP");
    fileInput.value = "";
    return;
  }
  if (file.size > MAX_FILE_SIZE) {
    showError("\u05D4\u05E7\u05D5\u05D1\u05E5 \u05D2\u05D3\u05D5\u05DC \u05DE\u05D3\u05D9 (\u05DE\u05E7\u05E1\u05D9\u05DE\u05D5\u05DD 30MB)");
    fileInput.value = "";
    return;
  }
  const apiKey = await getApiKey();
  if (!apiKey) {
    showError("\u05E0\u05D3\u05E8\u05E9 \u05DE\u05E4\u05EA\u05D7 ClipDrop API \u05DB\u05D3\u05D9 \u05DC\u05D4\u05E9\u05EA\u05DE\u05E9 \u05D1\u05E9\u05D9\u05E8\u05D5\u05EA");
    showApiKeySection();
    return;
  }
  originalBlob = file;
  setOriginalPreview(file);
  showProcessing();
  updateProcessingText("\u05DE\u05E2\u05D1\u05D3 \u05D0\u05EA \u05D4\u05EA\u05DE\u05D5\u05E0\u05D4...");
  try {
    await processImage(file, apiKey);
  } catch (error) {
    console.error("Error processing image:", error);
    if (error.status === 401 || error.status === 403) {
      await clearApiKey();
      showError("\u05DE\u05E4\u05EA\u05D7 \u05D4-API \u05DC\u05D0 \u05EA\u05E7\u05E3. \u05D0\u05E0\u05D0 \u05D4\u05D6\u05DF \u05DE\u05E4\u05EA\u05D7 \u05D7\u05D3\u05E9.");
      showApiKeySection();
      fileInput.value = "";
      return;
    } else if (error.status === 402) {
      showError("\u05E0\u05D2\u05DE\u05E8\u05D5 \u05D4\u05E7\u05E8\u05D3\u05D9\u05D8\u05D9\u05DD \u05D1\u05DE\u05E4\u05EA\u05D7 \u05E9\u05DC\u05DA. \u05D1\u05E7\u05E8 \u05D1-clipdrop.co \u05DC\u05E8\u05DB\u05D9\u05E9\u05EA \u05E7\u05E8\u05D3\u05D9\u05D8\u05D9\u05DD \u05E0\u05D5\u05E1\u05E4\u05D9\u05DD.");
    } else if (error.status === 429) {
      showError("\u05D9\u05D5\u05EA\u05E8 \u05DE\u05D3\u05D9 \u05D1\u05E7\u05E9\u05D5\u05EA. \u05D0\u05E0\u05D0 \u05D4\u05DE\u05EA\u05DF \u05E8\u05D2\u05E2 \u05D5\u05E0\u05E1\u05D4 \u05E9\u05D5\u05D1.");
    } else if (error instanceof TypeError) {
      showError("\u05E9\u05D2\u05D9\u05D0\u05EA \u05E8\u05E9\u05EA. \u05D1\u05D3\u05D5\u05E7 \u05D0\u05EA \u05D7\u05D9\u05D1\u05D5\u05E8 \u05D4\u05D0\u05D9\u05E0\u05D8\u05E8\u05E0\u05D8 \u05D5\u05E0\u05E1\u05D4 \u05E9\u05D5\u05D1.");
    } else {
      showError("\u05E9\u05D2\u05D9\u05D0\u05D4 \u05D1\u05E2\u05D9\u05D1\u05D5\u05D3 \u05D4\u05EA\u05DE\u05D5\u05E0\u05D4: " + error.message);
    }
    resetToInitial(false);
  }
}
async function processImage(imageBlob, apiKey) {
  updateProcessingText("\u05DE\u05E1\u05D9\u05E8 \u05E8\u05E7\u05E2...");
  const formData = new FormData();
  formData.append("image_file", imageBlob);
  const response = await fetch("https://clipdrop-api.co/remove-background/v1", {
    method: "POST",
    headers: {
      "x-api-key": apiKey
    },
    body: formData
  });
  if (!response.ok) {
    let detail = "";
    try {
      const data = await response.json();
      if (data && data.error) detail = data.error;
    } catch (_) {
    }
    const error = new Error(detail || `API error (HTTP ${response.status})`);
    error.status = response.status;
    throw error;
  }
  resultBlob = await response.blob();
  setResultPreview(resultBlob);
  showResult();
}
function downloadResult() {
  if (!resultBlob) return;
  const url = URL.createObjectURL(resultBlob);
  const link = document.createElement("a");
  link.href = url;
  const timestamp = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  link.download = `background-removed-${timestamp}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1e3);
}
function showProcessing() {
  dropZone.classList.add("hidden");
  processingView.classList.remove("hidden");
  resultView.classList.add("hidden");
  apiKeySection.classList.add("hidden");
}
function showResult() {
  dropZone.classList.add("hidden");
  processingView.classList.add("hidden");
  resultView.classList.remove("hidden");
}
function resetToInitial(clearErrorBanner = true) {
  dropZone.classList.remove("hidden");
  processingView.classList.add("hidden");
  resultView.classList.add("hidden");
  apiKeySection.classList.add("hidden");
  if (clearErrorBanner) clearError();
  revokePreviews();
  originalBlob = null;
  resultBlob = null;
  originalImage.src = "";
  resultImage.src = "";
  fileInput.value = "";
}
function updateProcessingText(text) {
  processingSubtext.textContent = text;
}
