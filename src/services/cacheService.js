/**
 * Cache Service
 * Handles caching of translation results to reduce API calls and improve performance
 */

const CACHE_NAMESPACE = 'translation_cache';
const DEFAULT_TTL = 24 * 60 * 60 * 1000; // 24 hours in milliseconds

class CacheService {
  constructor() {
    this.cache = {};
    this.initialized = false;
  }

  /**
   * Initialize cache from storage
   */
  async init() {
    if (this.initialized) return;
    
    try {
      const result = await chrome.storage.local.get([CACHE_NAMESPACE]);
      this.cache = result[CACHE_NAMESPACE] || {};
      
      // Clean expired entries on init
      this.cleanExpired();
      this.initialized = true;
    } catch (error) {
      console.error('CacheService: Failed to initialize', error);
      this.cache = {};
      this.initialized = true;
    }
  }

  /**
   * Generate cache key from source text and target language
   * @param {string} text - Source text
   * @param {string} targetLang - Target language code
   * @returns {string} Cache key
   */
  generateKey(text, targetLang) {
    const normalizedText = text.trim().toLowerCase();
    return `${CACHE_NAMESPACE}:${targetLang}:${this.hashCode(normalizedText)}`;
  }

  /**
   * Simple hash function for strings
   * @param {string} str 
   * @returns {string}
   */
  hashCode(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(36);
  }

  /**
   * Get cached translation
   * @param {string} text - Source text
   * @param {string} targetLang - Target language code
   * @returns {Promise<string|null>} Cached translation or null
   */
  async get(text, targetLang) {
    await this.init();
    
    const key = this.generateKey(text, targetLang);
    const entry = this.cache[key];
    
    if (!entry) {
      return null;
    }

    // Check if expired
    if (Date.now() > entry.expiresAt) {
      delete this.cache[key];
      await this.save();
      return null;
    }

    // Update last accessed time
    entry.lastAccessed = Date.now();
    await this.save();
    
    return entry.translation;
  }

  /**
   * Cache a translation result
   * @param {string} text - Source text
   * @param {string} targetLang - Target language code
   * @param {string} translation - Translated text
   * @param {number} ttl - Time to live in milliseconds (optional)
   */
  async set(text, targetLang, translation, ttl = DEFAULT_TTL) {
    await this.init();
    
    const key = this.generateKey(text, targetLang);
    
    this.cache[key] = {
      translation,
      createdAt: Date.now(),
      expiresAt: Date.now() + ttl,
      lastAccessed: Date.now()
    };

    await this.save();
  }

  /**
   * Clear all cached entries
   */
  async clear() {
    this.cache = {};
    await this.save();
  }

  /**
   * Clean expired entries from cache
   */
  cleanExpired() {
    const now = Date.now();
    let cleaned = 0;
    
    for (const [key, entry] of Object.entries(this.cache)) {
      if (now > entry.expiresAt) {
        delete this.cache[key];
        cleaned++;
      }
    }
    
    if (cleaned > 0) {
      this.save();
      console.log(`CacheService: Cleaned ${cleaned} expired entries`);
    }
  }

  /**
   * Get cache statistics
   * @returns {Promise<Object>} Cache stats
   */
  async getStats() {
    await this.init();
    
    const now = Date.now();
    let totalSize = 0;
    let expiredCount = 0;
    
    for (const entry of Object.values(this.cache)) {
      totalSize += entry.translation.length;
      if (now > entry.expiresAt) {
        expiredCount++;
      }
    }
    
    return {
      entryCount: Object.keys(this.cache).length,
      expiredCount,
      activeCount: Object.keys(this.cache).length - expiredCount,
      estimatedSizeBytes: totalSize * 2 // Rough estimate (UTF-16)
    };
  }

  /**
   * Save cache to storage
   */
  async save() {
    try {
      await chrome.storage.local.set({ [CACHE_NAMESPACE]: this.cache });
    } catch (error) {
      console.error('CacheService: Failed to save cache', error);
      
      // If storage quota exceeded, clean expired and try again
      if (error.message.includes('QUOTA_BYTES')) {
        this.cleanExpired();
        await chrome.storage.local.set({ [CACHE_NAMESPACE]: this.cache });
      }
    }
  }

  /**
   * Remove specific entry from cache
   * @param {string} text - Source text
   * @param {string} targetLang - Target language code
   */
  async remove(text, targetLang) {
    await this.init();
    
    const key = this.generateKey(text, targetLang);
    delete this.cache[key];
    await this.save();
  }
}

// Export singleton instance
const cacheService = new CacheService();
