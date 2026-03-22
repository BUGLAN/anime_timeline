/**
 * Video Export Module - MediaRecorder export and ffmpeg script generation
 */

import { CANVAS, EXPORT } from '../config.js';
import { downloadBlob } from '../utils/fileUtils.js';
import { formatDuration } from '../utils/format.js';

/**
 * Video Exporter class
 */
export class VideoExporter {
  constructor() {
    this.canvas = null;
    this.audioEngine = null;
    this.mediaRecorder = null;
    this.chunks = [];
    this.isExporting = false;
    this.abortController = null;

    // DOM elements
    this.modalEl = null;
    this.statusEl = null;
    this.progressFillEl = null;
    this.percentageEl = null;
    this.cancelBtn = null;

    // Callbacks
    this.onProgress = null;
    this.onComplete = null;
    this.onError = null;
  }

  /**
   * Initialize the exporter
   * @param {Object} elements - DOM elements
   * @param {HTMLCanvasElement} canvas - Canvas element
   * @param {AudioEngine} audioEngine - Audio engine instance
   */
  init(elements, canvas, audioEngine) {
    this.modalEl = elements.modalEl;
    this.statusEl = elements.statusEl;
    this.progressFillEl = elements.progressFillEl;
    this.percentageEl = elements.percentageEl;
    this.cancelBtn = elements.cancelBtn;
    this.canvas = canvas;
    this.audioEngine = audioEngine;

    if (this.cancelBtn) {
      this.cancelBtn.addEventListener('click', () => this.cancel());
    }
  }

  /**
   * Export video using MediaRecorder
   * @param {Object} options - Export options
   * @returns {Promise<Blob>} Video blob
   */
  async exportWebM(options = {}) {
    const {
      quality = 'high',
      onProgress = null
    } = options;

    if (this.isExporting) {
      throw new Error('Export already in progress');
    }

    this.isExporting = true;
    this.chunks = [];
    this.showModal('正在准备导出...');

    try {
      // Create video stream from canvas
      const videoStream = this.canvas.captureStream(CANVAS.FPS);

      // Combine with audio if available
      const tracks = [videoStream.getTracks()[0]];

      if (this.audioEngine && this.audioEngine.audioBuffers.length > 0) {
        const audioDestination = this.audioEngine.createStreamDestination();
        this.audioEngine.connectToDestination(audioDestination);
        tracks.push(...audioDestination.stream.getTracks());
      }

      const combinedStream = new MediaStream(tracks);

      // Configure MediaRecorder
      const mimeType = this.getSupportedMimeType();
      const bitrate = quality === 'high' ? EXPORT.BITRATE_HIGH : EXPORT.BITRATE_LOW;

      this.mediaRecorder = new MediaRecorder(combinedStream, {
        mimeType,
        videoBitsPerSecond: bitrate
      });

      this.abortController = new AbortController();

      // Handle data
      this.mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          this.chunks.push(e.data);
        }
      };

