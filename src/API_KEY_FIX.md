# API Key Fix - Troubleshooting Guide

## Problem
You're getting "API key not valid" error even though you have a valid key.

## Solution Applied

We've fixed the issue by:

1. **Updated Service Worker** (`service_worker.js`):
   - Added `translatePage` message handler
   - Validates API key format before sending to content script
   - Passes API key directly to content script

2. **Updated Content Script** (`content.js`):
   - Modified `translatePage()` function to accept optional `apiKey` parameter
   - Uses provided API key or falls back to fetching from service worker

3. **Enhanced Options Page** (`options.js`):
   - Added API key length validation (minimum 20 characters)
   - Better error messages
   - Clears input after saving for security

## Steps to Fix Your Issue

### 1. Reload the Extension
1. Go to `chrome://extensions/`
2. Find "AI Web Translator"
3. Click the **reload icon** (🔄) next to it

### 2. Re-enter Your API Key
1. Right-click the extension icon → **Options**
2. Enter your Gemini API key again
3. Click **Save**
4. You should see: "Settings saved successfully! Reload the extension to apply changes."

### 3. Verify API Key Format
Your Gemini API key should:
- Be at least 20 characters long
- Start with `AIza` (typical Google API key format)
- Contain letters, numbers, and possibly hyphens/underscores
- Example format: `AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXX`

### 4. Check API Key Permissions
Make sure your API key has:
- ✅ Gemini API enabled
- ✅ No restrictions blocking Chrome extensions
- ✅ Sufficient quota remaining

## Testing

1. Navigate to any webpage (e.g., wikipedia.org)
2. Click the extension icon
3. Select a language
4. Click "Translate"
5. Check the status message

## Common Issues

### "Invalid API key format"
- Your key is too short (< 20 characters)
- Double-check you copied the entire key
- Make sure there are no extra spaces

### "API key not found"
- You haven't saved the key in Options
- Storage might be corrupted - try clearing and re-saving

### "Permission denied" or "API not enabled"
- Go to [Google Cloud Console](https://console.cloud.google.com/)
- Enable the Gemini API for your project
- Check your API key restrictions

### Still Not Working?

1. **Open Developer Tools**:
   - Right-click the extension icon → "Inspect popup"
   - Or go to `chrome://extensions/` → "Service Worker" → "Inspect"

2. **Check Console Logs**:
   - Look for error messages
   - Share them for further debugging

3. **Try a Test Request**:
   ```bash
   curl "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-lite:generateContent?key=YOUR_API_KEY" \
     -H 'Content-Type: application/json' \
     -d '{"contents":[{"parts":[{"text":"Hello"}]}]}'
   ```

## Quick Checklist

- [ ] Extension reloaded after code changes
- [ ] API key entered in Options page
- [ ] API key is at least 20 characters
- [ ] API key starts with "AIza" (typical format)
- [ ] Gemini API is enabled in Google Cloud
- [ ] No console errors in DevTools

## Contact

If issues persist, check the browser console for detailed error messages.
