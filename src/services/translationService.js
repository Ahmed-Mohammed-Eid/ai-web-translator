/**
 * Translation Service
 * Handles all translation-related API calls and text processing
 */

class TranslationService {
    constructor() {
        this.apiBaseUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-lite:generateContent';
        this.languageMap = {
            es: 'Spanish',
            fr: 'French',
            de: 'German',
            it: 'Italian',
            pt: 'Portuguese',
            ru: 'Russian',
            ja: 'Japanese',
            ko: 'Korean',
            zh: 'Chinese',
            ar: 'Arabic',
        };
        // Import services dynamically if available
        this.cacheService = null;
        this.dictionaryService = null;
        this.historyService = null;
    }

    /**
     * Initialize optional services
     */
    async initServices() {
        try {
            if (typeof cacheService !== 'undefined') {
                this.cacheService = cacheService;
                await this.cacheService.init();
            }
            if (typeof dictionaryService !== 'undefined') {
                this.dictionaryService = dictionaryService;
                await this.dictionaryService.init();
            }
            if (typeof historyService !== 'undefined') {
                this.historyService = historyService;
                await this.historyService.init();
            }
        } catch (error) {
            console.warn('TranslationService: Some optional services not available', error);
        }
    }

    /**
     * Get language name from code
     * @param {string} languageCode - Language code (e.g., 'es')
     * @returns {string} Language name
     */
    getLanguageName(languageCode) {
        return this.languageMap[languageCode] || languageCode;
    }

    /**
     * Get API key from service worker
     * @returns {Promise<{success: boolean, apiKey?: string, message?: string}>}
     */
    async getApiKey() {
        return new Promise((resolve) => {
            chrome.runtime.sendMessage({ action: 'getApiKey' }, (response) => {
                resolve(response);
            });
        });
    }

    /**
     * Translate multiple texts with caching, dictionary, and history support
     * @param {Array<{index: number, text: string}>} textsToTranslate - Array of texts with indices
     * @param {string} targetLanguage - Target language code
     * @param {string} promptTemplate - Custom prompt template
     * @param {string} apiKey - Gemini API key
     * @param {boolean} saveToHistory - Whether to save to history (default: true)
     * @returns {Promise<Map>} Map of index to translated text
     */
    async translateWithFeatures(textsToTranslate, targetLanguage, promptTemplate, apiKey, saveToHistory = true) {
        // Initialize services if not done
        if (!this.cacheService && !this.dictionaryService && !this.historyService) {
            await this.initServices();
        }

        const results = new Map();
        const textsToFetch = [];
        
        // Step 1: Apply dictionary replacements and check cache
        for (const item of textsToTranslate) {
            let processedText = item.text;
            let dictionaryUsed = false;
            
            // Apply dictionary if available
            if (this.dictionaryService) {
                const dictResult = await this.dictionaryService.applyToText(item.text, targetLanguage);
                processedText = dictResult.processedText;
                dictionaryUsed = dictResult.replacements.length > 0;
            }
            
            // Check cache if available and no dictionary was used (or cache key includes dict state)
            if (this.cacheService && !dictionaryUsed) {
                const cached = await this.cacheService.get(processedText, targetLanguage);
                if (cached) {
                    results.set(item.index, cached);
                    continue;
                }
            }
            
            textsToFetch.push({
                index: item.index,
                originalText: item.text,
                processedText: processedText
            });
        }
        
        // Step 2: Translate remaining texts via API
        if (textsToFetch.length > 0) {
            const batchResponse = await this.translateBatch(
                textsToFetch.map(t => ({ index: t.index, text: t.processedText })),
                targetLanguage,
                promptTemplate,
                apiKey
            );
            
            const parsedTranslations = this.parseTranslations(batchResponse, textsToFetch.length);
            
            // Step 3: Cache results and build final map
            for (const item of textsToFetch) {
                const translation = parsedTranslations.get(String(item.index)) || item.processedText;
                results.set(item.index, translation);
                
                // Cache the result
                if (this.cacheService) {
                    await this.cacheService.set(item.processedText, targetLanguage, translation);
                }
            }
        }
        
        // Step 4: Save to history if enabled
        if (saveToHistory && this.historyService && textsToTranslate.length > 0) {
            const combinedSource = textsToTranslate.map(t => t.text).join(' ');
            const combinedTranslation = Array.from(results.entries())
                .sort((a, b) => a[0] - b[0])
                .map(([_, text]) => text)
                .join(' ');
            
            await this.historyService.add({
                sourceText: combinedSource,
                translatedText: combinedTranslation,
                sourceLang: 'auto',
                targetLang: targetLanguage
            });
        }
        
        return results;
    }

