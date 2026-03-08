/**
 * formatTranscript.js
 * Formats raw transcript data into clean, readable text
 * Supports multiple output formats
 */

/**
 * Format milliseconds to timestamp string (HH:MM:SS or MM:SS)
 * @param {number} ms - Time in milliseconds
 * @returns {string} - Formatted timestamp
 */
export function formatTimestamp(ms) {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

/**
 * Format seconds to human-readable duration
 * @param {number} seconds - Duration in seconds
 * @returns {string} - Human-readable duration
 */
export function formatDuration(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  const parts = [];
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  if (secs > 0 || parts.length === 0) parts.push(`${secs}s`);

  return parts.join(' ');
}

/**
 * Clean and normalize transcript text
 * @param {string} text - Raw transcript text
 * @returns {string} - Cleaned text
 */
export function cleanText(text) {
  if (!text) return '';
  
  return text
    // Remove multiple spaces
    .replace(/\s+/g, ' ')
    // Remove leading/trailing whitespace
    .trim()
    // Fix common transcript artifacts
    .replace(/\[.*?\]/g, '') // Remove [Music], [Applause], etc.
    .replace(/\(.*?\)/g, '') // Remove (inaudible), etc.
    // Normalize quotes
    .replace(/[""]/g, '"')
    .replace(/['']/g, "'")
    // Remove excessive punctuation
    .replace(/\.{3,}/g, '...')
    .replace(/!{2,}/g, '!')
    .replace(/\?{2,}/g, '?');
}

/**
 * Format transcript as plain text with optional timestamps
 * @param {Object} transcriptData - Transcript data from getTranscript
 * @param {Object} options - Formatting options
 * @param {boolean} options.includeTimestamps - Include timestamps (default: true)
 * @param {number} options.timestampInterval - Timestamp every N seconds (default: 30)
 * @returns {string} - Formatted transcript text
 */
export function formatAsText(transcriptData, options = {}) {
  const { 
    includeTimestamps = true, 
    timestampInterval = 30 
  } = options;

  const { metadata, transcript, totalDuration, wordCount } = transcriptData;
  
  let output = '';
  
  // Header
  output += '═'.repeat(60) + '\n';
  output += 'YOUTUBE VIDEO TRANSCRIPT\n';
  output += '═'.repeat(60) + '\n\n';
  
  // Metadata
  output += `Video URL: ${metadata.url}\n`;
  output += `Video ID: ${metadata.videoId}\n`;
  output += `Duration: ${formatDuration(totalDuration)}\n`;
  output += `Word Count: ${wordCount.toLocaleString()}\n`;
  output += `Language: ${metadata.language}\n`;
  output += `Fetched: ${new Date(metadata.fetchedAt).toLocaleString()}\n`;
  output += '\n' + '─'.repeat(60) + '\n';
  output += 'TRANSCRIPT\n';
  output += '─'.repeat(60) + '\n\n';

  // Format transcript
  let lastTimestamp = -timestampInterval;
  let paragraphText = '';

  for (const item of transcript) {
    const currentTime = item.offset / 1000;
    const text = cleanText(item.text);
    
    if (!text) continue;

    // Add timestamp at intervals
    if (includeTimestamps && currentTime - lastTimestamp >= timestampInterval) {
      if (paragraphText) {
        output += paragraphText.trim() + '\n\n';
        paragraphText = '';
      }
      output += `[${formatTimestamp(item.offset)}]\n`;
      lastTimestamp = currentTime;
    }

    paragraphText += text + ' ';
  }

  // Add remaining text
  if (paragraphText.trim()) {
    output += paragraphText.trim() + '\n';
  }

  output += '\n' + '═'.repeat(60) + '\n';
  output += 'END OF TRANSCRIPT\n';
  output += '═'.repeat(60) + '\n';

  return output;
}

/**
 * Format transcript as Markdown
 * @param {Object} transcriptData - Transcript data from getTranscript
 * @param {Object} options - Formatting options
 * @returns {string} - Markdown formatted transcript
 */
export function formatAsMarkdown(transcriptData, options = {}) {
  const { 
    includeTimestamps = true,
    timestampInterval = 60 
  } = options;

  const { metadata, transcript, totalDuration, wordCount } = transcriptData;
  
  let output = '';
  
  // Header
  output += '# YouTube Video Transcript\n\n';
  
  // Metadata table
  output += '## Video Information\n\n';
  output += '| Property | Value |\n';
  output += '|----------|-------|\n';
  output += `| **URL** | [Watch on YouTube](${metadata.url}) |\n`;
  output += `| **Video ID** | \`${metadata.videoId}\` |\n`;
  output += `| **Duration** | ${formatDuration(totalDuration)} |\n`;
  output += `| **Word Count** | ${wordCount.toLocaleString()} |\n`;
  output += `| **Language** | ${metadata.language} |\n`;
  output += `| **Fetched** | ${new Date(metadata.fetchedAt).toLocaleString()} |\n\n`;

  output += '---\n\n';
  output += '## Full Transcript\n\n';

  // Format transcript with timestamps as headers
  let lastTimestamp = -timestampInterval;
  let paragraphText = '';

  for (const item of transcript) {
    const currentTime = item.offset / 1000;
    const text = cleanText(item.text);
    
    if (!text) continue;

    // Add timestamp at intervals
    if (includeTimestamps && currentTime - lastTimestamp >= timestampInterval) {
      if (paragraphText) {
        output += paragraphText.trim() + '\n\n';
        paragraphText = '';
      }
      const timestamp = formatTimestamp(item.offset);
      const youtubeTimestampUrl = `${metadata.url}&t=${Math.floor(item.offset / 1000)}`;
      output += `### [${timestamp}](${youtubeTimestampUrl})\n\n`;
      lastTimestamp = currentTime;
    }

    paragraphText += text + ' ';
  }

  // Add remaining text
  if (paragraphText.trim()) {
    output += paragraphText.trim() + '\n';
  }

  output += '\n---\n\n';
  output += '*Transcript generated by yt-gemini-summarizer*\n';

  return output;
}

/**
 * Format transcript as JSON
 * @param {Object} transcriptData - Transcript data from getTranscript
 * @returns {string} - JSON formatted transcript
 */
export function formatAsJson(transcriptData) {
  const { metadata, transcript, totalDuration, wordCount } = transcriptData;
  
  const formatted = {
    metadata: {
      ...metadata,
      totalDuration,
      wordCount,
    },
    segments: transcript.map(item => ({
      timestamp: formatTimestamp(item.offset),
      offsetMs: item.offset,
      durationMs: item.duration || 0,
      text: cleanText(item.text),
    })),
    fullText: transcript.map(item => cleanText(item.text)).filter(Boolean).join(' '),
  };

  return JSON.stringify(formatted, null, 2);
}

/**
 * Auto-detect and create chapters based on transcript content
 * Uses heuristics to find natural breaks
 * @param {Object} transcriptData - Transcript data
 * @param {number} minChapterLength - Minimum chapter length in seconds
 * @returns {Array} - Array of chapter objects
 */
export function detectChapters(transcriptData, minChapterLength = 60) {
  const { transcript, totalDuration } = transcriptData;
  
  const chapters = [];
  let currentChapter = {
    startTime: 0,
    title: 'Introduction',
    content: '',
  };

  // Keywords that might indicate new sections
  const sectionKeywords = [
    'first', 'second', 'third', 'next', 'finally', 'lastly',
    'step', 'point', 'tip', 'reason', 'example',
    'let\'s talk about', 'moving on', 'now let\'s',
    'in this section', 'chapter', 'part'
  ];

  for (const item of transcript) {
    const text = cleanText(item.text).toLowerCase();
    const currentTime = item.offset / 1000;
    
    // Check if this might be a new section
    const mightBeNewSection = sectionKeywords.some(keyword => 
      text.includes(keyword)
    );

    // Create new chapter if enough time has passed and we detect a section marker
    if (
      mightBeNewSection && 
      currentTime - currentChapter.startTime >= minChapterLength
    ) {
      // Save current chapter
      if (currentChapter.content.trim()) {
        chapters.push({
          ...currentChapter,
          timestamp: formatTimestamp(currentChapter.startTime * 1000),
        });
      }

      // Start new chapter
      currentChapter = {
        startTime: currentTime,
        title: cleanText(item.text).slice(0, 50) + (item.text.length > 50 ? '...' : ''),
        content: '',
      };
    }

    currentChapter.content += cleanText(item.text) + ' ';
  }

  // Add final chapter
  if (currentChapter.content.trim()) {
    chapters.push({
      ...currentChapter,
      timestamp: formatTimestamp(currentChapter.startTime * 1000),
    });
  }

  return chapters;
}

export default {
  formatTimestamp,
  formatDuration,
  cleanText,
  formatAsText,
  formatAsMarkdown,
  formatAsJson,
  detectChapters,
};
