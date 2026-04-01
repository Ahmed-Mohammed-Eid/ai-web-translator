/**
 * Dictionary Service
 * Manages custom term mappings that override standard translations
 */

const DICTIONARY_NAMESPACE = 'custom_dictionary';

class DictionaryService {
  constructor() {
    this.terms = {};
    this.initialized = false;
  }

  /**
   * Initialize dictionary from storage
   */
  async init() {
    if (this.initialized) return;
    
    try {
      const result = await chrome.storage.local.get([DICTIONARY_NAMESPACE]);
      this.terms = result[DICTIONARY_NAMESPACE] || {};
      this.initialized = true;
    } catch (error) {
      console.error('DictionaryService: Failed to initialize', error);
      this.terms = {};
      this.initialized = true;
    }
  }

  /**
   * Add or update a term mapping
   * @param {string} sourceTerm - Source term/phrase
   * @param {string} targetTerm - Target translation
   * @param {string} targetLang - Target language code
   * @param {string} notes - Optional notes about the term
   */
  async addTerm(sourceTerm, targetTerm, targetLang, notes = '') {
    await this.init();
    
    const key = this.generateKey(sourceTerm, targetLang);
    
    this.terms[key] = {
      id: this.generateId(),
      sourceTerm: sourceTerm.trim(),
      targetTerm: targetTerm.trim(),
      targetLang,
      notes,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      usageCount: this.terms[key]?.usageCount || 0
    };
    
    await this.save();
    return this.terms[key];
  }

  /**
   * Get term mapping for a specific source text and language
   * @param {string} sourceText - Source text to look up
   * @param {string} targetLang - Target language code
   * @returns {Promise<string|null>} Mapped term or null
   */
  async getTerm(sourceText, targetLang) {
    await this.init();
    
    const key = this.generateKey(sourceText, targetLang);
    const entry = this.terms[key];
    
    if (!entry) {
      return null;
    }
    
    // Increment usage count
    entry.usageCount++;
    entry.lastUsed = Date.now();
    await this.save();
    
    return entry.targetTerm;
  }

  /**
   * Apply dictionary mappings to a text
   * Replaces known terms with their custom translations before API call
   * @param {string} text - Source text
   * @param {string} targetLang - Target language code
   * @returns {Promise<Object>} Object with replaced text and map of replacements
   */
  async applyToText(text, targetLang) {
    await this.init();
    
    let processedText = text;
    const replacements = [];
    
    // Find all terms for this language
    const langTerms = Object.entries(this.terms).filter(
      ([key]) => key.endsWith(`:${targetLang}`)
    );
    
    // Sort by length (longest first) to handle multi-word terms correctly
    langTerms.sort((a, b) => b[1].sourceTerm.length - a[1].sourceTerm.length);
    
    for (const [key, entry] of langTerms) {
      const regex = new RegExp(
        `\\b${this.escapeRegex(entry.sourceTerm)}\\b`,
        'gi'
      );
      
      if (regex.test(processedText)) {
        const match = processedText.match(regex);
        if (match) {
          replacements.push({
            original: match[0],
            replacement: entry.targetTerm,
            term: entry.sourceTerm
          });
          
          // Replace in text (preserve case pattern)
          processedText = processedText.replace(regex, (matched) => {
            return this.preserveCase(matched, entry.targetTerm);
          });
        }
      }
    }
    
    return {
      processedText,
      replacements
    };
  }

  /**
   * Delete a term from dictionary
   * @param {string} sourceTerm - Source term
   * @param {string} targetLang - Target language code
   * @returns {Promise<boolean>} Success status
   */
  async deleteTerm(sourceTerm, targetLang) {
    await this.init();
    
    const key = this.generateKey(sourceTerm, targetLang);
    
    if (!this.terms[key]) {
      return false;
    }
    
    delete this.terms[key];
    await this.save();
    return true;
  }

  /**
   * Get all terms for a specific language
   * @param {string} targetLang - Target language code (optional, returns all if omitted)
   * @returns {Promise<Array>} Array of term entries
   */
  async getAllTerms(targetLang = null) {
    await this.init();
    
    let terms = Object.values(this.terms);
    
    if (targetLang) {
      terms = terms.filter(term => term.targetLang === targetLang);
    }
    
    // Sort by usage count (most used first)
    terms.sort((a, b) => b.usageCount - a.usageCount);
    
    return terms;
  }

