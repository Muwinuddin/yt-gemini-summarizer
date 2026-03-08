#!/usr/bin/env node

/**
 * ytsum.js - YouTube Transcript Summarizer CLI
 * A beautiful CLI tool that fetches YouTube transcripts and prepares them for Gemini AI
 * 
 * Usage:
 *   node ytsum.js https://youtu.be/VIDEO_ID
 *   node ytsum.js --summary https://youtu.be/VIDEO_ID
 */

import { program } from 'commander';
import chalk from 'chalk';
import ora from 'ora';
import fs from 'fs-extra';
import path from 'path';
import { fileURLToPath } from 'url';

import { getTranscript, extractVideoId, TranscriptError } from './src/getTranscript.js';
import { formatAsText, formatAsMarkdown, formatDuration } from './src/formatTranscript.js';
import { generateSummaryPrompt, PREMIUM_SUMMARY_TEMPLATE } from './src/summaryPrompt.js';
import { 
  generateVoiceOver, 
  generateSummaryVoiceOver,
  isCoquiInstalled, 
  getInstallInstructions,
  cleanTextForTTS,
  extractTextFromMarkdown,
  VOICE_CONFIGS,
  VoiceOverError 
} from './src/voiceOver.js';

// Get current directory for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Output directories
const OUTPUT_DIR = path.join(__dirname, 'output');
const TRANSCRIPTS_DIR = path.join(__dirname, 'transcripts');

// Beautiful banner
const BANNER = `
${chalk.cyan('╔═══════════════════════════════════════════════════════════╗')}
${chalk.cyan('║')}  ${chalk.bold.white('📺 YouTube Summarizer')} ${chalk.dim('- Powered by Gemini AI')}          ${chalk.cyan('║')}
${chalk.cyan('╚═══════════════════════════════════════════════════════════╝')}
`;

// Configure CLI
program
  .name('ytsum')
  .description('Fetch YouTube transcripts and generate AI summaries with Gemini CLI')
  .version('1.0.0')
  .argument('[url]', 'YouTube video URL or video ID')
  .option('-s, --summary', 'Generate a summary prompt (requires Gemini CLI)')
  .option('-f, --format <type>', 'Output format: text, markdown, json', 'text')
  .option('-l, --lang <code>', 'Transcript language code', 'en')
  .option('-o, --output <path>', 'Custom output directory')
  .option('-q, --quiet', 'Minimal output')
  .option('--no-timestamps', 'Exclude timestamps from output')
  .option('-v, --voice', 'Generate voice-over audio from transcript using Coqui TTS')
  .option('--voice-summary <file>', 'Generate voice-over from a summary file (MD)')
  .option('--voice-model <model>', 'Voice model: default, male, fast, multilingual, expressive', 'default')
  .option('--voice-speed <speed>', 'Voice speed multiplier (0.5-2.0)', '1.0')
  .action(async (url, options) => {
    await main(url, options);
  });

program.parse();

/**
 * Main CLI function
 */
