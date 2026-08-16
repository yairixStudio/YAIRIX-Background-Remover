// Background Remover - Popup Script
// Uses ClipDrop API for background removal

let originalBlob = null;
let resultBlob = null;
let originalObjectUrl = null;
let resultObjectUrl = null;

// ClipDrop API - Get your API key at https://clipdrop.co/apis
const API_KEY_STORAGE_KEY = 'clipdrop_api_key';
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE = 30 * 1024 * 1024; // 30MB (ClipDrop limit)

// DOM Elements
const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');
const processingView = document.getElementById('processingView');
const processingSubtext = document.getElementById('processingSubtext');
const resultView = document.getElementById('resultView');
const originalImage = document.getElementById('originalImage');
const resultImage = document.getElementById('resultImage');
const downloadBtn = document.getElementById('downloadBtn');
const newImageBtn = document.getElementById('newImageBtn');
const apiKeySection = document.getElementById('apiKeySection');
const apiKeyInput = document.getElementById('apiKeyInput');
const saveApiKeyBtn = document.getElementById('saveApiKeyBtn');
const changeApiKeyBtn = document.getElementById('changeApiKeyBtn');
const errorBanner = document.getElementById('errorBanner');

// API key storage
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

// window.prompt() does not work in MV3 extension popups,
// so the API key is collected via an inline input field instead.
function showApiKeySection() {
    apiKeySection.classList.remove('hidden');
    dropZone.classList.add('hidden');
    processingView.classList.add('hidden');
    resultView.classList.add('hidden');
    apiKeyInput.focus();
}

function hideApiKeySection() {
    apiKeySection.classList.add('hidden');
    dropZone.classList.remove('hidden');
}

async function saveApiKeyFromInput() {
    const key = apiKeyInput.value.trim();
    if (!key) {
        showError('אנא הדבק מפתח API תקין');
        return;
    }
    await setApiKey(key);
    apiKeyInput.value = '';
    clearError();
    hideApiKeySection();
}

// Inline error banner (alert() does not work in MV3 extension popups)
function showError(message) {
    errorBanner.textContent = message;
    errorBanner.classList.remove('hidden');
}

function clearError() {
    errorBanner.textContent = '';
    errorBanner.classList.add('hidden');
}

// Object URL helpers (avoid leaking blob: URLs)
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

// Event Listeners
dropZone.addEventListener('click', () => fileInput.click());

dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    e.stopPropagation();
    dropZone.classList.add('drag-over');
});

dropZone.addEventListener('dragleave', (e) => {
    e.preventDefault();
    e.stopPropagation();
    dropZone.classList.remove('drag-over');
});

dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    e.stopPropagation();
    dropZone.classList.remove('drag-over');

    const files = e.dataTransfer.files;
    if (files.length > 0) {
        handleFile(files[0]);
    }
});

fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
        handleFile(e.target.files[0]);
    }
});

downloadBtn.addEventListener('click', downloadResult);
newImageBtn.addEventListener('click', resetToInitial);
saveApiKeyBtn.addEventListener('click', saveApiKeyFromInput);
apiKeyInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') saveApiKeyFromInput();
});
changeApiKeyBtn.addEventListener('click', () => {
    clearError();
    showApiKeySection();
});

// Show the API key form on first run
async function init() {
    const apiKey = await getApiKey();
    if (!apiKey) {
        showApiKeySection();
    }
}
init();

// Handle uploaded file
async function handleFile(file) {
    clearError();

    if (!ACCEPTED_TYPES.includes(file.type)) {
        showError('פורמט לא נתמך. אנא העלה תמונת JPG, PNG או WebP');
        fileInput.value = '';
        return;
    }

    if (file.size > MAX_FILE_SIZE) {
        showError('הקובץ גדול מדי (מקסימום 30MB)');
        fileInput.value = '';
        return;
    }

    // Check for API key
    const apiKey = await getApiKey();
    if (!apiKey) {
        showError('נדרש מפתח ClipDrop API כדי להשתמש בשירות');
        showApiKeySection();
        return;
    }

    originalBlob = file;
    setOriginalPreview(file);

    // Switch to processing view
    showProcessing();
    updateProcessingText('מעבד את התמונה...');

    try {
        // Process with ClipDrop API
        await processImage(file, apiKey);
    } catch (error) {
        console.error('Error processing image:', error);

        if (error.status === 401 || error.status === 403) {
            // Invalid API key, ask for a new one
            await clearApiKey();
            showError('מפתח ה-API לא תקף. אנא הזן מפתח חדש.');
            showApiKeySection();
            fileInput.value = '';
            return;
        } else if (error.status === 402) {
            showError('נגמרו הקרדיטים במפתח שלך. בקר ב-clipdrop.co לרכישת קרדיטים נוספים.');
        } else if (error.status === 429) {
            showError('יותר מדי בקשות. אנא המתן רגע ונסה שוב.');
        } else if (error instanceof TypeError) {
            showError('שגיאת רשת. בדוק את חיבור האינטרנט ונסה שוב.');
        } else {
            showError('שגיאה בעיבוד התמונה: ' + error.message);
        }

        resetToInitial(false);
    }
}

// Process image with ClipDrop API
async function processImage(imageBlob, apiKey) {
    updateProcessingText('מסיר רקע...');

    const formData = new FormData();
    formData.append('image_file', imageBlob);

    const response = await fetch('https://clipdrop-api.co/remove-background/v1', {
        method: 'POST',
        headers: {
            'x-api-key': apiKey
        },
        body: formData
    });

    if (!response.ok) {
        // ClipDrop returns a JSON body with an "error" field on failure
        let detail = '';
        try {
            const data = await response.json();
            if (data && data.error) detail = data.error;
        } catch (_) {
            // Non-JSON error body, fall through to status code
        }
        const error = new Error(detail || `API error (HTTP ${response.status})`);
        error.status = response.status;
        throw error;
    }

    resultBlob = await response.blob();
    setResultPreview(resultBlob);
    showResult();
}

// Download the result
function downloadResult() {
    if (!resultBlob) return;

    const url = URL.createObjectURL(resultBlob);
    const link = document.createElement('a');
    link.href = url;

    // Generate filename based on timestamp
    const timestamp = new Date().toISOString().slice(0, 10);
    link.download = `background-removed-${timestamp}.png`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Revoke after the download has been handed off to the browser
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// View switching functions
function showProcessing() {
    dropZone.classList.add('hidden');
    processingView.classList.remove('hidden');
    resultView.classList.add('hidden');
    apiKeySection.classList.add('hidden');
}

function showResult() {
    dropZone.classList.add('hidden');
    processingView.classList.add('hidden');
    resultView.classList.remove('hidden');
}

function resetToInitial(clearErrorBanner = true) {
    dropZone.classList.remove('hidden');
    processingView.classList.add('hidden');
    resultView.classList.add('hidden');
    apiKeySection.classList.add('hidden');

    if (clearErrorBanner) clearError();

    // Clean up
    revokePreviews();
    originalBlob = null;
    resultBlob = null;
    originalImage.src = '';
    resultImage.src = '';
    fileInput.value = '';
}

function updateProcessingText(text) {
    processingSubtext.textContent = text;
}
