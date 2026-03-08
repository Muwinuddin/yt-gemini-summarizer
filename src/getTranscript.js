/**
 * getTranscript.js
 * Fetches YouTube video transcripts using youtube-transcript-plus
 * Handles all edge cases with friendly error messages
 */

import { YoutubeTranscript } from 'youtube-transcript-plus';

/**
 * Extract video ID from various YouTube URL formats
 * @param {string} input - YouTube URL or video ID
 * @returns {string|null} - Video ID or null if invalid
 */
export function extractVideoId(input) {
  if (!input) return null;
  
  // Already a video ID (11 characters)
  if (/^[a-zA-Z0-9_-]{11}$/.test(input)) {
    return input;
  }

  // Various YouTube URL patterns
  const patterns = [
    // Standard watch URLs
    /(?:youtube\.com\/watch\?v=)([a-zA-Z0-9_-]{11})/,
    // Short URLs
    /(?:youtu\.be\/)([a-zA-Z0-9_-]{11})/,
    // Embed URLs
    /(?:youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
    // Shorts
    /(?:youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
    // Live URLs
    /(?:youtube\.com\/live\/)([a-zA-Z0-9_-]{11})/,
    // Mobile URLs
    /(?:m\.youtube\.com\/watch\?v=)([a-zA-Z0-9_-]{11})/,
    // With additional params
    /[?&]v=([a-zA-Z0-9_-]{11})/,
  ];

  for (const pattern of patterns) {
    const match = input.match(pattern);
    if (match && match[1]) {
      return match[1];
    }
  }

  return null;
}

/**
 * Fetch transcript from YouTube video
 * @param {string} videoIdOrUrl - YouTube video ID or URL
 * @param {Object} options - Configuration options
 * @param {string} options.lang - Preferred language code (default: 'en')
 * @returns {Promise<Object>} - Transcript data with metadata
 */
export async function getTranscript(videoIdOrUrl, options = {}) {
  const { lang = 'en' } = options;
  
  // Extract video ID
  const videoId = extractVideoId(videoIdOrUrl);
  
  if (!videoId) {
    throw new TranscriptError(
      'INVALID_URL',
      'Invalid YouTube URL or video ID. Please provide a valid YouTube link.',
      videoIdOrUrl
    );
  }

  try {
    // Fetch transcript with youtube-transcript-plus
    const transcriptItems = await YoutubeTranscript.fetchTranscript(videoId, {
      lang,
    });

    if (!transcriptItems || transcriptItems.length === 0) {
      throw new TranscriptError(
        'NO_TRANSCRIPT',
        'No transcript found for this video. It may not have captions available.',
        videoId
      );
    }

    // Extract video metadata from URL (best effort)
    const metadata = {
      videoId,
      url: `https://www.youtube.com/watch?v=${videoId}`,
      shortUrl: `https://youtu.be/${videoId}`,
      language: lang,
      fetchedAt: new Date().toISOString(),
    };

    return {
      metadata,
      transcript: transcriptItems,
      totalDuration: calculateTotalDuration(transcriptItems),
      wordCount: calculateWordCount(transcriptItems),
    };

  } catch (error) {
    // Handle specific youtube-transcript-plus errors
    if (error instanceof TranscriptError) {
      throw error;
    }

    const errorMessage = error.message?.toLowerCase() || '';
    
    if (errorMessage.includes('disabled') || errorMessage.includes('caption')) {
      throw new TranscriptError(
        'CAPTIONS_DISABLED',
        'Captions are disabled for this video by the uploader.',
        videoId
      );
    }
    
    if (errorMessage.includes('private')) {
      throw new TranscriptError(
        'PRIVATE_VIDEO',
        'This video is private. Only public videos can be transcribed.',
        videoId
      );
    }
    
    if (errorMessage.includes('age') || errorMessage.includes('restricted')) {
      throw new TranscriptError(
        'AGE_RESTRICTED',
        'This video is age-restricted and cannot be accessed without authentication.',
        videoId
      );
    }
    
    if (errorMessage.includes('live') || errorMessage.includes('streaming')) {
      throw new TranscriptError(
        'LIVE_STREAM',
        'Live streams do not have transcripts available. Try again after the stream ends.',
        videoId
      );
    }
    
    if (errorMessage.includes('not found') || errorMessage.includes('unavailable')) {
      throw new TranscriptError(
        'VIDEO_NOT_FOUND',
        'Video not found. It may have been deleted or the URL is incorrect.',
        videoId
      );
    }

    if (errorMessage.includes('network') || errorMessage.includes('fetch')) {
      throw new TranscriptError(
        'NETWORK_ERROR',
        'Network error while fetching transcript. Please check your internet connection.',
        videoId
      );
    }

    // Generic error fallback
    throw new TranscriptError(
      'UNKNOWN_ERROR',
      `Failed to fetch transcript: ${error.message}`,
      videoId
    );
  }
}

/**
 * Calculate total duration from transcript items
 * @param {Array} items - Transcript items
 * @returns {number} - Total duration in seconds
 */
function calculateTotalDuration(items) {
  if (!items || items.length === 0) return 0;
  const lastItem = items[items.length - 1];
  return Math.round((lastItem.offset + (lastItem.duration || 0)) / 1000);
}

/**
 * Calculate total word count
 * @param {Array} items - Transcript items
 * @returns {number} - Total word count
 */
function calculateWordCount(items) {
  if (!items || items.length === 0) return 0;
  return items.reduce((count, item) => {
    return count + (item.text?.split(/\s+/).filter(Boolean).length || 0);
  }, 0);
}

/**
 * Custom error class for transcript errors
 */
export class TranscriptError extends Error {
  constructor(code, message, videoId) {
    super(message);
    this.name = 'TranscriptError';
    this.code = code;
    this.videoId = videoId;
  }
}

export default {
  getTranscript,
  extractVideoId,
  TranscriptError,
};
