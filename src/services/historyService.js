/**
 * History Service
 * Manages translation history with timestamps and metadata
 */

const HISTORY_NAMESPACE = 'translation_history';
const MAX_HISTORY_ITEMS = 50;

class HistoryService {
  constructor() {
    this.history = [];
    this.initialized = false;
  }

  /**
   * Initialize history from storage
   */
  async init() {
    if (this.initialized) return;
    
    try {
      const result = await chrome.storage.local.get([HISTORY_NAMESPACE]);
      this.history = result[HISTORY_NAMESPACE] || [];
      this.initialized = true;
    } catch (error) {
      console.error('HistoryService: Failed to initialize', error);
      this.history = [];
      this.initialized = true;
    }
  }

  /**
   * Add a translation to history
   * @param {Object} entry - History entry
   * @param {string} entry.sourceText - Original text
   * @param {string} entry.translatedText - Translated text
   * @param {string} entry.sourceLang - Source language code
   * @param {string} entry.targetLang - Target language code
   * @param {number} entry.timestamp - Unix timestamp
   */
  async add({ sourceText, translatedText, sourceLang, targetLang, timestamp = Date.now() }) {
    await this.init();
    
    // Create new entry
    const entry = {
      id: this.generateId(),
      sourceText,
      translatedText,
      sourceLang,
      targetLang,
      timestamp
    };
    
    // Add to beginning of array (most recent first)
    this.history.unshift(entry);
    
    // Trim to max size
    if (this.history.length > MAX_HISTORY_ITEMS) {
      this.history = this.history.slice(0, MAX_HISTORY_ITEMS);
    }
    
    await this.save();
    return entry;
  }

  /**
   * Get all history entries
   * @param {number} limit - Maximum number of entries to return
   * @returns {Promise<Array>} History entries
   */
  async getAll(limit = MAX_HISTORY_ITEMS) {
    await this.init();
    return this.history.slice(0, limit);
  }

  /**
   * Get a specific history entry by ID
   * @param {string} id - Entry ID
   * @returns {Promise<Object|null>}
   */
  async getById(id) {
    await this.init();
    return this.history.find(entry => entry.id === id) || null;
  }

  /**
   * Delete a history entry
   * @param {string} id - Entry ID
   * @returns {Promise<boolean>} Success status
   */
  async delete(id) {
    await this.init();
    
    const index = this.history.findIndex(entry => entry.id === id);
    if (index === -1) {
      return false;
    }
    
    this.history.splice(index, 1);
    await this.save();
    return true;
  }

  /**
   * Clear all history
   */
  async clear() {
    this.history = [];
    await this.save();
  }

  /**
   * Search history by text
   * @param {string} query - Search query
   * @returns {Promise<Array>} Matching entries
   */
  async search(query) {
    await this.init();
    
    const normalizedQuery = query.toLowerCase().trim();
    
    return this.history.filter(entry => 
      entry.sourceText.toLowerCase().includes(normalizedQuery) ||
      entry.translatedText.toLowerCase().includes(normalizedQuery)
    );
  }

  /**
   * Get history statistics
   * @returns {Promise<Object>} Stats object
   */
  async getStats() {
    await this.init();
    
    const now = Date.now();
    const dayAgo = now - (24 * 60 * 60 * 1000);
    const weekAgo = now - (7 * 24 * 60 * 60 * 1000);
    
    const todayCount = this.history.filter(e => e.timestamp > dayAgo).length;
    const weekCount = this.history.filter(e => e.timestamp > weekAgo).length;
    
    // Count by language pair
    const languagePairs = {};
    this.history.forEach(entry => {
      const key = `${entry.sourceLang}-${entry.targetLang}`;
      languagePairs[key] = (languagePairs[key] || 0) + 1;
    });
    
    return {
      total: this.history.length,
      today: todayCount,
      thisWeek: weekCount,
      languagePairs
    };
  }

  /**
   * Generate unique ID for history entry
   * @returns {string}
   */
  generateId() {
    return `hist_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Save history to storage
   */
  async save() {
    try {
      await chrome.storage.local.set({ [HISTORY_NAMESPACE]: this.history });
    } catch (error) {
      console.error('HistoryService: Failed to save history', error);
      
      // If storage quota exceeded, trim oldest entries
      if (error.message.includes('QUOTA_BYTES')) {
        this.history = this.history.slice(0, Math.floor(MAX_HISTORY_ITEMS / 2));
        await chrome.storage.local.set({ [HISTORY_NAMESPACE]: this.history });
      }
    }
  }

  /**
   * Export history as JSON
   * @returns {Promise<string>} JSON string
   */
  async export() {
    await this.init();
    return JSON.stringify(this.history, null, 2);
  }

  /**
   * Import history from JSON
   * @param {string} jsonString - JSON string to import
   * @returns {Promise<number>} Number of imported entries
   */
  async import(jsonString) {
    await this.init();
    
    try {
      const imported = JSON.parse(jsonString);
      
      if (!Array.isArray(imported)) {
        throw new Error('Invalid format: expected array');
      }
      
      // Validate and merge
      let count = 0;
      for (const entry of imported) {
        if (this.isValidEntry(entry)) {
          // Avoid duplicates
          const exists = this.history.some(e => 
            e.sourceText === entry.sourceText && 
            e.targetLang === entry.targetLang &&
            e.timestamp === entry.timestamp
          );
          
          if (!exists) {
            this.history.push(entry);
            count++;
          }
        }
      }
      
      // Sort by timestamp (newest first) and trim
      this.history.sort((a, b) => b.timestamp - a.timestamp);
      this.history = this.history.slice(0, MAX_HISTORY_ITEMS);
      
      await this.save();
      return count;
    } catch (error) {
      console.error('HistoryService: Failed to import history', error);
      throw error;
    }
  }

  /**
   * Validate history entry structure
   * @param {Object} entry 
   * @returns {boolean}
   */
  isValidEntry(entry) {
    return (
      typeof entry === 'object' &&
      typeof entry.sourceText === 'string' &&
      typeof entry.translatedText === 'string' &&
      typeof entry.sourceLang === 'string' &&
      typeof entry.targetLang === 'string' &&
      typeof entry.timestamp === 'number'
    );
  }
}

// Export singleton instance
const historyService = new HistoryService();
