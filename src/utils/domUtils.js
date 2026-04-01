/**
 * DOM Utilities
 * Helper functions for DOM manipulation and element selection
 */

class DomUtils {
    /**
     * Get all text elements that should be translated
     * @returns {Array<HTMLElement>} Array of elements
     */
    static getTextElements() {
        const elementsToTranslate = [];

        // Define elements that commonly contain translatable text
        const selectors = [
            'p',
            'h1',
            'h2',
            'h3',
            'h4',
            'h5',
            'h6',
            'li',
            'td',
            'th',
            'div:not(:has(*))',
            'span:not(:has(*))',
            'a:not(:has(img))',
        ];

        // Query for elements and filter out those with no meaningful text
        document.querySelectorAll(selectors.join(',')).forEach((element) => {
            // Skip hidden elements and those with no text
            if (this.isElementVisible(element) && element.textContent.trim().length > 0) {
                elementsToTranslate.push(element);
            }
        });

        return elementsToTranslate;
    }

    /**
     * Check if an element is visible
     * @param {HTMLElement} element - Element to check
     * @returns {boolean} True if visible
     */
    static isElementVisible(element) {
        const style = window.getComputedStyle(element);
        return (
            style.display !== 'none' &&
            style.visibility !== 'hidden' &&
            element.offsetWidth > 0 &&
            element.offsetHeight > 0
        );
    }

    /**
     * Get direction class based on text direction setting and language
     * @param {string} textDirection - Direction setting ('ltr', 'rtl', 'auto')
     * @param {string} targetLanguage - Target language code
     * @returns {string} CSS class name
     */
    static getDirectionClass(textDirection, targetLanguage) {
        if (
            textDirection === 'rtl' ||
            (textDirection === 'auto' && this.isRtlLanguage(targetLanguage))
        ) {
            return 'ai-translator-text-rtl';
        } else if (
            textDirection === 'ltr' ||
            (textDirection === 'auto' && !this.isRtlLanguage(targetLanguage))
        ) {
            return 'ai-translator-text-ltr';
        }
        return '';
    }

    /**
     * Check if a language is RTL
     * @param {string} languageCode - Language code
     * @returns {boolean} True if RTL
     */
    static isRtlLanguage(languageCode) {
        const rtlLanguages = ['ar', 'he', 'fa', 'ur', 'yi', 'dv', 'ha', 'ks'];
        return rtlLanguages.includes(languageCode);
    }

    /**
     * Apply translation to an element
     * @param {HTMLElement} element - Target element
     * @param {string} translatedText - Translated text
     * @param {string} originalText - Original text
     * @param {string} displayMode - Display mode ('replace', 'add-below')
     * @param {string} textDirection - Text direction setting
     * @param {string} targetLanguage - Target language code
     */
    static applyTranslation(element, translatedText, originalText, displayMode, textDirection, targetLanguage) {
        const directionClass = this.getDirectionClass(textDirection, targetLanguage);

        if (displayMode === 'replace') {
            element.innerHTML = `<div class="ai-translator-text ${directionClass}">${translatedText}</div>`;

            // Set parent element direction if needed
            if (
                textDirection === 'rtl' ||
                (textDirection === 'auto' && this.isRtlLanguage(targetLanguage))
            ) {
                element.dir = 'rtl';
            } else if (textDirection === 'ltr') {
                element.dir = 'ltr';
            }
        } else if (displayMode === 'add-below') {
            element.innerHTML = `
                <div class="ai-translator-wrapper">
                    <div class="ai-translator-original">${originalText}</div>
                    <div class="ai-translator-text ${directionClass}">${translatedText}</div>
                </div>
            `;
        }
    }

    /**
     * Restore original text to an element
     * @param {HTMLElement} element - Target element
     * @param {string} originalHtml - Original HTML content
     */
    static restoreOriginalText(element, originalHtml) {
        if (element && element.parentNode) {
            element.dir = '';
            element.innerHTML = originalHtml;
        }
    }

    /**
     * Safely escape HTML to prevent XSS
     * @param {string} text - Text to escape
     * @returns {string} Escaped text
     */
    static escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    /**
     * Show progress indicator
     */
    static showProgressIndicator() {
        // Remove any existing progress indicators
        this.removeProgressIndicator();

        // Create a new progress indicator
        const progressIndicator = document.createElement('div');
        progressIndicator.id = 'ai-translator-progress';
        progressIndicator.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background-color: white;
            border-radius: 8px;
            padding: 15px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            z-index: 10000;
            font-family: 'Roboto', sans-serif;
            display: flex;
            align-items: center;
        `;

        const spinner = document.createElement('div');
        spinner.style.cssText = `
            width: 20px;
            height: 20px;
            border: 2px solid rgba(98, 0, 238, 0.2);
            border-top: 2px solid #6200ee;
            border-radius: 50%;
            margin-right: 10px;
            animation: ai-translator-spin 1s linear infinite;
        `;

        const style = document.createElement('style');
        style.textContent = `
            @keyframes ai-translator-spin {
                0% { transform: rotate(0deg); }
                100% { transform: rotate(360deg); }
            }

            .ai-translator-text {
                margin: 0.5em 0;
                padding: 0.7em;
                border-radius: 6px;
                background-color: rgba(98, 0, 238, 0.05);
                border-left: 3px solid #6200ee;
                font-family: inherit;
                line-height: 1.5;
                color: #121212;
            }

            .ai-translator-text-rtl {
                direction: rtl;
                text-align: right;
            }

            .ai-translator-text-ltr {
                direction: ltr;
                text-align: left;
            }

            .ai-translator-wrapper {
                border-radius: 6px;
                margin: 0.5em 0;
                padding: 0;
            }

            .ai-translator-original {
                opacity: 0.7;
                border-bottom: 1px solid #e0e0e0;
                padding-bottom: 0.5em;
                margin-bottom: 0.5em;
            }
        `;

        progressIndicator.appendChild(spinner);
        progressIndicator.appendChild(document.createTextNode('Translating page...'));
        document.head.appendChild(style);
        document.body.appendChild(progressIndicator);
    }

    /**
     * Remove progress indicator
     */
    static removeProgressIndicator() {
        const progressIndicator = document.getElementById('ai-translator-progress');
        if (progressIndicator) {
            progressIndicator.remove();
        }
    }

    /**
     * Show API key required dialog
     */
    static showApiKeyDialog() {
        const dialog = document.createElement('div');
        dialog.style.cssText = `
            position: fixed;
            top: 20%;
            left: 50%;
            transform: translateX(-50%);
            background: white;
            padding: 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            z-index: 10000;
            max-width: 400px;
            font-family: 'Roboto', sans-serif;
        `;

        dialog.innerHTML = `
            <h3 style="margin-top: 0; color: #6200ee;">API Key Required</h3>
            <p>To use AI Web Translator, you need to add your Google Gemini API key.</p>
            <p>Click the extension icon, then click "Configure API Key" to set up your API key.</p>
            <p><a href="https://ai.google.dev/tutorials/setup" target="_blank" style="color: #6200ee;">Get an API key from Google AI Studio</a></p>
            <button id="close-dialog" style="
                background: #6200ee;
                color: white;
                border: none;
                padding: 8px 16px;
                border-radius: 4px;
                cursor: pointer;
                margin-top: 10px;
            ">Got it</button>
        `;

        document.body.appendChild(dialog);

        document.getElementById('close-dialog').addEventListener('click', () => {
            dialog.remove();
        });
    }
}
