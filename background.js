// Background service worker
// Manages communication between popup and sandbox

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'PING') {
        sendResponse({ status: 'ok' });
    }
    return true;
});
