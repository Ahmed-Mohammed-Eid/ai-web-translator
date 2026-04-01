/**
 * Popup Script - Phase 3 Enhanced
 * Handles popup UI interactions, theme toggling, history, and translation with caching
 */

// State management
const popupState = {
    currentTab: 'translate',
    isLoadingHistory: false
};

// Listen for messages from content script via service worker
chrome.runtime.onMessage.addListener((message) => {
    if (message.action === 'translateComplete' && message.result) {
        const statusDiv = document.getElementById('status');
        const progressBar = document.getElementById('progress-bar');
        const progressContainer = document.getElementById('progress-container');
        
        if (statusDiv) {
            statusDiv.textContent = `✓ Translation complete! ${message.result.message}`;
            statusDiv.className = 'status success animate-fade-in';
            document.getElementById('translate-btn').disabled = false;
            
            // Hide progress bar
            if (progressContainer) {
                progressContainer.classList.add('hidden');
                progressBar.style.width = '0%';
            }
        }
        
        // Reload history after successful translation
        loadHistory();
    } else if (message.action === 'translateError') {
        const statusDiv = document.getElementById('status');
        const progressBar = document.getElementById('progress-bar');
        const progressContainer = document.getElementById('progress-container');
        
        if (statusDiv) {
            statusDiv.textContent = `✗ Error: ${message.error}`;
            statusDiv.className = 'status error animate-fade-in';
            document.getElementById('translate-btn').disabled = false;
            
            // Hide progress bar
            if (progressContainer) {
                progressContainer.classList.add('hidden');
                progressBar.style.width = '0%';
            }
        }
    } else if (message.action === 'translateProgress') {
        // Handle progress updates
        const progressBar = document.getElementById('progress-bar');
        const progressContainer = document.getElementById('progress-container');
        const statusDiv = document.getElementById('status');
        
        if (progressBar && progressContainer) {
            progressContainer.classList.remove('hidden');
            progressBar.style.width = `${message.progress}%`;
            
            if (statusDiv && message.status) {
                statusDiv.textContent = message.status;
                statusDiv.className = 'status warning pulse';
            }
        }
    }
});

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', async () => {
    await loadSettings();
    setupEventListeners();
    setupTabs();
    await loadHistory();
});

// Language map for template substitution
const languageMap = {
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

/**
 * Load saved settings from storage
 */
async function loadSettings() {
    try {
        const result = await chrome.storage.sync.get([
            'targetLanguage',
            'promptTemplate',
            'textDirection',
            'displayMode',
            'theme'
        ]);

        if (result.targetLanguage) {
            document.getElementById('target-language').value = result.targetLanguage;
        }

        if (result.promptTemplate) {
            document.getElementById('prompt-template').value = result.promptTemplate;
        } else {
            // Default prompt template
            const defaultTemplate = 'Translate the following text to {language} while maintaining the original meaning and tone. Keep your translations accurate and natural.';
            document.getElementById('prompt-template').value = defaultTemplate;
        }

        if (result.textDirection) {
            const radio = document.querySelector(`input[name="text-direction"][value="${result.textDirection}"]`);
            if (radio) radio.checked = true;
        }

        if (result.displayMode) {
            const radio = document.querySelector(`input[name="display-mode"][value="${result.displayMode}"]`);
            if (radio) radio.checked = true;
        }

        // Apply theme
        if (result.theme === 'dark') {
            document.body.classList.add('dark-theme');
            updateThemeIcon(true);
        }
    } catch (error) {
        console.error('Error loading settings:', error);
    }
}

/**
 * Setup event listeners for all interactive elements
 */
function setupEventListeners() {
    // Translate button
    const translateBtn = document.getElementById('translate-btn');
    translateBtn.addEventListener('click', handleTranslate);

    // Options link
    const optionsLink = document.getElementById('options-link');
    optionsLink.addEventListener('click', (e) => {
        e.preventDefault();
        chrome.runtime.openOptionsPage();
    });

    // Theme toggle
    const themeToggle = document.getElementById('theme-toggle');
    themeToggle.addEventListener('click', handleThemeToggle);

    // Clear history button
    const clearHistoryBtn = document.getElementById('clear-history-btn');
    if (clearHistoryBtn) {
        clearHistoryBtn.addEventListener('click', handleClearHistory);
    }

    // Auto-save settings on change
    document.getElementById('target-language').addEventListener('change', saveSettings);
    document.getElementById('prompt-template').addEventListener('input', saveSettings);
    document.querySelectorAll('input[name="text-direction"]').forEach(radio => {
        radio.addEventListener('change', saveSettings);
    });
    document.querySelectorAll('input[name="display-mode"]').forEach(radio => {
        radio.addEventListener('change', saveSettings);
    });
}

/**
 * Setup tab switching functionality
 */
function setupTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const tabName = btn.dataset.tab;
            
            // Remove active class from all tabs and contents
            tabBtns.forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            
            // Add active class to selected tab
            btn.classList.add('active');
            document.getElementById(`${tabName}-tab`).classList.add('active');
            
            popupState.currentTab = tabName;
            
            // Load history if switching to history tab
            if (tabName === 'history') {
                loadHistory();
            }
        });
    });
}

