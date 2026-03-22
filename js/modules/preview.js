/**
 * Preview Module - Real-time preview and fullscreen mode
 */

import { CANVAS } from '../config.js';
import { Animator } from '../core/animator.js';

/**
 * Preview Manager class
 */
export class PreviewManager {
  constructor() {
    this.canvas = null;
    this.animator = null;
    this.isFullscreen = false;

    // DOM elements
    this.containerEl = null;
    this.emptyStateEl = null;
    this.fullscreenBtn = null;
    this.fullscreenExitBtn = null;

    // Callbacks
    this.onRender = null;
  }

  /**
   * Initialize the preview
   * @param {Object} elements - DOM elements
   */
  init(elements) {
    this.canvas = elements.canvas;
    this.containerEl = elements.containerEl;
    this.emptyStateEl = elements.emptyStateEl;
    this.fullscreenBtn = elements.fullscreenBtn;
    this.fullscreenExitBtn = elements.fullscreenExitBtn;

    // Initialize animator
    this.animator = new Animator(this.canvas);

    // Setup animator callbacks
    this.animator.onProgress = (progress, time) => {
      this.onRender?.({ progress, time });
    };

    this.animator.onComplete = () => {
      this.onRender?.({ progress: 1, time: this.animator.getDuration(), complete: true });
    };

    // Setup fullscreen
    this.setupFullscreen();
  }

  /**
   * Setup fullscreen functionality
   */
  setupFullscreen() {
    if (this.fullscreenBtn) {
      this.fullscreenBtn.addEventListener('click', () => {
        this.toggleFullscreen();
      });
    }

    if (this.fullscreenExitBtn) {
      this.fullscreenExitBtn.addEventListener('click', () => {
        this.exitFullscreen();
      });
    }

    // Handle ESC key
    document.addEventListener('keydown', (e) => {
      if (e.code === 'Escape' && this.isFullscreen) {
        this.exitFullscreen();
      }
    });

    // Handle native fullscreen change
    document.addEventListener('fullscreenchange', () => {
      if (!document.fullscreenElement && this.isFullscreen) {
        this.exitFullscreen();
      }
    });
  }

  /**
   * Toggle fullscreen mode
   */
  toggleFullscreen() {
    if (this.isFullscreen) {
      this.exitFullscreen();
    } else {
      this.enterFullscreen();
    }
  }

  /**
   * Enter fullscreen mode
   */
  async enterFullscreen() {
    if (!this.containerEl) return;

    try {
      await this.containerEl.requestFullscreen();
      this.isFullscreen = true;
      this.containerEl.classList.add('fullscreen');

      if (this.fullscreenExitBtn) {
        this.fullscreenExitBtn.style.display = 'flex';
      }

      // Resize canvas for fullscreen
      this.resizeCanvas();
    } catch (error) {
      console.warn('Fullscreen not supported:', error);
      // Fallback: use CSS fullscreen
      this.isFullscreen = true;
      this.containerEl.classList.add('fullscreen');

      if (this.fullscreenExitBtn) {
        this.fullscreenExitBtn.style.display = 'flex';
      }
    }
  }

  /**
   * Exit fullscreen mode
   */
  exitFullscreen() {
    this.isFullscreen = false;
    this.containerEl.classList.remove('fullscreen');

    if (this.fullscreenExitBtn) {
      this.fullscreenExitBtn.style.display = 'none';
    }

    if (document.fullscreenElement) {
      document.exitFullscreen();
    }

    // Restore canvas size
    this.resizeCanvas();
  }

  /**
   * Resize canvas
   * @param {number} width - Canvas width (optional)
   * @param {number} height - Canvas height (optional)
   */
  resizeCanvas(width = CANVAS.WIDTH, height = CANVAS.HEIGHT) {
    if (!this.canvas) return;

    if (this.isFullscreen) {
      // Fill screen while maintaining aspect ratio
      const screenRatio = window.innerWidth / window.innerHeight;
      const canvasRatio = CANVAS.ASPECT_RATIO;

      if (screenRatio > canvasRatio) {
        // Screen is wider
        this.canvas.style.width = '100vw';
        this.canvas.style.height = `${window.innerWidth / canvasRatio}px`;
      } else {
        // Screen is taller
        this.canvas.style.height = '100vh';
        this.canvas.style.width = `${window.innerHeight * canvasRatio}px`;
      }
    } else {
      // Reset to default
      this.canvas.style.width = '';
      this.canvas.style.height = '';
    }
  }

  /**
   * Set entries for preview
   * @param {Array} entries - Anime entries
   */
  setEntries(entries) {
    this.animator.setEntries(entries);

    // Show/hide empty state
    if (this.emptyStateEl) {
      this.emptyStateEl.style.display = entries.length === 0 ? 'flex' : 'none';
    }

    // Render initial frame
    if (entries.length > 0) {
      this.render();
    }
  }

  /**
   * Render current frame
   */
  async render() {
    await this.animator.render();
  }

  /**
   * Get animator instance
   * @returns {Animator} Animator instance
   */
  getAnimator() {
    return this.animator;
  }

  /**
   * Get canvas for export
   * @returns {HTMLCanvasElement} Canvas element
   */
  getCanvas() {
    return this.canvas;
  }

  /**
   * Check if preview is playing
   * @returns {boolean} True if playing
   */
  isPlaying() {
    return this.animator.isRunning && !this.animator.isPaused;
  }

  /**
   * Clear preview
   */
  clear() {
    this.animator.setEntries([]);
    const ctx = this.canvas.getContext('2d');
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    if (this.emptyStateEl) {
      this.emptyStateEl.style.display = 'flex';
    }
  }
}
