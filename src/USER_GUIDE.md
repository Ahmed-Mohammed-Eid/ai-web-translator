# AI Web Translator - User Guide

## 📖 Table of Contents

1. [Introduction](#introduction)
2. [Installation](#installation)
3. [Quick Start](#quick-start)
4. [Features](#features)
5. [Settings & Configuration](#settings--configuration)
6. [Troubleshooting](#troubleshooting)
7. [FAQ](#faq)

---

## Introduction

AI Web Translator is a powerful Chrome extension that uses Google's Gemini AI to translate web pages into your preferred language. With advanced features like translation history, custom dictionaries, and intelligent caching, it provides a seamless multilingual browsing experience.

### Key Features

- **AI-Powered Translation**: High-quality translations using Google Gemini API
- **Multiple Display Modes**: Inline, overlay, or side-by-side translation
- **Translation History**: Access your last 50 translations anytime
- **Custom Dictionary**: Define specific term translations for consistency
- **Smart Caching**: Faster translations for repeated content
- **Dark Mode**: Easy on the eyes with theme toggle
- **Keyboard Shortcuts**: Quick access to translation features

---

## Installation

### Prerequisites

- Google Chrome browser (version 88 or higher)
- Google Gemini API key ([Get one here](https://makersuite.google.com/app/apikey))

### Step-by-Step Installation

1. **Download the Extension**
   - Download the `ai-web-translator-v4.0.0.zip` file
   - Extract the ZIP file to a folder on your computer

2. **Load in Chrome**
   - Open Chrome and navigate to `chrome://extensions/`
   - Enable "Developer mode" (toggle in top-right corner)
   - Click "Load unpacked"
   - Select the extracted folder containing the extension files

3. **Verify Installation**
   - You should see the AI Web Translator icon in your extensions toolbar
   - Click the icon to open the popup

4. **Configure API Key**
   - Click the gear icon (⚙️) to open Options
   - Enter your Google Gemini API key
   - Select your default target language
   - Click "Save"

---

## Quick Start

### Your First Translation

1. **Navigate to any webpage** you want to translate

2. **Click the extension icon** in your toolbar

3. **Select target language** from the dropdown menu

4. **Choose display mode**:
   - 📝 **Inline**: Replace original text with translation
   - 🔲 **Overlay**: Show translation in floating boxes
   - 📊 **Side-by-side**: Display original and translated separately

5. **Click "Translate"** button

6. **Wait for completion** - Progress bar shows translation status

7. **View results** - Translated text appears based on selected mode

### Using Keyboard Shortcuts

- `Ctrl+Shift+T` (Windows/Linux) or `Cmd+Shift+T` (Mac): Quick translate
- `Ctrl+Shift+H`: Open translation history
- `Esc`: Close translation overlay

---

## Features

### 1. Translation History

Access all your recent translations in one place.

**How to Use:**
- Click the "History" tab in the popup
- Browse your last 50 translations
- Click the copy icon (📋) to copy a translation
- Click the delete icon (🗑️) to remove an entry
- Use the search box to find specific translations

**History Includes:**
- Original text
- Translated text
- Target language
- Timestamp
- Source URL

### 2. Custom Dictionary

Create personalized term mappings for consistent translations.

**How to Use:**
- Go to Options page (gear icon)
- Navigate to "Dictionary" tab
- Click "Add Entry"
- Enter the term and its translation
- Save your changes

**Example Entries:**
```
Term: AI → Translation: Inteligencia Artificial
Term: Machine Learning → Translation: Aprendizaje Automático
Term: API → Translation: Interfaz de Programación de Aplicaciones
```

**Tips:**
- Dictionary entries override standard translations
- Useful for brand names, technical terms, and jargon
- Supports multi-word phrases
- Case-insensitive matching

### 3. Smart Caching

Automatically caches translations for faster repeat lookups.

**How It Works:**
- First translation: Fetches from API (~1-2 seconds)
- Repeat translation: Instant retrieval from cache
- Cache expires after 24 hours
- Reduces API usage and costs

**Cache Statistics:**
- View cache hit rate in Options → Advanced
- Clear cache manually if needed
- Automatic cleanup of expired entries

### 4. Display Modes

Choose how translations appear on the page.

#### Inline Mode
- Replaces original text directly on the page
- Best for reading translated content naturally
- Original text can be restored by refreshing

#### Overlay Mode
- Shows translations in floating boxes above original text
- Preserves original content visibility
- Boxes can be dragged and resized
- Click outside to close

#### Side-by-Side Mode
- Opens a panel showing original and translated text
- Ideal for comparing translations
- Scrollable panels for long content
- Copy buttons for each section

### 5. Theme Support

Switch between light and dark themes.

**How to Change:**
- Click the theme toggle button (🌙/☀️) in the popup
- Selection persists across browser sessions
- Automatically matches system preference (optional)

---

## Settings & Configuration

### General Settings

Access via Options page (gear icon ⚙️)

| Setting | Description | Default |
|---------|-------------|---------|
| **API Key** | Your Google Gemini API key | Required |
| **Target Language** | Default translation language | Spanish |
| **Display Mode** | How translations appear | Inline |
| **Theme** | Light or Dark mode | Light |
| **Auto-detect Language** | Automatically detect source language | Enabled |

### Advanced Settings

| Setting | Description | Default |
|---------|-------------|---------|
| **Cache TTL** | Cache expiration time (hours) | 24 |
| **Max History** | Maximum history entries | 50 |
| **Batch Size** | Characters per API request | 1000 |
| **Retry Attempts** | Failed request retries | 3 |

### Keyboard Shortcuts Configuration

Customize shortcuts in `chrome://extensions/shortcuts`

| Action | Default Shortcut |
|--------|-----------------|
| Translate selection | Ctrl+Shift+T |
| Open history | Ctrl+Shift+H |
| Toggle overlay | Ctrl+Shift+O |

---

## Troubleshooting

### Common Issues

#### 1. "Invalid API Key" Error

**Cause:** Incorrect or missing API key

**Solution:**
- Verify your API key in Options
- Ensure the key has Gemini API permissions
- Check for extra spaces when copying
- Generate a new key if needed

#### 2. Translation Not Working

**Cause:** Various possible issues

**Solution:**
- Refresh the webpage
- Check internet connection
- Verify API quota hasn't been exceeded
- Try a different webpage
- Check browser console for errors (F12)

#### 3. Slow Translation Speed

**Cause:** Large content or API latency

**Solution:**
- Enable caching for repeated content
- Reduce batch size in Advanced settings
- Check network connection
- Try during off-peak hours

#### 4. Overlapping Text in Overlay Mode

**Cause:** Complex page layout

**Solution:**
- Try Inline or Side-by-side mode instead
- Adjust overlay position manually
- Report specific page URLs for fixes

#### 5. History Not Saving

**Cause:** Storage limits or permissions

**Solution:**
- Clear some history entries
- Check extension has storage permissions
- Restart browser
- Reinstall extension if persistent

### Browser Console Errors

To debug issues:

1. Press `F12` to open Developer Tools
2. Go to "Console" tab
3. Look for errors with "AI Web Translator"
4. Copy error messages for support

---

## FAQ

### General Questions

**Q: Is this extension free?**  
A: The extension is free, but requires a Google Gemini API key. Google offers free tier usage limits.

**Q: What languages are supported?**  
A: All languages supported by Google Gemini API (100+ languages).

**Q: Does it work offline?**  
A: No, internet connection required for API calls. Cached translations work offline.

**Q: Is my data secure?**  
A: Yes. Text is sent directly to Google API. We don't store your data on external servers.

**Q: Can I translate PDFs?**  
A: Only if the PDF is displayed in a webpage. Native PDF viewer not supported.

### Usage Questions

**Q: How do I translate selected text only?**  
A: Highlight text, right-click, and choose "Translate selection" from context menu.

**Q: Can I translate entire websites automatically?**  
A: Currently, manual activation per page. Auto-translate feature planned for future versions.

**Q: How do I restore original text?**  
A: Refresh the page or use the "Restore" button in overlay mode.

**Q: Can I export my translation history?**  
A: Yes, go to Options → History → Export as CSV/JSON.

### Technical Questions

**Q: Where is my API key stored?**  
A: Encrypted in Chrome's local storage, accessible only by the extension.

**Q: Does it work with other Chromium browsers?**  
A: Yes, compatible with Edge, Brave, Opera, and other Chromium-based browsers.

**Q: Can I contribute to development?**  
A: Yes! Check our GitHub repository for contribution guidelines.

**Q: How do I report bugs?**  
A: Submit issues on our GitHub repository or contact support.

---

## Support & Contact

- **Documentation**: [GitHub Wiki](#)
- **Bug Reports**: [GitHub Issues](#)
- **Feature Requests**: [GitHub Discussions](#)
- **Email Support**: support@aiwebtranslator.example.com

---

## Version History

### v4.0.0 (Current)
- ✅ Complete testing infrastructure
- ✅ Security hardening
- ✅ Performance optimizations
- ✅ Accessibility improvements

### v3.0.0
- Added translation history
- Introduced custom dictionary
- Implemented smart caching

### v2.0.0
- Modular architecture refactor
- Enhanced UI/UX
- Dark mode support

### v1.0.0
- Initial release
- Basic translation functionality

---

*Last Updated: Phase 5 Completion*  
*Version: 4.0.0*
