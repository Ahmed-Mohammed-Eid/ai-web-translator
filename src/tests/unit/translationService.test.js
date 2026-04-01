/**
 * Unit Tests for TranslationService
 * Tests translation logic, language mapping, and error handling
 */

const { TranslationService } = require('../services/translationService');

describe('TranslationService', () => {
  let service;

  beforeEach(() => {
    service = new TranslationService('test-api-key');
  });

  describe('Language Mapping', () => {
    test('should map language codes correctly', () => {
      expect(service.getLanguageCode('Spanish')).toBe('es');
      expect(service.getLanguageCode('French')).toBe('fr');
      expect(service.getLanguageCode('German')).toBe('de');
      expect(service.getLanguageCode('Chinese (Simplified)')).toBe('zh-CN');
      expect(service.getLanguageCode('Japanese')).toBe('ja');
    });

    test('should handle invalid language codes', () => {
      expect(service.getLanguageCode('InvalidLang')).toBe(null);
    });

    test('should support RTL languages', () => {
      expect(service.isRTL('Arabic')).toBe(true);
      expect(service.isRTL('Hebrew')).toBe(true);
      expect(service.isRTL('English')).toBe(false);
    });
  });

  describe('Batch Translation', () => {
    test('should split large texts into batches', async () => {
      const longText = 'word '.repeat(2000); // Exceeds batch limit
      const batches = service.splitIntoBatches(longText, 1000);
      
      expect(batches.length).toBeGreaterThan(1);
      expect(batches.every(batch => batch.length <= 1000)).toBe(true);
    });

    test('should handle single word translation', async () => {
      const text = 'Hello';
      const batches = service.splitIntoBatches(text, 1000);
      
      expect(batches.length).toBe(1);
      expect(batches[0]).toBe('Hello');
    });
  });

  describe('Error Handling', () => {
    test('should handle API errors gracefully', async () => {
      chrome.runtime.sendMessage.mockRejectedValue(new Error('API Error'));
      
      await expect(service.translate('Hello', 'es'))
        .rejects
        .toThrow('API Error');
    });

    test('should validate API key', () => {
      const invalidService = new TranslationService('');
      expect(invalidService.isValid()).toBe(false);
    });

    test('should retry on transient failures', async () => {
      // Mock first two calls to fail, third to succeed
      chrome.runtime.sendMessage
        .mockRejectedValueOnce(new Error('Network Error'))
        .mockRejectedValueOnce(new Error('Network Error'))
        .mockResolvedValueOnce({ translatedText: 'Hola' });

      const result = await service.translate('Hello', 'es');
      expect(result.translatedText).toBe('Hola');
      expect(chrome.runtime.sendMessage).toHaveBeenCalledTimes(3);
    });
  });

  describe('Response Parsing', () => {
    test('should parse valid API response', () => {
      const mockResponse = {
        candidates: [{
          content: {
            parts: [{ text: 'Hola mundo' }]
          }
        }]
      };

      const parsed = service.parseResponse(mockResponse);
      expect(parsed.translatedText).toBe('Hola mundo');
    });

    test('should handle malformed responses', () => {
      const invalidResponse = { invalid: 'structure' };
      
      expect(() => service.parseResponse(invalidResponse))
        .toThrow('Invalid API response format');
    });
  });

  describe('Cache Integration', () => {
    test('should generate consistent cache keys', () => {
      const key1 = service.generateCacheKey('Hello', 'es');
      const key2 = service.generateCacheKey('Hello', 'es');
      const key3 = service.generateCacheKey('Hello', 'fr');

      expect(key1).toBe(key2);
      expect(key1).not.toBe(key3);
    });

    test('should normalize text for cache keys', () => {
      const key1 = service.generateCacheKey('  Hello  ', 'es');
      const key2 = service.generateCacheKey('Hello', 'es');

      expect(key1).toBe(key2);
    });
  });
});