async function main(url, options) {
  // Show banner unless quiet mode
  if (!options.quiet) {
    console.log(BANNER);
  }

  // Handle voice-summary standalone mode (no URL needed)
  if (options.voiceSummary && !url) {
    await generateVoiceFromSummaryFile(options);
    return;
  }

  // Validate input
  if (!url) {
    console.log(chalk.yellow('\n📎 Usage Examples:\n'));
    console.log(chalk.dim('  Fetch transcript:'));
    console.log(chalk.white('  $ node ytsum.js https://youtu.be/dQw4w9WgXcQ\n'));
    console.log(chalk.dim('  With summary prompt:'));
    console.log(chalk.white('  $ node ytsum.js --summary https://youtu.be/dQw4w9WgXcQ\n'));
    console.log(chalk.dim('  With voice-over from transcript:'));
    console.log(chalk.white('  $ node ytsum.js --voice https://youtu.be/dQw4w9WgXcQ\n'));
    console.log(chalk.dim('  Voice-over from existing summary file:'));
    console.log(chalk.white('  $ node ytsum.js --voice-summary output/summary-VIDEO_ID.md\n'));
    console.log(chalk.dim('  Or use directly in Gemini CLI:'));
    console.log(chalk.white('  $ /ytsum https://youtu.be/dQw4w9WgXcQ\n'));
    program.help();
    return;
  }

  const videoId = extractVideoId(url);
  
  if (!videoId) {
    console.log(chalk.red('\n❌ Invalid YouTube URL or video ID'));
    console.log(chalk.dim('   Supported formats:'));
    console.log(chalk.dim('   • https://www.youtube.com/watch?v=VIDEO_ID'));
    console.log(chalk.dim('   • https://youtu.be/VIDEO_ID'));
    console.log(chalk.dim('   • VIDEO_ID (11 characters)'));
    process.exit(1);
  }

  // Start spinner
  const spinner = ora({
    text: chalk.cyan('Fetching transcript...'),
    spinner: 'dots12',
  }).start();

  try {
    // Ensure output directories exist
    await fs.ensureDir(options.output || OUTPUT_DIR);
    await fs.ensureDir(TRANSCRIPTS_DIR);

    // Fetch transcript
    spinner.text = chalk.cyan(`Fetching transcript for video ${chalk.bold(videoId)}...`);
    const transcriptData = await getTranscript(url, { lang: options.lang });

    spinner.text = chalk.cyan('Processing transcript...');

    // Format transcript based on option
    let formattedTranscript;
    let fileExtension;

    switch (options.format) {
      case 'markdown':
      case 'md':
        formattedTranscript = formatAsMarkdown(transcriptData, {
          includeTimestamps: options.timestamps,
        });
        fileExtension = 'md';
        break;
      case 'json':
        formattedTranscript = JSON.stringify(transcriptData, null, 2);
        fileExtension = 'json';
        break;
      default:
        formattedTranscript = formatAsText(transcriptData, {
          includeTimestamps: options.timestamps,
        });
        fileExtension = 'txt';
    }

    // Save transcript file
    const transcriptPath = path.join(TRANSCRIPTS_DIR, `transcript-${videoId}.${fileExtension}`);
    await fs.writeFile(transcriptPath, formattedTranscript, 'utf-8');

    // Also save to output directory for easy access
    const outputPath = path.join(options.output || OUTPUT_DIR, `transcript-${videoId}.txt`);
    await fs.writeFile(outputPath, formatAsText(transcriptData), 'utf-8');

    spinner.succeed(chalk.green('Transcript fetched successfully!'));

    // Display summary
    console.log('\n' + chalk.cyan('─'.repeat(60)));
    console.log(chalk.bold('\n📊 Video Stats:\n'));
    console.log(`   ${chalk.dim('Video ID:')}    ${chalk.white(videoId)}`);
    console.log(`   ${chalk.dim('Duration:')}    ${chalk.white(formatDuration(transcriptData.totalDuration))}`);
    console.log(`   ${chalk.dim('Words:')}       ${chalk.white(transcriptData.wordCount.toLocaleString())}`);
    console.log(`   ${chalk.dim('Language:')}    ${chalk.white(transcriptData.metadata.language)}`);
    
    console.log(chalk.bold('\n📁 Files Saved:\n'));
    console.log(`   ${chalk.dim('Transcript:')}  ${chalk.green(path.relative(__dirname, transcriptPath))}`);
    console.log(`   ${chalk.dim('Output:')}      ${chalk.green(path.relative(__dirname, outputPath))}`);

    // Generate summary if requested
    if (options.summary) {
      spinner.start(chalk.cyan('Generating summary prompt...'));
      
      const summaryPrompt = generateSummaryPrompt(transcriptData);
      const fullPrompt = summaryPrompt + formattedTranscript;
      
      const summaryPromptPath = path.join(options.output || OUTPUT_DIR, `summary-prompt-${videoId}.md`);
      await fs.writeFile(summaryPromptPath, fullPrompt, 'utf-8');
      
      spinner.succeed(chalk.green('Summary prompt generated!'));
      
      console.log(`   ${chalk.dim('Prompt:')}      ${chalk.green(path.relative(__dirname, summaryPromptPath))}`);
    }

    // Generate voice-over if requested
    if (options.voice) {
      spinner.start(chalk.cyan('Checking Coqui TTS installation...'));
      
      const coquiInstalled = await isCoquiInstalled();
      
      if (!coquiInstalled) {
        spinner.warn(chalk.yellow('Coqui TTS not found'));
        console.log(getInstallInstructions());
      } else {
        spinner.text = chalk.cyan('Generating voice-over audio with Coqui TTS...');
        
        try {
          // Prepare text for TTS
          const ttsText = createVoiceOverScript(transcriptData);
          const voiceOutputPath = path.join(options.output || OUTPUT_DIR, `voiceover-${videoId}.wav`);
          
          const voiceResult = await generateVoiceOver(ttsText, voiceOutputPath, {
            voice: options.voiceModel,
            speed: parseFloat(options.voiceSpeed) || 1.0,
            language: options.lang,
          });
          
          spinner.succeed(chalk.green('Voice-over generated!'));
          
          console.log(`   ${chalk.dim('Audio:')}       ${chalk.green(path.relative(__dirname, voiceResult.outputPath))}`);
          console.log(`   ${chalk.dim('Voice:')}       ${chalk.white(voiceResult.voice)}`);
          console.log(`   ${chalk.dim('Size:')}        ${chalk.white(formatFileSize(voiceResult.fileSize))}`);
        } catch (voiceError) {
          spinner.fail(chalk.red('Voice-over generation failed'));
          console.log(chalk.dim(`   Error: ${voiceError.message}`));
        }
      }
    }

    // Instructions for next steps
    console.log('\n' + chalk.cyan('─'.repeat(60)));
    console.log(chalk.bold('\n🚀 Next Steps:\n'));
    
    console.log(chalk.white('   Option 1: Use Gemini CLI slash command'));
    console.log(chalk.dim('   Open Gemini CLI and type:'));
    console.log(chalk.yellow(`   /ytsum ${url}\n`));
    
    console.log(chalk.white('   Option 2: Manual prompt'));
    console.log(chalk.dim('   Open Gemini CLI and paste the transcript with a summary request\n'));

    console.log(chalk.white('   Option 3: Read the saved transcript'));
    console.log(chalk.dim('   Ask Gemini to read and summarize:'));
    console.log(chalk.yellow(`   @${path.relative(__dirname, outputPath)}\n`));

    console.log(chalk.cyan('─'.repeat(60)));
    console.log(chalk.dim('\n✨ Tip: Use /ytsum in Gemini CLI for instant summaries!\n'));

  } catch (error) {
    spinner.fail(chalk.red('Failed to fetch transcript'));
    
    if (error instanceof TranscriptError) {
      console.log('\n' + getErrorDisplay(error));
    } else {
      console.log(chalk.red(`\n❌ Error: ${error.message}`));
      if (!options.quiet) {
        console.log(chalk.dim('\nStack trace:'));
        console.log(chalk.dim(error.stack));
      }
    }
    
    process.exit(1);
  }
}