      return new Promise((resolve, reject) => {
        this.mediaRecorder.onstop = () => {
          const blob = new Blob(this.chunks, { type: mimeType });
          this.isExporting = false;
          this.hideModal();
          resolve(blob);
        };

        this.mediaRecorder.onerror = (e) => {
          this.isExporting = false;
          this.hideModal();
          reject(e.error);
        };

        // Start recording
        this.mediaRecorder.start(1000); // Collect data every second

        // Update progress
        this.updateProgress(0, '正在录制...');

        // Monitor progress externally
        if (onProgress) {
          const progressInterval = setInterval(() => {
            if (!this.isExporting) {
              clearInterval(progressInterval);
              return;
            }
            const progress = onProgress();
            this.updateProgress(progress);
          }, 500);
        }
      });
    } catch (error) {
      this.isExporting = false;
      this.hideModal();
      throw error;
    }
  }

  /**
   * Stop recording and download
   * @param {string} filename - Output filename
   */
  async stopAndDownload(filename = 'anime_timeline.webm') {
    return new Promise((resolve) => {
      this.mediaRecorder.onstop = () => {
        const mimeType = this.mediaRecorder.mimeType;
        const blob = new Blob(this.chunks, { type: mimeType });
        downloadBlob(blob, filename);
        this.isExporting = false;
        this.hideModal();
        resolve(blob);
      };

      this.mediaRecorder.stop();
    });
  }

  /**
   * Cancel export
   */
  cancel() {
    if (this.mediaRecorder && this.isExporting) {
      this.mediaRecorder.stop();
      this.isExporting = false;
      this.hideModal();
      this.chunks = [];
    }
  }

  /**
   * Generate ffmpeg script for MP4 export
   * @param {Object} options - Script options
   * @returns {string} Shell script content
   */
  generateFFmpegScript(options = {}) {
    const {
      fps = CANVAS.FPS,
      bitrate = '8M',
      audioBitrate = '192k',
      outputFile = 'output.mp4'
    } = options;

    const script = `#!/bin/bash
# Anime Timeline - FFmpeg Export Script
# Generated on ${new Date().toISOString()}

# Usage:
# 1. Export frames from the browser (use "导出帧序列" button)
# 2. Place this script in the frames directory
# 3. Make executable: chmod +x ffmpeg-export.sh
# 4. Run: ./ffmpeg-export.sh

# Configuration
FPS=${fps}
BITRATE="${bitrate}"
AUDIO_BITRATE="${audioBitrate}"
OUTPUT="${outputFile}"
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
    ffmpeg -framerate $FPS \\
           -i "$FRAMES_DIR/frame_%04d.png" \\
           -i "$AUDIO_FILE" \\
           -c:v libx264 \\
           -preset medium \\
           -b:v $BITRATE \\
           -pix_fmt yuv420p \\
           -c:a aac \\
           -b:a $AUDIO_BITRATE \\
           -shortest \\
           "$OUTPUT"
else
    echo "Encoding without audio..."
    ffmpeg -framerate $FPS \\
           -i "$FRAMES_DIR/frame_%04d.png" \\
           -c:v libx264 \\
           -preset medium \\
           -b:v $BITRATE \\
           -pix_fmt yuv420p \\
           "$OUTPUT"
fi

echo "Export complete: $OUTPUT"
`;

    return script;
  }

  /**
   * Download ffmpeg script
   * @param {Object} options - Script options
   */
  downloadFFmpegScript(options = {}) {
    const script = this.generateFFmpegScript(options);
    const blob = new Blob([script], { type: 'text/plain' });
    downloadBlob(blob, 'ffmpeg-export.sh');
  }

  /**
   * Get supported MIME type for MediaRecorder
   * @returns {string} MIME type
   */
  getSupportedMimeType() {
    const types = [
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm'
    ];

    for (const type of types) {
      if (MediaRecorder.isTypeSupported(type)) {
        return type;
      }
    }

    return 'video/webm';
  }

  /**
   * Show export modal
   * @param {string} status - Status message
   */
  showModal(status = '正在导出...') {
    if (this.modalEl) {
      this.modalEl.classList.add('active');
    }
    if (this.statusEl) {
      this.statusEl.textContent = status;
    }
  }

  /**
   * Hide export modal
   */
  hideModal() {
    if (this.modalEl) {
      this.modalEl.classList.remove('active');
    }
  }

  /**
   * Update progress display
   * @param {number} progress - Progress (0-1)
   * @param {string} status - Status message (optional)
   */
  updateProgress(progress, status = null) {
    const percentage = Math.round(progress * 100);

    if (this.progressFillEl) {
      this.progressFillEl.style.width = `${percentage}%`;
    }

    if (this.percentageEl) {
      this.percentageEl.textContent = `${percentage}%`;
    }

    if (status && this.statusEl) {
      this.statusEl.textContent = status;
    }

    this.onProgress?.(progress);
  }

  /**
   * Check if currently exporting
   * @returns {boolean} True if exporting
   */
  getIsExporting() {
    return this.isExporting;
  }
}
