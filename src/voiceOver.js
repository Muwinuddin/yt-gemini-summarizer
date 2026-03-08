/**
 * voiceOver.js
 * Generate voice-over audio from text summaries using Coqui TTS
 * Coqui TTS is a Python-based text-to-speech engine
 */

import { spawn } from 'child_process';
import fs from 'fs-extra';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Voice configuration options
export const VOICE_CONFIGS = {
  default: {
    model: 'tts_models/en/ljspeech/tacotron2-DDC',
    description: 'Clear female voice (LJSpeech)',
  },
  male: {
    model: 'tts_models/en/ljspeech/glow-tts',
    description: 'Natural male voice',
  },
  fast: {
    model: 'tts_models/en/ljspeech/speedy-speech',
    description: 'Fast synthesis, good quality',
  },
  multilingual: {
    model: 'tts_models/multilingual/multi-dataset/your_tts',
    description: 'Supports multiple languages',
  },
  expressive: {
    model: 'tts_models/en/vctk/vits',
    description: 'Expressive multi-speaker model',
  },
};

/**
 * Check if Coqui TTS is installed
 * @returns {Promise<boolean>}
 */
export async function isCoquiInstalled() {
  return new Promise((resolve) => {
    const proc = spawn('python3', ['-c', 'import TTS; print(TTS.__version__)']);
    
    proc.on('close', (code) => {
      resolve(code === 0);
    });
    
    proc.on('error', () => {
      resolve(false);
    });
  });
}

/**
 * Get installation instructions for Coqui TTS
 * @returns {string}
 */
export function getInstallInstructions() {
  return `
╔═══════════════════════════════════════════════════════════════╗
║  🎤 Coqui TTS Installation Required                          ║
╚═══════════════════════════════════════════════════════════════╝

Coqui TTS is a Python-based text-to-speech engine.
Install it with:

  pip install TTS

Or with conda:

  conda install -c conda-forge coqui-tts

After installation, run your command again with --voice flag.

📚 More info: https://github.com/coqui-ai/TTS
`;
}

/**
 * Generate voice-over audio from text
 * @param {string} text - Text to convert to speech
 * @param {string} outputPath - Path to save the audio file
 * @param {Object} options - Voice generation options
 * @returns {Promise<Object>} - Result with file path and duration
 */