/**
 * Get formatted error display based on error type
 */
function getErrorDisplay(error) {
  const errorMessages = {
    INVALID_URL: {
      icon: '🔗',
      title: 'Invalid URL',
      suggestion: 'Check the URL format and try again.',
    },
    NO_TRANSCRIPT: {
      icon: '📝',
      title: 'No Transcript Available',
      suggestion: 'This video doesn\'t have captions. Try a different video.',
    },
    CAPTIONS_DISABLED: {
      icon: '🚫',
      title: 'Captions Disabled',
      suggestion: 'The uploader has disabled captions for this video.',
    },
    PRIVATE_VIDEO: {
      icon: '🔒',
      title: 'Private Video',
      suggestion: 'This video is private and cannot be accessed.',
    },
    AGE_RESTRICTED: {
      icon: '🔞',
      title: 'Age Restricted',
      suggestion: 'Age-restricted videos require authentication.',
    },
    LIVE_STREAM: {
      icon: '🔴',
      title: 'Live Stream',
      suggestion: 'Wait for the stream to end and try again.',
    },
    VIDEO_NOT_FOUND: {
      icon: '❓',
      title: 'Video Not Found',
      suggestion: 'The video may have been deleted or the ID is incorrect.',
    },
    NETWORK_ERROR: {
      icon: '🌐',
      title: 'Network Error',
      suggestion: 'Check your internet connection and try again.',
    },
    UNKNOWN_ERROR: {
      icon: '⚠️',
      title: 'Unknown Error',
      suggestion: 'An unexpected error occurred. Please try again.',
    },
  };

  const errorInfo = errorMessages[error.code] || errorMessages.UNKNOWN_ERROR;

  return `
${chalk.red(`${errorInfo.icon} ${errorInfo.title}`)}

${chalk.dim('Video ID:')} ${error.videoId || 'Unknown'}
${chalk.dim('Details:')} ${error.message}

${chalk.yellow('💡 Suggestion:')} ${errorInfo.suggestion}
`;
}

/**
 * Create a voice-over script from transcript data
 * Optimized for natural TTS reading
 */
