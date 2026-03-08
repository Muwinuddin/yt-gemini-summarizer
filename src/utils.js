/**
 * utils.js
 * Shared utility functions for yt-gemini-summarizer
 */

/**
 * Sleep for specified milliseconds
 * @param {number} ms - Milliseconds to sleep
 * @returns {Promise<void>}
 */
export function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Retry a function with exponential backoff
 * @param {Function} fn - Async function to retry
 * @param {Object} options - Retry options
 * @returns {Promise<any>}
 */
export async function retry(fn, options = {}) {
  const { maxRetries = 3, delay = 1000, backoff = 2 } = options;
  
  let lastError;
  
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      
      if (attempt < maxRetries - 1) {
        await sleep(delay * Math.pow(backoff, attempt));
      }
    }
  }
  
  throw lastError;
}

/**
 * Truncate text to specified length with ellipsis
 * @param {string} text - Text to truncate
 * @param {number} maxLength - Maximum length
 * @returns {string}
 */
export function truncate(text, maxLength = 100) {
  if (!text || text.length <= maxLength) return text;
  return text.slice(0, maxLength - 3) + '...';
}

/**
 * Sanitize filename by removing invalid characters
 * @param {string} filename - Filename to sanitize
 * @returns {string}
 */
export function sanitizeFilename(filename) {
  return filename
    .replace(/[<>:"/\\|?*]/g, '')
    .replace(/\s+/g, '-')
    .toLowerCase()
    .slice(0, 200);
}

/**
 * Parse time string to seconds
 * @param {string} timeStr - Time string like "1:30" or "1:30:00"
 * @returns {number} - Seconds
 */
export function parseTimeToSeconds(timeStr) {
  const parts = timeStr.split(':').map(Number);
  
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  
  return parts[0] || 0;
}

/**
 * Format number with commas
 * @param {number} num - Number to format
 * @returns {string}
 */
export function formatNumber(num) {
  return num.toLocaleString();
}

/**
 * Check if a string is a valid YouTube video ID
 * @param {string} str - String to check
 * @returns {boolean}
 */
export function isValidVideoId(str) {
  return /^[a-zA-Z0-9_-]{11}$/.test(str);
}

/**
 * Extract hashtags from text
 * @param {string} text - Text to search
 * @returns {string[]}
 */
export function extractHashtags(text) {
  const matches = text.match(/#[a-zA-Z0-9_]+/g);
  return matches ? [...new Set(matches)] : [];
}

/**
 * Detect language from text (basic heuristic)
 * @param {string} text - Text to analyze
 * @returns {string} - ISO language code
 */
export function detectLanguage(text) {
  // Basic detection based on character sets
  if (/[\u3040-\u309F\u30A0-\u30FF]/.test(text)) return 'ja';
  if (/[\u4E00-\u9FFF]/.test(text)) return 'zh';
  if (/[\uAC00-\uD7AF]/.test(text)) return 'ko';
  if (/[\u0400-\u04FF]/.test(text)) return 'ru';
  if (/[\u0600-\u06FF]/.test(text)) return 'ar';
  if (/[\u0900-\u097F]/.test(text)) return 'hi';
  
  return 'en';
}

/**
 * Create a progress bar string
 * @param {number} current - Current value
 * @param {number} total - Total value
 * @param {number} width - Bar width in characters
 * @returns {string}
 */
export function progressBar(current, total, width = 20) {
  const percent = Math.min(current / total, 1);
  const filled = Math.round(width * percent);
  const empty = width - filled;
  
  return `[${'█'.repeat(filled)}${'░'.repeat(empty)}] ${Math.round(percent * 100)}%`;
}

export default {
  sleep,
  retry,
  truncate,
  sanitizeFilename,
  parseTimeToSeconds,
  formatNumber,
  isValidVideoId,
  extractHashtags,
  detectLanguage,
  progressBar,
};
