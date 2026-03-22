/**
 * Scroll Controller Module - Handles scroll speed and controls
 */

import { ANIMATION } from '../config.js';
import { formatDuration } from '../utils/format.js';

/**
 * Scroll Controller class
 */
export class ScrollController {
  constructor(animator) {
    this.animator = animator;
    this.speed = ANIMATION.DEFAULT_SPEED;

    // DOM elements
    this.speedSlider = null;
    this.speedValueEl = null;
    this.playBtn = null;
    this.prevBtn = null;
    this.nextBtn = null;
    this.progressBar = null;
    this.progressFill = null;
    this.progressHandle = null;
    this.currentTimeEl = null;
    this.totalTimeEl = null;

    // State
    this.isPlaying = false;
    this.isDragging = false;

    // Callbacks
    this.onPlayStateChange = null;
    this.onSeek = null;
  }

  /**
   * Initialize the controller
   * @param {Object} elements - DOM elements
   */
  init(elements) {
    this.speedSlider = elements.speedSlider;
    this.speedValueEl = elements.speedValueEl;
    this.playBtn = elements.playBtn;
    this.prevBtn = elements.prevBtn;
    this.nextBtn = elements.nextBtn;
    this.progressBar = elements.progressBar;
    this.progressFill = elements.progressFill;
    this.progressHandle = elements.progressHandle;
    this.currentTimeEl = elements.currentTimeEl;
    this.totalTimeEl = elements.totalTimeEl;

    this.setupEventListeners();
    this.updateSpeedDisplay();
  }

  /**
   * Setup event listeners
   */
  setupEventListeners() {
    // Speed slider
    if (this.speedSlider) {
      this.speedSlider.addEventListener('input', (e) => {
        this.setSpeed(parseInt(e.target.value, 10));
      });
    }

    // Play button
    if (this.playBtn) {
      this.playBtn.addEventListener('click', () => {
        this.togglePlay();
      });
    }

    // Progress bar
    if (this.progressBar) {
      this.progressBar.addEventListener('click', (e) => {
        this.handleProgressClick(e);
      });

      this.progressBar.addEventListener('mousedown', (e) => {
        this.isDragging = true;
        this.handleProgressDrag(e);
      });
    }

    document.addEventListener('mousemove', (e) => {
      if (this.isDragging) {
        this.handleProgressDrag(e);
      }
    });

    document.addEventListener('mouseup', () => {
      this.isDragging = false;
    });

    // Keyboard controls
    document.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

      switch (e.code) {
        case 'Space':
          e.preventDefault();
          this.togglePlay();
          break;
        case 'ArrowLeft':
          this.seekRelative(-0.05);
          break;
        case 'ArrowRight':
          this.seekRelative(0.05);
          break;
      }
    });
  }

  /**
   * Set scroll speed
   * @param {number} speed - Speed in pixels per second
   */
  setSpeed(speed) {
    this.speed = speed;
    this.animator.setSpeed(speed);
    this.updateSpeedDisplay();
  }

  /**
   * Update speed display
   */
  updateSpeedDisplay() {
    if (!this.speedValueEl) return;

    let label = '中';
    if (this.speed <= 60) label = '慢';
    else if (this.speed >= 180) label = '快';

    this.speedValueEl.textContent = label;
  }

  /**
   * Toggle play/pause
   */
  togglePlay() {
    if (this.isPlaying) {
      this.pause();
    } else {
      this.play();
    }
  }

  /**
   * Play animation
   */
  play() {
    this.animator.start();
    this.isPlaying = true;
    this.updatePlayButton();
    this.onPlayStateChange?.(true);
  }

  /**
   * Pause animation
   */
  pause() {
    this.animator.pause();
    this.isPlaying = false;
    this.updatePlayButton();
    this.onPlayStateChange?.(false);
  }

  /**
   * Stop animation
   */
  stop() {
    this.animator.stop();
    this.isPlaying = false;
    this.updatePlayButton();
    this.onPlayStateChange?.(false);
  }

  /**
   * Update play button icon
   */
  updatePlayButton() {
    if (this.playBtn) {
      this.playBtn.classList.toggle('playing', this.isPlaying);
    }
  }

  /**
   * Handle progress bar click
   * @param {MouseEvent} e - Mouse event
   */
  handleProgressClick(e) {
    const rect = this.progressBar.getBoundingClientRect();
    const progress = (e.clientX - rect.left) / rect.width;
    this.seekTo(progress);
  }

  /**
   * Handle progress bar drag
   * @param {MouseEvent} e - Mouse event
   */
  handleProgressDrag(e) {
    const rect = this.progressBar.getBoundingClientRect();
    const progress = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    this.seekTo(progress);
  }

  /**
   * Seek to specific progress
   * @param {number} progress - Progress (0-1)
   */
  seekTo(progress) {
    this.animator.seek(progress);
    this.updateProgress(progress);
    this.onSeek?.(progress);
  }

  /**
   * Seek relative to current position
   * @param {number} delta - Delta progress (-1 to 1)
   */
  seekRelative(delta) {
    const currentProgress = this.animator.getProgress();
    this.seekTo(currentProgress + delta);
  }

  /**
   * Update progress display
   * @param {number} progress - Progress (0-1)
   * @param {number} currentTime - Current time in seconds
   */
  updateProgress(progress, currentTime = null) {
    if (this.progressFill) {
      this.progressFill.style.width = `${progress * 100}%`;
    }

    if (this.progressHandle) {
      this.progressHandle.style.left = `${progress * 100}%`;
    }

    if (this.currentTimeEl && currentTime !== null) {
      this.currentTimeEl.textContent = formatDuration(currentTime);
    }
  }

  /**
   * Update time display
   * @param {number} duration - Total duration in seconds
   */
  updateTimeDisplay(duration) {
    if (this.totalTimeEl) {
      this.totalTimeEl.textContent = formatDuration(duration);
    }
  }

  /**
   * Get estimated duration
   * @returns {number} Duration in seconds
   */
  getEstimatedDuration() {
    return this.animator.getDuration();
  }

  /**
   * Get current speed
   * @returns {number} Speed in pixels per second
   */
  getSpeed() {
    return this.speed;
  }

  /**
   * Get play state
   * @returns {boolean} True if playing
   */
  getIsPlaying() {
    return this.isPlaying;
  }
}
