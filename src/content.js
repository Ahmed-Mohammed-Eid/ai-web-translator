/**
 * Content Script - Refactored Version
 * Main entry point for content script functionality
 */

// Import services and utilities (will be loaded via manifest)
// Note: In Manifest V3, we use the "js" array in content_scripts to load dependencies first

// Store original text for each element
const originalTextMap = new Map();
let isTranslating = false;

/**
 * Main translation function
 */
async function translatePage(targetLanguage, promptTemplate, displayMode, textDirection = 'auto', apiKey = null) {
    if (isTranslating) {
        return {
            success: false,
            message: 'Translation is already in progress',
        };
    }

    try {
        isTranslating = true;

        // Use provided API key or fetch from service worker
        let apiKeyToUse = apiKey;
        
        if (!apiKeyToUse) {
            // Get API key from background service worker
            const apiKeyResponse = await new Promise((resolve) => {
                chrome.runtime.sendMessage({ action: 'getApiKey' }, (response) => {
                    resolve(response);
                });
            });

            if (!apiKeyResponse.success) {
                DomUtils.showApiKeyDialog();
                throw new Error(apiKeyResponse.message || 'Failed to get API key');
            }

            apiKeyToUse = apiKeyResponse.apiKey;
        }

        // If display mode is original-only, restore original text and exit
        if (displayMode === 'original-only') {
            restoreOriginalText();
            return { success: true, message: 'Restored original text' };
        }

        // Get all text elements
        const textElements = DomUtils.getTextElements();

        // Prepare content for batch translation
        const textsToTranslate = [];
        const elementMap = new Map(); // Map to store index -> element mapping

        // Collect all texts that need translation
        let validElementCount = 0;
        textElements.forEach((element) => {
            const text = element.textContent.trim();
            if (text && text.length >= 5) {
                // Store original text if not already stored
                if (!originalTextMap.has(element)) {
                    originalTextMap.set(element, element.innerHTML);
                }

                // Add text to the batch with its index
                textsToTranslate.push({
                    index: validElementCount,
                    text: text,
                });

                // Map the index to the element
                elementMap.set(validElementCount, element);
                validElementCount++;
            }
        });

        // If there are no texts to translate, return early
        if (textsToTranslate.length === 0) {
            return {
                success: true,
                message: 'No content to translate',
            };
        }

        // Perform batch translation
        const translationsResult = await translationService.translateBatch(
            textsToTranslate,
            targetLanguage,
            promptTemplate,
            apiKeyToUse
        );

        // Process the translation result and apply to elements
        let processed = 0;

        // Parse the returned text to get individual translations
        const translationMap = translationService.parseTranslations(
            translationsResult,
            textsToTranslate.length
        );

        // Apply translations to the corresponding elements
        translationMap.forEach((translatedText, index) => {
            const element = elementMap.get(Number(index));
            if (element && translatedText) {
                const originalText = originalTextMap.get(element);
                DomUtils.applyTranslation(
                    element,
                    translatedText,
                    originalText,
                    displayMode,
                    textDirection,
                    targetLanguage
                );
                processed++;
            }
        });

        return {
            success: true,
            message: `Successfully translated ${processed} elements`,
        };
    } catch (err) {
        console.error('Error in translatePage:', err);
        return { success: false, message: err.message };
    } finally {
        isTranslating = false;
    }
}

/**
 * Restore all original text
 */
function restoreOriginalText() {
    originalTextMap.forEach((originalHtml, element) => {
        DomUtils.restoreOriginalText(element, originalHtml);
    });
}

// Listen for messages from popup or service worker
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'translate') {
        // Show progress indicator
        DomUtils.showProgressIndicator();

        // Prevent popup closing immediately by sending an acknowledgement
        sendResponse({ received: true });

        translatePage(
            message.targetLanguage,
            message.promptTemplate,
            message.displayMode,
            message.textDirection,
            message.apiKey  // Pass API key directly from service worker
        )
            .then((result) => {
                // Remove progress indicator
                DomUtils.removeProgressIndicator();
                // Send the result to popup if it's still open
                try {
                    chrome.runtime.sendMessage({
                        action: 'translateComplete',
                        result,
                    });
                } catch (e) {
                    console.log('Popup may be closed, but translation completed successfully');
                }
            })
            .catch((err) => {
                // Remove progress indicator on error
                DomUtils.removeProgressIndicator();
                console.error('Translation error:', err);
                try {
                    chrome.runtime.sendMessage({
                        action: 'translateError',
                        error: err.message,
                    });
                } catch (e) {
                    console.log('Popup may be closed, but there was a translation error');
                }
            });

        return true; // Required for async sendResponse
    }
});

console.log('AI Web Translator content script loaded (refactored version)');