function createVoiceOverScript(transcriptData) {
  const { metadata, transcript, totalDuration, wordCount } = transcriptData;
  
  // Build a natural script for voice-over
  const parts = [];
  
  // Introduction
  parts.push(`Here's a summary of the YouTube video.`);
  parts.push(`The video is ${formatDuration(totalDuration)} long with approximately ${wordCount} words.`);
  parts.push('');
  
  // Main content - condense transcript into key segments
  const fullText = transcript
    .map(item => item.text)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
  
  // For TTS, we want a condensed version (first 2000 chars or so)
  const condensedText = fullText.length > 2000 
    ? fullText.slice(0, 2000) + '...'
    : fullText;
  
  parts.push('Here is the main content:');
  parts.push(condensedText);
  
  return parts.join(' ');
}

/**
 * Format file size in human-readable format
 */
function formatFileSize(bytes) {
  if (bytes === 0) return '0 B';
  
  const units = ['B', 'KB', 'MB', 'GB'];
  const k = 1024;
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + units[i];
}

/**
 * Generate voice-over from an existing summary file
 * This is the main feature for summary narration
 */
async function generateVoiceFromSummaryFile(options) {
  const summaryPath = options.voiceSummary;
  
  // Validate file exists
  if (!await fs.pathExists(summaryPath)) {
    console.log(chalk.red(`\n❌ Summary file not found: ${summaryPath}`));
    console.log(chalk.dim('\nMake sure the file exists. Available summaries:'));
    
    const outputDir = path.join(__dirname, 'output');
    if (await fs.pathExists(outputDir)) {
      const files = await fs.readdir(outputDir);
      const summaries = files.filter(f => f.startsWith('summary-') && f.endsWith('.md'));
      if (summaries.length > 0) {
        summaries.forEach(f => console.log(chalk.dim(`  • output/${f}`)));
      } else {
        console.log(chalk.dim('  No summary files found. Run /ytsum first to generate summaries.'));
      }
    }
    process.exit(1);
  }

  const spinner = ora({
    text: chalk.cyan('Checking Coqui TTS installation...'),
    spinner: 'dots12',
  }).start();

  // Check if Coqui is installed
  const coquiInstalled = await isCoquiInstalled();
  
  if (!coquiInstalled) {
    spinner.warn(chalk.yellow('Coqui TTS not found'));
    console.log(getInstallInstructions());
    process.exit(1);
  }

  spinner.text = chalk.cyan('Reading summary file...');
  
  try {
    // Read the summary file
    const summaryContent = await fs.readFile(summaryPath, 'utf-8');
    
    // Extract clean text for TTS
    const ttsText = extractTextFromMarkdown(summaryContent);
    
    if (!ttsText || ttsText.length < 10) {
      spinner.fail(chalk.red('Summary file appears to be empty or invalid'));
      process.exit(1);
    }

    spinner.text = chalk.cyan(`Generating voice-over (${ttsText.length} characters)...`);
    
    // Generate output path
    const baseName = path.basename(summaryPath, '.md');
    const outputDir = options.output || path.join(__dirname, 'output');
    const voiceOutputPath = path.join(outputDir, `${baseName}-voice.wav`);
    
    await fs.ensureDir(outputDir);
    
    // Generate voice-over
    const voiceResult = await generateVoiceOver(ttsText, voiceOutputPath, {
      voice: options.voiceModel || 'default',
      speed: parseFloat(options.voiceSpeed) || 1.0,
    });
    
    spinner.succeed(chalk.green('Voice-over generated from summary!'));
    
    console.log('\n' + chalk.cyan('─'.repeat(60)));
    console.log(chalk.bold('\n🎤 Voice-Over Generated:\n'));
    console.log(`   ${chalk.dim('Source:')}      ${chalk.white(path.relative(__dirname, summaryPath))}`);
    console.log(`   ${chalk.dim('Audio:')}       ${chalk.green(path.relative(__dirname, voiceResult.outputPath))}`);
    console.log(`   ${chalk.dim('Voice:')}       ${chalk.white(voiceResult.voice)}`);
    console.log(`   ${chalk.dim('Size:')}        ${chalk.white(formatFileSize(voiceResult.fileSize))}`);
    console.log(`   ${chalk.dim('Text length:')} ${chalk.white(ttsText.length + ' characters')}`);
    console.log('\n' + chalk.cyan('─'.repeat(60)));
    
    console.log(chalk.dim('\n▶️  Play with: afplay ' + path.relative(__dirname, voiceResult.outputPath)));
    console.log('');
    
  } catch (error) {
    spinner.fail(chalk.red('Voice-over generation failed'));
    console.log(chalk.dim(`\nError: ${error.message}`));
    process.exit(1);
  }
}

// Handle unhandled rejections
process.on('unhandledRejection', (error) => {
  console.error(chalk.red('\n❌ Unexpected error:'), error.message);
  process.exit(1);
});
