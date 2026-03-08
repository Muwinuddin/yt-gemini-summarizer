#!/bin/bash

# setup-coqui.sh
# One-click installer for Coqui TTS (voice-over feature)
# Run this script to enable voice-over generation in yt-gemini-summarizer

set -e

echo ""
echo "╔═══════════════════════════════════════════════════════════╗"
echo "║  🎤 Coqui TTS Setup for yt-gemini-summarizer              ║"
echo "╚═══════════════════════════════════════════════════════════╝"
echo ""

# Check for Python
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 is required but not installed."
    echo ""
    echo "Install Python 3 first:"
    echo "  macOS:   brew install python3"
    echo "  Ubuntu:  sudo apt install python3 python3-pip"
    echo "  Windows: https://www.python.org/downloads/"
    exit 1
fi

echo "✓ Python 3 found: $(python3 --version)"
echo ""

# Check for pip
if ! command -v pip3 &> /dev/null; then
    echo "❌ pip3 is required but not installed."
    echo "   Run: python3 -m ensurepip --upgrade"
    exit 1
fi

echo "✓ pip3 found: $(pip3 --version)"
echo ""

# Check if Coqui TTS is already installed
if python3 -c "import TTS" 2>/dev/null; then
    echo "✓ Coqui TTS is already installed!"
    python3 -c "import TTS; print(f'  Version: {TTS.__version__}')"
    echo ""
    echo "You're ready to use voice-over generation:"
    echo "  node ytsum.js --voice https://youtu.be/VIDEO_ID"
    exit 0
fi

echo "📦 Installing Coqui TTS..."
echo "   This may take a few minutes..."
echo ""

# Install TTS
pip3 install TTS --quiet

# Verify installation
if python3 -c "import TTS" 2>/dev/null; then
    echo ""
    echo "✅ Coqui TTS installed successfully!"
    echo ""
    echo "Available voice models:"
    echo "  • default     - Clear female voice (LJSpeech)"
    echo "  • male        - Natural male voice"
    echo "  • fast        - Fast synthesis, good quality"
    echo "  • multilingual - Supports multiple languages"
    echo "  • expressive  - Multi-speaker expressive model"
    echo ""
    echo "Usage examples:"
    echo "  node ytsum.js --voice https://youtu.be/VIDEO_ID"
    echo "  node ytsum.js --voice --voice-model fast https://youtu.be/VIDEO_ID"
    echo "  node ytsum.js --voice --voice-speed 1.2 https://youtu.be/VIDEO_ID"
    echo ""
else
    echo ""
    echo "❌ Installation failed. Try manually:"
    echo "   pip3 install TTS"
    exit 1
fi