/**
 * Handle theme toggle
 */
async function handleThemeToggle() {
    const isDark = document.body.classList.toggle('dark-theme');
    updateThemeIcon(isDark);
    
    try {
        await chrome.storage.sync.set({ theme: isDark ? 'dark' : 'light' });
    } catch (error) {
        console.error('Error saving theme:', error);
    }
}

/**
 * Update theme toggle icon
 */
function updateThemeIcon(isDark) {
    const icon = document.querySelector('#theme-toggle .material-icons');
    if (icon) {
        icon.textContent = isDark ? 'light_mode' : 'dark_mode';
    }
}

/**
 * Save current settings to storage
 */
async function saveSettings() {
    try {
        const targetLanguage = document.getElementById('target-language').value;
        const promptTemplate = document.getElementById('prompt-template').value;
        const textDirection = document.querySelector('input[name="text-direction"]:checked').value;
        const displayMode = document.querySelector('input[name="display-mode"]:checked').value;

        await chrome.storage.sync.set({
            targetLanguage,
            promptTemplate,
            textDirection,
            displayMode
        });
    } catch (error) {
        console.error('Error saving settings:', error);
    }
}

/**
 * Handle translate button click
 */
async function handleTranslate() {
    const translateBtn = document.getElementById('translate-btn');
    const statusDiv = document.getElementById('status');
    
    // Disable button during translation
    translateBtn.disabled = true;
    
    try {
        // Get current settings
        const [tabs] = await chrome.tabs.query({ active: true, currentWindow: true });
        const targetLanguage = document.getElementById('target-language').value;
        const promptTemplate = document.getElementById('prompt-template').value;
        const textDirection = document.querySelector('input[name="text-direction"]:checked').value;
        const displayMode = document.querySelector('input[name="display-mode"]:checked').value;

        // Save settings
        await saveSettings();

        // Send message to service worker
        await chrome.runtime.sendMessage({
            action: 'translatePage',
            tabId: tabs.id,
            targetLanguage,
            promptTemplate,
            textDirection,
            displayMode
        });

    } catch (error) {
        console.error('Translation error:', error);
        statusDiv.textContent = `✗ Error: ${error.message}`;
        statusDiv.className = 'status error';
        translateBtn.disabled = false;
    }
}

/**
 * Load translation history
 */
