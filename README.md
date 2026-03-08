# 📺 YouTube Summarizer (yt-gemini-summarizer)

> A beautiful, production-ready YouTube transcript fetcher and AI summarizer that integrates seamlessly with **Gemini CLI** in VS Code.

![Node.js](https://img.shields.io/badge/Node.js-18%2B-green)
![License](https://img.shields.io/badge/License-MIT-blue)
![Gemini CLI](https://img.shields.io/badge/Gemini_CLI-Compatible-purple)

---

## ✨ Features

- 🎯 **Instant Transcripts** — Fetch transcripts from any YouTube video in seconds
- 🤖 **Gemini Integration** — Custom `/ytsum` slash command for AI summaries
- 📊 **Beautiful Output** — Stunning, well-structured markdown summaries
- 🕐 **Smart Timestamps** — Clickable timestamps linked to the video
- 💻 **Code Detection** — Properly formatted code blocks with syntax highlighting
- 🔒 **Error Handling** — Friendly messages for all edge cases
- 🎨 **Premium UX** — Colorful terminal output with spinners
- 🎤 **Voice-Over** — Generate audio summaries using Coqui TTS

---

## 🚀 Quick Start

### Prerequisites

- Node.js 18 or higher
- VS Code with Gemini CLI extension
- npm or yarn

### Installation

```bash
# 1. Clone or navigate to the project
cd yt-gemini-summarizer

# 2. Install dependencies
npm install

# 3. You're ready to go!
```

### Usage

#### Option 1: CLI Tool (Fetch Transcript)

```bash
# Fetch transcript from any YouTube video
node ytsum.js https://youtu.be/VIDEO_ID

# Using full URL
node ytsum.js https://www.youtube.com/watch?v=VIDEO_ID

# Just the video ID
node ytsum.js dQw4w9WgXcQ
```

#### Option 2: Gemini CLI Slash Command (Recommended!)

```bash
# 1. Open VS Code in the project directory
code .

# 2. Open Gemini CLI (Cmd+Shift+P → "Gemini: Open Chat")

# 3. Type the slash command
/ytsum https://youtu.be/VIDEO_ID

# 4. Watch the magic happen! ✨
```

---

## 📖 Detailed Usage

### CLI Options

```bash
node ytsum.js [url] [options]

Arguments:
  url                     YouTube video URL or video ID

Options:
  -s, --summary           Generate a summary prompt for Gemini
  -f, --format <type>     Output format: text, markdown, json (default: text)
  -l, --lang <code>       Transcript language code (default: en)
  -o, --output <path>     Custom output directory
  -q, --quiet             Minimal output
  --no-timestamps         Exclude timestamps from output
  -v, --voice             Generate voice-over audio using Coqui TTS
  --voice-model <model>   Voice model: default, male, fast, multilingual, expressive
  --voice-speed <speed>   Voice speed multiplier (0.5-2.0)
  -V, --version           Output version number
  -h, --help              Display help
```

### Examples

```bash
# Basic transcript fetch
node ytsum.js https://youtu.be/dQw4w9WgXcQ

# Markdown format with German transcript
node ytsum.js --format markdown --lang de https://youtu.be/VIDEO_ID

# Generate summary prompt
node ytsum.js --summary https://youtu.be/VIDEO_ID

# Quiet mode (minimal output)
node ytsum.js --quiet https://youtu.be/VIDEO_ID

# Generate voice-over audio
node ytsum.js --voice https://youtu.be/VIDEO_ID

# Voice-over with custom model and speed
node ytsum.js --voice --voice-model fast --voice-speed 1.2 https://youtu.be/VIDEO_ID
```

---

## 🎯 Using with Gemini CLI

This project is designed to work beautifully with Gemini CLI. Here's how:

### The /ytsum Slash Command

Once you're in the project directory with Gemini CLI open:

```
/ytsum https://youtu.be/VIDEO_ID
```

This will:
1. Automatically fetch the transcript
2. Read the saved transcript file
3. Generate a stunning summary with:
   - TL;DR
   - Key takeaways
   - Video chapters with timestamps
   - Notable quotes
   - Action items
   - Code examples (if any)
   - Resources mentioned
   - Quick reference card

### Manual Workflow

If you prefer manual control:

```bash
# Step 1: Fetch the transcript
node ytsum.js https://youtu.be/VIDEO_ID

# Step 2: In Gemini CLI, ask it to read and summarize
```

Then in Gemini CLI:
```
Please read output/transcript-VIDEO_ID.txt and create a comprehensive summary
```

---

## 📁 Output Files

After running, you'll find:

```
output/
├── transcript-VIDEO_ID.txt    # Clean transcript with timestamps
├── summary-VIDEO_ID.md        # AI-generated summary (after /ytsum)
└── voiceover-VIDEO_ID.wav     # Voice-over audio (with --voice flag)

transcripts/
└── transcript-VIDEO_ID.txt    # Backup transcript
```

---

## 🎤 Voice-Over Generation (Coqui TTS)

Generate audio narration of your video summaries using **Coqui TTS**, a powerful open-source text-to-speech engine.

### Setup

```bash
# One-click setup (recommended)
chmod +x setup-coqui.sh
./setup-coqui.sh

# Or install manually
pip install TTS
```

### Usage

```bash
# Voice-over from transcript (while fetching)
node ytsum.js --voice https://youtu.be/VIDEO_ID

# 🎯 Voice-over from an existing SUMMARY file (recommended!)
node ytsum.js --voice-summary output/summary-VIDEO_ID.md

# Use a specific voice model
node ytsum.js --voice-summary output/summary-VIDEO_ID.md --voice-model fast

# Adjust speech speed (0.5 = slower, 2.0 = faster)
node ytsum.js --voice-summary output/summary-VIDEO_ID.md --voice-speed 1.2
```

### Voice-Over from Summary (Best Quality)

After generating a summary with Gemini CLI (`/ytsum`), create a voice narration:

```bash
# 1. First, generate a summary using Gemini CLI
#    In Gemini CLI: /ytsum https://youtu.be/VIDEO_ID

# 2. Then generate voice-over from the saved summary
node ytsum.js --voice-summary output/summary-VIDEO_ID.md
```

This reads the AI-generated summary and creates a natural voice narration including:
- TL;DR overview
- Key takeaways
- Notable quotes
- Action items

### Available Voice Models

| Model | Description | Best For |
|-------|-------------|----------|
| `default` | Clear female voice (LJSpeech) | General use |
| `male` | Natural male voice | Variety |
| `fast` | Fast synthesis, good quality | Quick generation |
| `multilingual` | Supports multiple languages | Non-English |
| `expressive` | Multi-speaker expressive | Dynamic content |

### Output

Voice-over files are saved as:
- `output/voiceover-VIDEO_ID.wav` - High-quality WAV audio

---

## 🎨 Summary Format

Generated summaries include:

| Section | Description |
|---------|-------------|
| 📺 **TL;DR** | 2-3 sentence overview |
| 📋 **Key Takeaways** | 5-7 main points |
| 🕐 **Video Chapters** | Timestamped sections |
| 💬 **Notable Quotes** | Memorable statements |
| ✅ **Action Items** | What to do next |
| 💻 **Code Examples** | Technical content |
| 🔗 **Resources** | Links & references |
| 📝 **Quick Reference** | At-a-glance summary |

---

## 🔧 Supported URL Formats

The tool handles various YouTube URL formats:

```
✅ https://www.youtube.com/watch?v=VIDEO_ID
✅ https://youtu.be/VIDEO_ID
✅ https://youtube.com/embed/VIDEO_ID
✅ https://youtube.com/shorts/VIDEO_ID
✅ https://youtube.com/live/VIDEO_ID
✅ https://m.youtube.com/watch?v=VIDEO_ID
✅ VIDEO_ID (11 characters)
```

---

## ⚠️ Error Handling

The tool provides friendly error messages for:

| Error | What It Means |
|-------|---------------|
| 🔗 Invalid URL | Check URL format |
| 📝 No Transcript | Video has no captions |
| 🚫 Captions Disabled | Uploader disabled captions |
| 🔒 Private Video | Cannot access private videos |
| 🔞 Age Restricted | Requires authentication |
| 🔴 Live Stream | Wait for stream to end |
| ❓ Video Not Found | Video may be deleted |
| 🌐 Network Error | Check internet connection |

---

## 📦 Dependencies

| Package | Purpose |
|---------|---------|
| `youtube-transcript-plus` | Fetch YouTube transcripts |
| `chalk` | Colorful terminal output |
| `ora` | Beautiful spinners |
| `commander` | CLI argument parsing |
| `fs-extra` | Enhanced file operations |

---

## 🛠 Development

```bash
# Run in development mode (auto-restart on changes)
npm run dev

# Run normally
npm start

# Test the CLI
npm test
```

---

## 📝 API Reference

### getTranscript(url, options)

Fetches transcript from a YouTube video.

```javascript
import { getTranscript } from './src/getTranscript.js';

const data = await getTranscript('https://youtu.be/VIDEO_ID', {
  lang: 'en'
});

console.log(data.transcript);      // Array of transcript items
console.log(data.metadata);        // Video metadata
console.log(data.totalDuration);   // Duration in seconds
console.log(data.wordCount);       // Total word count
```

### formatAsText(data, options)

Formats transcript as plain text.

```javascript
import { formatAsText } from './src/formatTranscript.js';

const text = formatAsText(transcriptData, {
  includeTimestamps: true,
  timestampInterval: 30
});
```

### generateSummaryPrompt(data, options)

Generates AI prompt for summarization.

```javascript
import { generateSummaryPrompt } from './src/summaryPrompt.js';

const prompt = generateSummaryPrompt(transcriptData, {
  style: 'comprehensive', // comprehensive, concise, academic, casual
  includeTimestamps: true,
  includeQuotes: true
});
```

---

## 🤝 Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

---

## 📄 License

MIT License - feel free to use this project for any purpose.

---

## 🙏 Acknowledgments

- [youtube-transcript-plus](https://www.npmjs.com/package/youtube-transcript-plus) for transcript fetching
- [Gemini CLI](https://github.com/google/gemini-cli) for AI integration
- The amazing open-source community

---

## 📬 Support

Having issues? Try these steps:

1. Make sure you're using Node.js 18+
2. Run `npm install` to ensure all dependencies are installed
3. Check if the video has captions available
4. Try a different video to isolate the issue

---

<div align="center">

**Made with ❤️ for the Gemini CLI community**

[Report Issue](../../issues) · [Request Feature](../../issues)

</div>
# yt-gemini-summarizer