export async function generateVoiceOver(text, outputPath, options = {}) {
  const {
    voice = 'default',
    speed = 1.0,
    language = 'en',
  } = options;

  // Get voice configuration
  const voiceConfig = VOICE_CONFIGS[voice] || VOICE_CONFIGS.default;
  
  // Ensure output directory exists
  await fs.ensureDir(path.dirname(outputPath));

  // Clean text for TTS (remove markdown, special chars)
  const cleanedText = cleanTextForTTS(text);
  
  // Create a temporary text file for long content
  const tempTextFile = path.join(path.dirname(outputPath), '.temp_tts_input.txt');
  await fs.writeFile(tempTextFile, cleanedText, 'utf-8');

  return new Promise((resolve, reject) => {
    // Build the Python command for Coqui TTS
    const pythonScript = `
import sys
from TTS.api import TTS

try:
    # Initialize TTS with the specified model
    tts = TTS(model_name="${voiceConfig.model}", progress_bar=False)
    
    # Read text from file
    with open("${tempTextFile.replace(/\\/g, '\\\\')}", 'r', encoding='utf-8') as f:
        text = f.read()
    
    # Generate audio
    tts.tts_to_file(
        text=text,
        file_path="${outputPath.replace(/\\/g, '\\\\')}",
        speed=${speed}
    )
    
    print("SUCCESS")
except Exception as e:
    print(f"ERROR: {e}", file=sys.stderr)
    sys.exit(1)
`;

    const proc = spawn('python3', ['-c', pythonScript], {
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';

    proc.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    proc.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    proc.on('close', async (code) => {
      // Clean up temp file
      await fs.remove(tempTextFile).catch(() => {});

      if (code === 0 && stdout.includes('SUCCESS')) {
        // Get file info
        const stats = await fs.stat(outputPath).catch(() => null);
        
        resolve({
          success: true,
          outputPath,
          fileSize: stats ? stats.size : 0,
          voice: voiceConfig.description,
          model: voiceConfig.model,
        });
      } else {
        reject(new VoiceOverError(
          'TTS_FAILED',
          `Voice generation failed: ${stderr || 'Unknown error'}`,
          outputPath
        ));
      }
    });

    proc.on('error', (error) => {
      fs.remove(tempTextFile).catch(() => {});
      reject(new VoiceOverError(
        'PROCESS_ERROR',
        `Failed to run Coqui TTS: ${error.message}`,
        outputPath
      ));
    });
  });
}

/**
 * Generate voice-over for a summary file
 * @param {string} summaryPath - Path to the summary markdown file
 * @param {string} outputDir - Directory to save audio
 * @param {Object} options - Voice options
 * @returns {Promise<Object>}
 */
export async function generateSummaryVoiceOver(summaryPath, outputDir, options = {}) {
  // Read the summary file
  const summaryContent = await fs.readFile(summaryPath, 'utf-8');
  
  // Extract the text content for TTS
  const textContent = extractTextFromMarkdown(summaryContent);
  
  // Generate output filename
  const baseName = path.basename(summaryPath, path.extname(summaryPath));
  const outputPath = path.join(outputDir, `${baseName}-voiceover.wav`);
  
  return generateVoiceOver(textContent, outputPath, options);
}

/**
 * Clean text for TTS processing
 * @param {string} text - Raw text
 * @returns {string} - Cleaned text
 */
export function cleanTextForTTS(text) {
  return text
    // Remove markdown headers but keep text
    .replace(/^#{1,6}\s+/gm, '')
    // Remove markdown bold/italic
    .replace(/\*{1,2}([^*]+)\*{1,2}/g, '$1')
    .replace(/_{1,2}([^_]+)_{1,2}/g, '$1')
    // Remove markdown links, keep text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    // Remove inline code
    .replace(/`([^`]+)`/g, '$1')
    // Remove code blocks
    .replace(/```[\s\S]*?```/g, '')
    // Remove HTML tags
    .replace(/<[^>]+>/g, '')
    // Remove horizontal rules
    .replace(/^[-*_]{3,}$/gm, '')
    // Remove table formatting
    .replace(/\|/g, ',')
    .replace(/^[-:|\s]+$/gm, '')
    // Remove emoji (optional - some TTS can handle them)
    .replace(/[\u{1F600}-\u{1F64F}]|[\u{1F300}-\u{1F5FF}]|[\u{1F680}-\u{1F6FF}]|[\u{1F1E0}-\u{1F1FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu, '')
    // Remove bullet points
    .replace(/^[\s]*[-*+]\s+/gm, '')
    .replace(/^[\s]*\d+\.\s+/gm, '')
    // Remove checkbox syntax
    .replace(/\[[ x]\]/gi, '')
    // Normalize whitespace
    .replace(/\n{3,}/g, '\n\n')
    .replace(/\s+/g, ' ')
    // Clean up quotes
    .replace(/[""]/g, '"')
    .replace(/['']/g, "'")
    // Remove any remaining special characters that might cause issues
    .replace(/[─═│┌┐└┘├┤┬┴┼]/g, '')
    .trim();
}

/**
 * Extract readable text from markdown for voice narration
 * Extracts key sections in a natural reading order
 * @param {string} markdown - Markdown content
 * @returns {string} - Plain text optimized for TTS
 */
export function extractTextFromMarkdown(markdown) {
  const sections = [];
  
  // Add intro
  sections.push('Here is the video summary.');
  
  // Extract title/one-liner if present
  const titleMatch = markdown.match(/^# .+\n\n> \*\*(.+)\*\*/m);
  if (titleMatch) {
    sections.push(cleanTextForTTS(titleMatch[1]));
  }
  
  // Extract TL;DR - most important
  const tldrMatch = markdown.match(/##\s*(?:🎯\s*)?TL;?DR\s*\n([\s\S]*?)(?=\n##|\n---|\n\*|$)/i);
  if (tldrMatch) {
    sections.push('In summary: ' + cleanTextForTTS(tldrMatch[1]));
  }
  
  // Extract Key Takeaways
  const takeawaysMatch = markdown.match(/##\s*(?:📋\s*)?Key Takeaways?\s*\n([\s\S]*?)(?=\n##|\n---|\n\*|$)/i);
  if (takeawaysMatch) {
    sections.push('The key takeaways are: ' + cleanTextForTTS(takeawaysMatch[1]));
  }
  
  // Extract Notable Quotes
  const quotesMatch = markdown.match(/##\s*(?:💬\s*)?Notable Quotes?\s*\n([\s\S]*?)(?=\n##|\n---|\n\*|$)/i);
  if (quotesMatch) {
    const quotes = cleanTextForTTS(quotesMatch[1]);
    if (quotes.length > 20) {
      sections.push('Some notable quotes: ' + quotes);
    }
  }
  
  // Extract Action Items
  const actionsMatch = markdown.match(/##\s*(?:✅\s*)?Action Items?\s*\n([\s\S]*?)(?=\n##|\n---|\n\*|$)/i);
  if (actionsMatch) {
    const actions = cleanTextForTTS(actionsMatch[1]);
    if (actions.length > 20) {
      sections.push('Action items to consider: ' + actions);
    }
  }
  
  // Extract Resources if present
  const resourcesMatch = markdown.match(/##\s*(?:🔗\s*)?Resources?\s*(?:Mentioned)?\s*\n([\s\S]*?)(?=\n##|\n---|\n\*|$)/i);
  if (resourcesMatch) {
    const resources = cleanTextForTTS(resourcesMatch[1]);
    if (resources.length > 20) {
      sections.push('Resources mentioned: ' + resources);
    }
  }
  
  // Add conclusion
  sections.push('That concludes the summary.');
  
  // If no sections found (different format), clean the whole content
  if (sections.length <= 2) {
    return 'Here is the summary. ' + cleanTextForTTS(markdown) + ' That concludes the summary.';
  }
  
  return sections.join(' ');
}

/**
 * List available Coqui TTS models
 * @returns {Promise<string[]>}
 */
export async function listAvailableModels() {
  return new Promise((resolve, reject) => {
    const proc = spawn('python3', ['-c', `
from TTS.api import TTS
models = TTS.list_models()
for model in models:
    print(model)
`]);

    let stdout = '';
    
    proc.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    proc.on('close', (code) => {
      if (code === 0) {
        resolve(stdout.split('\n').filter(Boolean));
      } else {
        reject(new Error('Failed to list models'));
      }
    });

    proc.on('error', () => {
      reject(new Error('Coqui TTS not installed'));
    });
  });
}

/**
 * Custom error class for voice-over errors
 */
export class VoiceOverError extends Error {
  constructor(code, message, outputPath) {
    super(message);
    this.name = 'VoiceOverError';
    this.code = code;
    this.outputPath = outputPath;
  }
}

export default {
  generateVoiceOver,
  generateSummaryVoiceOver,
  isCoquiInstalled,
  getInstallInstructions,
  listAvailableModels,
  cleanTextForTTS,
  extractTextFromMarkdown,
  VOICE_CONFIGS,
  VoiceOverError,
};