    /**
     * Translate multiple texts in a single batch request
     * @param {Array<{index: number, text: string}>} textsToTranslate - Array of texts with indices
     * @param {string} targetLanguage - Target language code
     * @param {string} promptTemplate - Custom prompt template
     * @param {string} apiKey - Gemini API key
     * @returns {Promise<string>} Translated text with preserved indices
     */
    async translateBatch(textsToTranslate, targetLanguage, promptTemplate, apiKey) {
        const languageName = this.getLanguageName(targetLanguage);
        
        // Combine all texts with clear separators
        const combinedText = textsToTranslate
            .map((item) => `[${item.index}]${item.text}[/${item.index}]`)
            .join('\n\n');

        // Create specialized prompt for batch translation
        const batchPrompt = `
You are a professional translator. Your task is to translate multiple texts from various webpage elements into ${languageName}.

IMPORTANT INSTRUCTIONS:
1. Each text to translate is enclosed in tags like [0]text[/0], [1]text[/1], etc.
2. Preserve these index tags exactly in your response: [0][/0], [1][/1], etc.
3. Only translate the content between the tags, keeping the tags intact.
4. Maintain the original formatting as much as possible.
5. Do not translate proper names, brands, or technical terms unless there's a widely accepted equivalent.
6. Keep your translations concise and accurate.
7. Translate all text segments in the same order they appear.
8. In your response, separate each translated segment with a blank line.

Here are the texts to translate:

${combinedText}
`.trim();

        try {
            const response = await fetch(`${this.apiBaseUrl}?key=${apiKey}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    contents: [
                        {
                            parts: [{ text: batchPrompt }],
                        },
                    ],
                    generationConfig: {
                        temperature: 0.2,
                        topK: 40,
                        topP: 0.95,
                        maxOutputTokens: 128000,
                    },
                }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(
                    `Gemini API error: ${errorData.error?.message || response.statusText}`
                );
            }

            const data = await response.json();

            if (!data.candidates || data.candidates.length === 0) {
                throw new Error('No translation generated');
            }

            const translatedText =
                data.candidates[0].content?.parts?.[0]?.text ||
                data.candidates[0]?.parts?.[0]?.text ||
                '';

            if (!translatedText) {
                throw new Error('Translation response was empty');
            }

            return translatedText;
        } catch (error) {
            console.error('Translation API error:', error);
            throw error;
        }
    }

    /**
     * Parse batch translation response into individual translations
     * @param {string} batchResponse - Response from API
     * @param {number} expectedCount - Expected number of translations
     * @returns {Map<string, string>} Map of index to translated text
     */
    parseTranslations(batchResponse, expectedCount) {
        const translationMap = new Map();
        const regex = /\[(\d+)\]([\s\S]*?)\[\/\1\]/g;
        let match;

        while ((match = regex.exec(batchResponse)) !== null) {
            translationMap.set(match[1], match[2].trim());
        }

        // Fallback for single translation without tags
        if (translationMap.size === 0 && expectedCount === 1) {
            translationMap.set('0', batchResponse.trim());
        }

        return translationMap;
    }

    /**
     * Check if a language is RTL
     * @param {string} languageCode - Language code
     * @returns {boolean} True if RTL
     */
    isRtlLanguage(languageCode) {
        const rtlLanguages = ['ar', 'he', 'fa', 'ur', 'yi', 'dv', 'ha', 'ks'];
        return rtlLanguages.includes(languageCode);
    }
}

// Export singleton instance
const translationService = new TranslationService();
