#!/bin/bash
# Anime Timeline - FFmpeg Export Script Template
# This script will be customized when exporting

# Default configuration
FPS=30
BITRATE="8M"
AUDIO_BITRATE="192k"
OUTPUT="output.mp4"
FRAMES_DIR="frames"
AUDIO_FILE="bgm.mp3"

# Check if frames directory exists
if [ ! -d "$FRAMES_DIR" ]; then
    echo "Error: frames directory not found"
    echo "Please export frames first using the browser export function"
    exit 1
fi

# Count frames
FRAME_COUNT=$(ls -1 $FRAMES_DIR/*.png 2>/dev/null | wc -l)
echo "Found $FRAME_COUNT frames"

if [ "$FRAME_COUNT" -eq 0 ]; then
    echo "Error: No frames found in $FRAMES_DIR"
    exit 1
fi

# Build ffmpeg command
if [ -f "$AUDIO_FILE" ]; then
    echo "Encoding with audio..."
    ffmpeg -framerate $FPS \
           -i "$FRAMES_DIR/frame_%04d.png" \
           -i "$AUDIO_FILE" \
           -c:v libx264 \
           -preset medium \
           -b:v $BITRATE \
           -pix_fmt yuv420p \
           -c:a aac \
           -b:a $AUDIO_BITRATE \
           -shortest \
           "$OUTPUT"
else
    echo "Encoding without audio..."
    ffmpeg -framerate $FPS \
           -i "$FRAMES_DIR/frame_%04d.png" \
           -c:v libx264 \
           -preset medium \
           -b:v $BITRATE \
           -pix_fmt yuv420p \
           "$OUTPUT"
fi

echo "Export complete: $OUTPUT"
