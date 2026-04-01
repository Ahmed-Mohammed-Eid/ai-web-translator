/**
 * Storage Service
 * Handles all Chrome storage operations with error handling
 */

class StorageService {
    constructor() {
        this.defaultSettings = {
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
    }

    /**
     * Get settings from storage
     * @param {Array<string>} keys - Keys to retrieve
     * @returns {Promise<Object>} Settings object
     */
    async get(keys) {
        return new Promise((resolve, reject) => {
            chrome.storage.sync.get(keys, (data) => {
                if (chrome.runtime.lastError) {
                    reject(new Error(chrome.runtime.lastError.message));
                } else {
                    resolve(data);
                }
            });
        });
    }

    /**
     * Save settings to storage
     * @param {Object} data - Data to save
     * @returns {Promise<void>}
     */
    async set(data) {
        return new Promise((resolve, reject) => {
            chrome.storage.sync.set(data, () => {
                if (chrome.runtime.lastError) {
                    reject(new Error(chrome.runtime.lastError.message));
                } else {
                    resolve();
                }
            });
        });
    }

    /**
     * Get all settings with defaults applied
     * @returns {Promise<Object>} Complete settings object
     */
    async getAllSettings() {
        const data = await this.get([
            'targetLanguage',
            'promptTemplate',
            'displayMode',
            'textDirection',
        ]);

        return {
            targetLanguage: data.targetLanguage || this.defaultSettings.targetLanguage,
            promptTemplate: data.promptTemplate || this.defaultSettings.promptTemplate,
            displayMode: data.displayMode || this.defaultSettings.displayMode,
            textDirection: data.textDirection || this.defaultSettings.textDirection,
        };
    }

    /**
     * Initialize default settings if missing
     * @returns {Promise<void>}
     */
    async initializeDefaults() {
        const data = await this.get([
            'targetLanguage',
            'promptTemplate',
            'displayMode',
            'textDirection',
        ]);

        const settings = {
            targetLanguage: data.targetLanguage || this.defaultSettings.targetLanguage,
            promptTemplate: data.promptTemplate || this.defaultSettings.promptTemplate,
            displayMode: data.displayMode || this.defaultSettings.displayMode,
            textDirection: data.textDirection || this.defaultSettings.textDirection,
        };

        await this.set(settings);
    }

    /**
     * Get API key from storage
     * @returns {Promise<{success: boolean, apiKey?: string, message?: string}>}
     */
    async getApiKey() {
        const data = await this.get(['geminiApiKey']);
        
        if (data.geminiApiKey) {
            return { success: true, apiKey: data.geminiApiKey };
        } else {
            return {
                success: false,
                message: 'API key not found. Please add your Gemini API key in the extension options.',
            };
        }
    }

    /**
     * Save API key
     * @param {string} apiKey - API key to save
     * @returns {Promise<void>}
     */
    async setApiKey(apiKey) {
        return this.set({ geminiApiKey: apiKey });
    }

    /**
     * Clear API key
     * @returns {Promise<void>}
     */
    async clearApiKey() {
        return new Promise((resolve, reject) => {
            chrome.storage.sync.remove('geminiApiKey', () => {
                if (chrome.runtime.lastError) {
                    reject(new Error(chrome.runtime.lastError.message));
                } else {
                    resolve();
                }
            });
        });
    }
}

// Export singleton instance
const storageService = new StorageService();
