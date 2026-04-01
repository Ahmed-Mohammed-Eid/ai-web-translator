/**
 * Service Worker - Refactored Version
 * Background service worker for AI Web Translator
 */

// Import storage service (will be loaded via manifest)
// Note: In Manifest V3, service workers can't use importScripts in the traditional way
// We'll inline the necessary functionality or use ES modules

const DEFAULT_SETTINGS = {
    targetLanguage: 'ar',
    promptTemplate: `
You are a professional translator. Your task is to translate the provided text into {language}.
- Preserve the original meaning, context, and tone (formal/informal, technical, etc.).
- Do not translate names, brands, or technical terms unless there is a widely accepted equivalent in {language}.
- If the text contains idioms, metaphors, or cultural references, adapt them appropriately for a native {language} speaker.
- Maintain formatting, punctuation, and line breaks as in the original.
- Do not add explanations or extra commentary—return only the translated text.
- Remember to keep all index tags like [0][/0], [1][/1] intact when translating multiple texts.
`.trim(),
    displayMode: 'replace',
    textDirection: 'auto',
};

/**
 * Initialize settings when extension is installed
 */
chrome.runtime.onInstalled.addListener(async () => {
    try {
        const data = await new Promise((resolve, reject) => {
            chrome.storage.sync.get(
                ['targetLanguage', 'promptTemplate', 'displayMode', 'textDirection', 'geminiApiKey'],
                (data) => {
                    if (chrome.runtime.lastError) {
                        reject(new Error(chrome.runtime.lastError.message));
                    } else {
                        resolve(data);
                    }
                }
            );
        });

        // Set any missing settings to defaults
        const settings = {
            targetLanguage: data.targetLanguage || DEFAULT_SETTINGS.targetLanguage,
            promptTemplate: data.promptTemplate || DEFAULT_SETTINGS.promptTemplate,
            displayMode: data.displayMode || DEFAULT_SETTINGS.displayMode,
            textDirection: data.textDirection || DEFAULT_SETTINGS.textDirection,
        };

        await new Promise((resolve, reject) => {
            chrome.storage.sync.set(settings, () => {
                if (chrome.runtime.lastError) {
                    reject(new Error(chrome.runtime.lastError.message));
                } else {
                    resolve();
                }
            });
        });

        console.log('AI Web Translator settings initialized');
    } catch (error) {
        console.error('Failed to initialize settings:', error);
    }
});

/**
 * Handle action click (fallback when popup doesn't work)
 */
chrome.action.onClicked.addListener(async (tab) => {
    // We're using a popup, so this listener is just a fallback
    if (
        !tab.url.startsWith('chrome://') &&
        !tab.url.startsWith('edge://') &&
        !tab.url.startsWith('about:')
    ) {
        try {
            await chrome.scripting.executeScript({
                target: { tabId: tab.id },
                files: ['content.js'],
            });

            const data = await new Promise((resolve, reject) => {
                chrome.storage.sync.get(
                    ['targetLanguage', 'promptTemplate', 'displayMode', 'textDirection'],
                    (data) => {
                        if (chrome.runtime.lastError) {
                            reject(new Error(chrome.runtime.lastError.message));
                        } else {
                            resolve(data);
                        }
                    }
                );
            });

            chrome.tabs.sendMessage(tab.id, {
                action: 'translate',
                targetLanguage: data.targetLanguage || DEFAULT_SETTINGS.targetLanguage,
                promptTemplate: data.promptTemplate || DEFAULT_SETTINGS.promptTemplate,
                displayMode: data.displayMode || DEFAULT_SETTINGS.displayMode,
                textDirection: data.textDirection || DEFAULT_SETTINGS.textDirection,
            });
        } catch (err) {
            console.error(`Failed to execute content script: ${err.message}`);
        }
    }
});

/**
 * Handle messages from content script and popup
 */
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'getApiKey') {
        // Retrieve API key from storage
        chrome.storage.sync.get(['geminiApiKey'], (data) => {
            if (data.geminiApiKey) {
                sendResponse({ success: true, apiKey: data.geminiApiKey });
            } else {
                // No API key found
                sendResponse({
                    success: false,
                    message: 'API key not found. Please add your Gemini API key in the extension options.',
                });
            }
        });
        return true; // Required for async sendResponse
    } else if (message.action === 'translatePage') {
        // Handle translation request from popup
        handleTranslatePage(message, sender, sendResponse);
        return true; // Required for async sendResponse
    } else if (
        message.action === 'translateComplete' ||
        message.action === 'translateError'
    ) {
        // Simply broadcast the message - the popup will listen for it if it's open
        try {
            chrome.runtime.sendMessage(message).catch(() => {
                // Suppress any errors if the popup is closed
                console.log('Message forwarding failed, popup may be closed');
            });
        } catch (e) {
            console.log('Cannot forward message, popup may be closed');
        }
    }
});

/**
 * Handle translate page request
 * @param {Object} message - Message from popup
 * @param {Object} sender - Message sender
 * @param {Function} sendResponse - Response callback
 */
async function handleTranslatePage(message, sender, sendResponse) {
    try {
        const { tabId, targetLanguage, promptTemplate, textDirection, displayMode } = message;
        
        // Get API key
        const apiKeyData = await new Promise((resolve) => {
            chrome.storage.sync.get(['geminiApiKey'], (data) => {
                resolve(data);
            });
        });
        
        if (!apiKeyData.geminiApiKey) {
            throw new Error('API key not found. Please add your Gemini API key in the extension options.');
        }
        
        // Validate API key format (basic check)
        if (typeof apiKeyData.geminiApiKey !== 'string' || apiKeyData.geminiApiKey.trim().length < 20) {
            throw new Error('Invalid API key format. Please check your API key.');
        }
        
        // Send message to content script with API key
        await chrome.tabs.sendMessage(tabId, {
            action: 'translate',
            targetLanguage,
            promptTemplate,
            textDirection,
            displayMode,
            apiKey: apiKeyData.geminiApiKey
        });
        
        sendResponse({ success: true });
    } catch (error) {
        console.error('Translation error:', error);
        sendResponse({ 
            success: false, 
            error: error.message 
        });
        
        // Also notify popup about the error
        try {
            chrome.runtime.sendMessage({
                action: 'translateError',
                error: error.message
            });
        } catch (e) {
            // Popup might be closed
        }
    }
}

console.log('AI Web Translator service worker loaded (refactored version)');
