/**
 * Animation Engine - Core animation loop with virtual scrolling
 */

import { CARD, CANVAS, ANIMATION } from '../config.js';
import { Renderer } from './renderer.js';

/**
 * Animation Engine class
 */
export class Animator {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new Renderer(canvas);

    // Animation state
    this.entries = [];
    this.isRunning = false;
    this.isPaused = false;
    this.startTime = 0;
    this.pausedTime = 0;
    this.currentTime = 0;
    this.lastFrameTime = 0;

    // Animation settings
    this.speed = ANIMATION.DEFAULT_SPEED; // pixels per second
    this.scrollPosition = 0;

    // Callbacks
    this.onProgress = null;
    this.onComplete = null;
    this.onFrameRender = null;

    // Bind methods
    this.animate = this.animate.bind(this);
  }

  /**
   * Set entries to animate
   * @param {Array} entries - Anime entries
   */
  setEntries(entries) {
    this.entries = entries.sort((a, b) => a.ranking - b.ranking);
    this.calculatePositions();
  }

  /**
   * Calculate positions for all cards
   */
  calculatePositions() {
    // 第一张卡片从画布右边缘开始（刚好完全在画布内）
    // 这样即使少量卡片也会有滚动动画
    let x = CANVAS.WIDTH - CARD.WIDTH;
    const y = (CANVAS.HEIGHT - CARD.HEIGHT) / 2;

    this.entries.forEach((entry, index) => {
      entry.x = x;
      entry.y = y;
      entry.index = index;
      entry.alpha = 1;

      // Move to next card position
      x += CARD.WIDTH + CARD.GAP;
    });

    // 最后一张卡片的右边缘位置
    const lastCardRightEdge = x - CARD.GAP + CARD.WIDTH;
    this.totalWidth = lastCardRightEdge + CARD.PADDING;

    // 滚动结束条件：最后一张卡片右边缘到达画布右边缘
    // scrollPosition = lastCardRightEdge - CANVAS.WIDTH
    const scrollDistance = Math.max(0, lastCardRightEdge - CANVAS.WIDTH);
    this.duration = scrollDistance / this.speed;
  }

  /**
   * Get visible cards based on scroll position
   * @returns {Array} Visible entries
   */
  getVisibleCards() {
    const viewportLeft = this.scrollPosition - CARD.WIDTH;
    const viewportRight = this.scrollPosition + CANVAS.WIDTH + CARD.WIDTH;

    return this.entries.filter(entry => {
      return entry.x + CARD.WIDTH >= viewportLeft && entry.x <= viewportRight;
    });
  }

  /**
   * Start animation
   */
  start() {
    if (this.entries.length === 0) {
      console.warn('No entries to animate');
      return;
    }

    if (this.isRunning && !this.isPaused) {
      return;
    }

    this.isRunning = true;
    this.isPaused = false;

    if (this.pausedTime > 0) {
      // Resume from paused position
      this.startTime = performance.now() - this.pausedTime;
      this.pausedTime = 0;
    } else {
      // Start fresh
      this.startTime = performance.now();
      this.scrollPosition = 0;
    }

    this.lastFrameTime = this.startTime;
    requestAnimationFrame(this.animate);
  }

  /**
   * Pause animation
   */
  pause() {
    if (!this.isRunning || this.isPaused) return;

    this.isPaused = true;
    this.pausedTime = performance.now() - this.startTime;
  }

  /**
   * Stop animation
   */
  stop() {
    this.isRunning = false;
    this.isPaused = false;
    this.scrollPosition = 0;
    this.pausedTime = 0;
  }

  /**
   * Seek to specific position
   * @param {number} progress - Progress (0-1)
   */
  seek(progress) {
    const maxScroll = Math.max(0, this.totalWidth - CARD.PADDING - CANVAS.WIDTH);
    this.scrollPosition = maxScroll * Math.max(0, Math.min(1, progress));
    this.pausedTime = (this.scrollPosition / this.speed) * 1000;

    if (!this.isRunning || this.isPaused) {
      this.render();
    }
  }

  /**
   * Set animation speed
   * @param {number} speed - Speed in pixels per second
   */
  setSpeed(speed) {
    this.speed = speed;
    this.calculatePositions();
  }

  /**
   * Main animation loop
   * @param {number} timestamp - Current timestamp
   */
  async animate(timestamp) {
    if (!this.isRunning || this.isPaused) return;

    const deltaTime = timestamp - this.lastFrameTime;
    this.lastFrameTime = timestamp;
    this.currentTime = (timestamp - this.startTime) / 1000;

    // Update scroll position
    this.scrollPosition += this.speed * (deltaTime / 1000);

    // Check if animation is complete
    // 最后一张卡片右边缘到达画布右边缘时结束
    const maxScroll = Math.max(0, this.totalWidth - CARD.PADDING - CANVAS.WIDTH);
    if (this.scrollPosition >= maxScroll) {
      this.scrollPosition = maxScroll;
      this.isRunning = false;
      this.render();
      this.onComplete?.();
      return;
    }

    // Render frame
    await this.render();

    // Report progress
    const progress = this.scrollPosition / maxScroll;
    this.onProgress?.(progress, this.currentTime);

    // Continue animation
    requestAnimationFrame(this.animate);
  }

  /**
   * Render current frame
   */
  async render() {
    // Clear canvas
    this.renderer.clear();
    this.renderer.fillBackground();

    // Get visible cards
    const visibleCards = this.getVisibleCards();

    // Draw visible cards
    for (const entry of visibleCards) {
      const screenX = entry.x - this.scrollPosition;

      // Calculate fade effect near edges
      let alpha = 1;
      if (screenX < CARD.PADDING) {
        alpha = Math.max(0, screenX / CARD.PADDING);
      } else if (screenX > CANVAS.WIDTH - CARD.WIDTH - CARD.PADDING) {
        alpha = Math.max(0, (CANVAS.WIDTH - CARD.WIDTH - screenX) / CARD.PADDING);
      }

      await this.renderer.drawCard(entry, screenX, entry.y, alpha);
    }

    // Callback for frame rendered
    this.onFrameRender?.();
  }

  /**
   * Get current progress
   * @returns {number} Progress (0-1)
   */
  getProgress() {
    const maxScroll = Math.max(0, this.totalWidth - CARD.PADDING - CANVAS.WIDTH);
    return maxScroll > 0 ? this.scrollPosition / maxScroll : 0;
  }

  /**
   * Get estimated duration
   * @returns {number} Duration in seconds
   */
  getDuration() {
    return this.duration;
  }

  /**
   * Get current time
   * @returns {number} Current time in seconds
   */
  getCurrentTime() {
    return this.currentTime;
  }
}