async function loadHistory() {
    const historyList = document.getElementById('history-list');
    const historyEmpty = document.getElementById('history-empty');
    
    if (!historyList || !historyEmpty) return;
    
    try {
        // Show loading state
        historyList.innerHTML = `
            <div class="loading-state">
                <span class="material-icons spinning">refresh</span>
                <p>Loading history...</p>
            </div>
        `;
        historyEmpty.classList.add('hidden');
        
        // Get history from service
        const history = await historyService.getAll(20);
        
        if (history.length === 0) {
            historyList.innerHTML = '';
            historyEmpty.classList.remove('hidden');
            return;
        }
        
        // Render history items
        historyList.innerHTML = history.map(item => `
            <div class="history-item animate-fade-in" data-id="${item.id}">
                <div class="history-item-header">
                    <span class="history-lang-badge">${item.sourceLang} → ${item.targetLang}</span>
                    <span class="history-time">${formatTime(item.timestamp)}</span>
                </div>
                <div class="history-item-content">
                    <div class="history-source">${escapeHtml(item.sourceText.substring(0, 100))}${item.sourceText.length > 100 ? '...' : ''}</div>
                    <div class="history-arrow">↓</div>
                    <div class="history-translated">${escapeHtml(item.translatedText.substring(0, 100))}${item.translatedText.length > 100 ? '...' : ''}</div>
                </div>
                <div class="history-item-actions">
                    <button class="icon-btn copy-history" data-source="${escapeHtml(item.sourceText)}" data-translated="${escapeHtml(item.translatedText)}" title="Copy">
                        <span class="material-icons">content_copy</span>
                    </button>
                    <button class="icon-btn delete-history" data-id="${item.id}" title="Delete">
                        <span class="material-icons">delete</span>
                    </button>
                </div>
            </div>
        `).join('');
        
        // Add event listeners for history item actions
        document.querySelectorAll('.copy-history').forEach(btn => {
            btn.addEventListener('click', handleCopyHistory);
        });
        
        document.querySelectorAll('.delete-history').forEach(btn => {
            btn.addEventListener('click', handleDeleteHistory);
        });
        
    } catch (error) {
        console.error('Error loading history:', error);
        historyList.innerHTML = `
            <div class="error-state">
                <span class="material-icons">error</span>
                <p>Failed to load history</p>
            </div>
        `;
    }
}

/**
 * Handle clear all history
 */
async function handleClearHistory() {
    if (!confirm('Are you sure you want to clear all translation history?')) {
        return;
    }
    
    try {
        await historyService.clear();
        await loadHistory();
        showStatus('History cleared', 'success');
    } catch (error) {
        console.error('Error clearing history:', error);
        showStatus('Failed to clear history', 'error');
    }
}

/**
 * Handle copy history item
 */
async function handleCopyHistory(e) {
    const btn = e.currentTarget;
    const source = btn.dataset.source;
    const translated = btn.dataset.translated;
    
    try {
        await navigator.clipboard.writeText(`${source}\n\n↓\n\n${translated}`);
        showStatus('Copied to clipboard', 'success');
    } catch (error) {
        console.error('Error copying:', error);
        showStatus('Failed to copy', 'error');
    }
}

/**
 * Handle delete history item
 */
async function handleDeleteHistory(e) {
    const btn = e.currentTarget;
    const id = btn.dataset.id;
    
    try {
        await historyService.delete(id);
        await loadHistory();
        showStatus('Item deleted', 'success');
    } catch (error) {
        console.error('Error deleting:', error);
        showStatus('Failed to delete', 'error');
    }
}

/**
 * Format timestamp to relative time
 */
function formatTime(timestamp) {
    const now = Date.now();
    const diff = now - timestamp;
    
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    
    return new Date(timestamp).toLocaleDateString();
}

/**
 * Escape HTML to prevent XSS
 */
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

/**
 * Show status message
 */
function showStatus(message, type = 'info') {
    const statusDiv = document.getElementById('status');
    if (statusDiv) {
        statusDiv.textContent = message;
        statusDiv.className = `status ${type} animate-fade-in`;
        
        setTimeout(() => {
            statusDiv.textContent = '';
            statusDiv.className = 'status';
        }, 3000);
    }
}