  /**
   * Search terms by query
   * @param {string} query - Search query
   * @param {string} targetLang - Filter by language (optional)
   * @returns {Promise<Array>} Matching terms
   */
  async searchTerms(query, targetLang = null) {
    await this.init();
    
    const normalizedQuery = query.toLowerCase().trim();
    let terms = Object.values(this.terms);
    
    if (targetLang) {
      terms = terms.filter(term => term.targetLang === targetLang);
    }
    
    return terms.filter(term => 
      term.sourceTerm.toLowerCase().includes(normalizedQuery) ||
      term.targetTerm.toLowerCase().includes(normalizedQuery) ||
      (term.notes && term.notes.toLowerCase().includes(normalizedQuery))
    );
  }

  /**
   * Clear all dictionary terms
   */
  async clear() {
    this.terms = {};
    await this.save();
  }

  /**
   * Get dictionary statistics
   * @returns {Promise<Object>} Stats object
   */
  async getStats() {
    await this.init();
    
    const terms = Object.values(this.terms);
    const totalUsage = terms.reduce((sum, term) => sum + term.usageCount, 0);
    
    // Count by language
    const byLanguage = {};
    terms.forEach(term => {
      byLanguage[term.targetLang] = (byLanguage[term.targetLang] || 0) + 1;
    });
    
    // Most used terms
    const mostUsed = [...terms]
      .sort((a, b) => b.usageCount - a.usageCount)
      .slice(0, 5);
    
    return {
      totalTerms: terms.length,
      totalUsage,
      byLanguage,
      mostUsed
    };
  }

  /**
   * Export dictionary as JSON
   * @returns {Promise<string>} JSON string
   */
  async export() {
    await this.init();
    return JSON.stringify(this.terms, null, 2);
  }

  /**
   * Import dictionary from JSON
   * @param {string} jsonString - JSON string to import
   * @returns {Promise<number>} Number of imported terms
   */
  async import(jsonString) {
    await this.init();
    
    try {
      const imported = JSON.parse(jsonString);
      
      if (typeof imported !== 'object' || Array.isArray(imported)) {
        throw new Error('Invalid format: expected object');
      }
      
      let count = 0;
      for (const [key, entry] of Object.entries(imported)) {
        if (this.isValidEntry(entry)) {
          this.terms[key] = {
            ...entry,
            updatedAt: Date.now()
          };
          count++;
        }
      }
      
      await this.save();
      return count;
    } catch (error) {
      console.error('DictionaryService: Failed to import dictionary', error);
      throw error;
    }
  }

  /**
   * Generate storage key from source term and language
   * @param {string} sourceTerm 
   * @param {string} targetLang 
   * @returns {string}
   */
  generateKey(sourceTerm, targetLang) {
    return `${sourceTerm.trim().toLowerCase()}:${targetLang}`;
  }

  /**
   * Generate unique ID for term entry
   * @returns {string}
   */
  generateId() {
    return `dict_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Escape special regex characters
   * @param {string} str 
   * @returns {string}
   */
  escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  /**
   * Preserve case pattern from source to target
   * @param {string} source 
   * @param {string} target 
   * @returns {string}
   */
  preserveCase(source, target) {
    if (source === source.toUpperCase()) {
      return target.toUpperCase();
    }
    if (source === source.toLowerCase()) {
      return target.toLowerCase();
    }
    if (source[0] === source[0].toUpperCase()) {
      return target.charAt(0).toUpperCase() + target.slice(1).toLowerCase();
    }
    return target;
  }

  /**
   * Validate dictionary entry structure
   * @param {Object} entry 
   * @returns {boolean}
   */
  isValidEntry(entry) {
    return (
      typeof entry === 'object' &&
      typeof entry.sourceTerm === 'string' &&
      typeof entry.targetTerm === 'string' &&
      typeof entry.targetLang === 'string'
    );
  }

  /**
   * Save dictionary to storage
   */
  async save() {
    try {
      await chrome.storage.local.set({ [DICTIONARY_NAMESPACE]: this.terms });
    } catch (error) {
      console.error('DictionaryService: Failed to save dictionary', error);
    }
  }
}

// Export singleton instance
const dictionaryService = new DictionaryService();
