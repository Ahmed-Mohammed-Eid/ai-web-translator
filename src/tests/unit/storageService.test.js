/**
 * Unit Tests for StorageService
 * Tests storage operations, defaults management, and error handling
 */

const { StorageService } = require('../services/storageService');

describe('StorageService', () => {
  let service;

  beforeEach(() => {
    service = new StorageService();
    jest.clearAllMocks();
  });

  describe('Initialization', () => {
    test('should initialize with default values', async () => {
      chrome.storage.local.get.mockImplementation((keys, callback) => {
        callback({});
      });

      const result = await service.get(['apiKey', 'targetLanguage']);
      
      expect(result.apiKey).toBe('');
      expect(result.targetLanguage).toBe('Spanish');
    });

    test('should load existing values from storage', async () => {
      const storedData = {
        apiKey: 'custom-key',
        targetLanguage: 'French'
      };

      chrome.storage.local.get.mockImplementation((keys, callback) => {
        callback(storedData);
      });

      const result = await service.get(['apiKey', 'targetLanguage']);
      
      expect(result.apiKey).toBe('custom-key');
      expect(result.targetLanguage).toBe('French');
    });
  });

  describe('Set Operations', () => {
    test('should save values to storage', async () => {
      chrome.storage.local.set.mockImplementation((data, callback) => {
        callback();
      });

      await service.set({ apiKey: 'new-key' });
      
      expect(chrome.storage.local.set).toHaveBeenCalledWith(
        { apiKey: 'new-key' },
        expect.any(Function)
      );
    });

    test('should handle set errors gracefully', async () => {
      chrome.storage.local.set.mockImplementation((data, callback) => {
        callback(new Error('Storage full'));
      });

      await expect(service.set({ apiKey: 'key' }))
        .rejects
        .toThrow('Storage full');
    });
  });

  describe('API Key Management', () => {
    test('should validate API key format', () => {
      expect(service.isValidApiKey('AIzaSyD1234567890abcdef')).toBe(true);
      expect(service.isValidApiKey('invalid-key')).toBe(false);
      expect(service.isValidApiKey('')).toBe(false);
      expect(service.isValidApiKey(null)).toBe(false);
    });

    test('should securely store API key', async () => {
      const mockKey = 'AIzaSyD1234567890abcdef';
      
      chrome.storage.local.set.mockImplementation((data, callback) => {
        callback();
      });

      await service.setApiKey(mockKey);
      
      expect(chrome.storage.local.set).toHaveBeenCalled();
    });
  });

  describe('Settings Management', () => {
    test('should save user preferences', async () => {
      const preferences = {
        targetLanguage: 'German',
        displayMode: 'overlay',
        theme: 'dark',
        autoDetect: true
      };

      chrome.storage.local.set.mockImplementation((data, callback) => {
        callback();
      });

      await service.savePreferences(preferences);
      
      expect(chrome.storage.local.set).toHaveBeenCalledWith(
        expect.objectContaining(preferences),
        expect.any(Function)
      );
    });

    test('should load user preferences with defaults', async () => {
      chrome.storage.local.get.mockImplementation((keys, callback) => {
        callback({ targetLanguage: 'Italian' });
      });

      const prefs = await service.loadPreferences();
      
      expect(prefs.targetLanguage).toBe('Italian');
      expect(prefs.displayMode).toBe('inline'); // default
      expect(prefs.theme).toBe('light'); // default
    });
  });

  describe('Dictionary Storage', () => {
    test('should save dictionary entries', async () => {
      const dictionary = [
        { term: 'AI', translation: 'Inteligencia Artificial' },
        { term: 'ML', translation: 'Aprendizaje Automático' }
      ];

      chrome.storage.local.set.mockImplementation((data, callback) => {
        callback();
      });

      await service.saveDictionary(dictionary);
      
      expect(chrome.storage.local.set).toHaveBeenCalledWith(
        { dictionary: dictionary },
        expect.any(Function)
      );
    });

    test('should load dictionary entries', async () => {
      const mockDictionary = [
        { term: 'API', translation: 'Interfaz de Programación' }
      ];

      chrome.storage.local.get.mockImplementation((keys, callback) => {
        callback({ dictionary: mockDictionary });
      });

      const result = await service.getDictionary();
      
      expect(result).toEqual(mockDictionary);
      expect(result.length).toBe(1);
    });
  });

  describe('History Storage', () => {
    test('should add history entry', async () => {
      const entry = {
        id: '123',
        sourceText: 'Hello',
        translatedText: 'Hola',
        timestamp: Date.now()
      };

      chrome.storage.local.get.mockImplementation((keys, callback) => {
        callback({ history: [] });
      });

      chrome.storage.local.set.mockImplementation((data, callback) => {
        callback();
      });

      await service.addToHistory(entry);
      
      expect(chrome.storage.local.set).toHaveBeenCalled();
    });

    test('should limit history to max entries', async () => {
      const existingHistory = Array(50).fill(null).map((_, i) => ({
        id: `entry-${i}`,
        timestamp: Date.now() - i * 1000
      }));

      chrome.storage.local.get.mockImplementation((keys, callback) => {
        callback({ history: existingHistory });
      });

      chrome.storage.local.set.mockImplementation((data, callback) => {
        callback();
      });

      await service.addToHistory({ id: 'new-entry', timestamp: Date.now() });
      
      const savedHistory = chrome.storage.local.set.mock.calls[0][0].history;
      expect(savedHistory.length).toBeLessThanOrEqual(50);
    });
  });

  describe('Cache Operations', () => {
    test('should save cache entry', async () => {
      const cacheEntry = {
        key: 'hello-es',
        value: 'Hola',
        timestamp: Date.now(),
        ttl: 86400000
      };

      chrome.storage.local.get.mockImplementation((keys, callback) => {
        callback({ cache: {} });
      });

      chrome.storage.local.set.mockImplementation((data, callback) => {
        callback();
      });

      await service.saveToCache(cacheEntry.key, cacheEntry.value);
      
      expect(chrome.storage.local.set).toHaveBeenCalled();
    });

    test('should retrieve valid cache entry', async () => {
      const mockCache = {
        'hello-es': {
          value: 'Hola',
          timestamp: Date.now(),
          ttl: 86400000
        }
      };

      chrome.storage.local.get.mockImplementation((keys, callback) => {
        callback({ cache: mockCache });
      });

      const result = await service.getFromCache('hello-es');
      
      expect(result).toBe('Hola');
    });

    test('should return null for expired cache', async () => {
      const mockCache = {
        'hello-es': {
          value: 'Hola',
          timestamp: Date.now() - 100000000, // Expired
          ttl: 86400000
        }
      };

      chrome.storage.local.get.mockImplementation((keys, callback) => {
        callback({ cache: mockCache });
      });

      const result = await service.getFromCache('hello-es');
      
      expect(result).toBeNull();
    });
  });

  describe('Clear Operations', () => {
    test('should clear specific storage keys', async () => {
      chrome.storage.local.remove.mockImplementation((keys, callback) => {
        callback();
      });

      await service.clear(['cache', 'history']);
      
      expect(chrome.storage.local.remove).toHaveBeenCalledWith(
        ['cache', 'history'],
        expect.any(Function)
      );
    });

    test('should clear all storage', async () => {
      chrome.storage.local.clear.mockImplementation((callback) => {
        callback();
      });

      await service.clearAll();
      
      expect(chrome.storage.local.clear).toHaveBeenCalled();
    });
  });
});
