/**
 * BGM Settings Module - Handles BGM upload, ordering, and volume
 */

import { AUDIO } from '../config.js';
import { AudioEngine } from '../core/audioEngine.js';
import { validateAudioFile } from '../utils/validation.js';
import { formatDuration } from '../utils/format.js';

/**
 * BGM Settings Manager class
 */
export class BGMSettingsManager {
  constructor() {
    this.audioEngine = new AudioEngine();
    this.bgmList = [];

    // DOM elements
    this.bgmListEl = null;
    this.bgmInput = null;
    this.volumeSlider = null;
    this.muteBtn = null;
    this.visualizerEl = null;

    // Callbacks
    this.onBgmChange = null;
    this.onProgress = null;
  }

  /**
   * Initialize the manager
   * @param {Object} elements - DOM elements
   */
  async init(elements) {
    this.bgmListEl = elements.bgmListEl;
    this.bgmInput = elements.bgmInput;
    this.volumeSlider = elements.volumeSlider;
    this.muteBtn = elements.muteBtn;
    this.visualizerEl = elements.visualizerEl;

    // Initialize audio engine
    await this.audioEngine.init();

    // Setup callbacks
    this.audioEngine.onProgress = (data) => {
      this.onProgress?.(data);
    };

    this.audioEngine.onEnded = () => {
      console.log('All BGM tracks ended');
    };

    this.render();
  }

  /**
   * Handle file upload
   * @param {File} file - Audio file
   */
  async handleFileUpload(file) {
    const validation = validateAudioFile(file, {
      maxSize: AUDIO.MAX_FILE_SIZE,
      acceptedTypes: AUDIO.ACCEPTED_TYPES
    });

    if (!validation.valid) {
      throw new Error(validation.error);
    }

    try {
      const buffer = await this.audioEngine.loadAudio(file);
      this.audioEngine.addAudio(buffer, {
        name: file.name.replace(/\.[^.]+$/, '')
      });

      this.bgmList = this.audioEngine.getAudioList();
      this.render();
      this.onBgmChange?.(this.bgmList);

      return true;
    } catch (error) {
      throw new Error('音频文件加载失败');
    }
  }

  /**
   * Remove BGM by index
   * @param {number} index - BGM index
   */
  removeBgm(index) {
    this.audioEngine.removeAudio(index);
    this.bgmList = this.audioEngine.getAudioList();
    this.render();
    this.onBgmChange?.(this.bgmList);
  }

  /**
   * Reorder BGM
   * @param {number} fromIndex - Source index
   * @param {number} toIndex - Destination index
   */
  reorderBgm(fromIndex, toIndex) {
    this.audioEngine.reorderAudio(fromIndex, toIndex);
    this.bgmList = this.audioEngine.getAudioList();
    this.render();
    this.onBgmChange?.(this.bgmList);
  }

  /**
   * Play BGM
   * @param {number} index - BGM index (optional)
   */
  async play(index = null) {
    await this.audioEngine.resume();
    this.audioEngine.play(index);
    this.updateVisualizer(true);
  }

  /**
   * Pause BGM
   */
  pause() {
    this.audioEngine.pause();
    this.updateVisualizer(false);
  }

  /**
   * Stop BGM
   */
  stop() {
    this.audioEngine.stop();
    this.updateVisualizer(false);
  }

  /**
   * Set volume
   * @param {number} volume - Volume (0-1)
   */
  setVolume(volume) {
    this.audioEngine.setVolume(volume);
  }

  /**
   * Toggle mute
   * @returns {boolean} New mute state
   */
  toggleMute() {
    const isMuted = this.audioEngine.toggleMute();
    if (this.muteBtn) {
      this.muteBtn.textContent = isMuted ? '🔇' : '🔊';
    }
    return isMuted;
  }

  /**
   * Update visualizer animation
   * @param {boolean} isPlaying - Playing state
   */
  updateVisualizer(isPlaying) {
    if (!this.visualizerEl) return;

    const bars = this.visualizerEl.querySelectorAll('.audio-bar');
    bars.forEach((bar, index) => {
      bar.style.animationPlayState = isPlaying ? 'running' : 'paused';
    });
  }

  /**
   * Get total duration
   * @returns {number} Total duration in seconds
   */
  getTotalDuration() {
    return this.audioEngine.getTotalDuration();
  }

  /**
   * Get BGM list
   * @returns {Array} BGM list
   */
  getBgmList() {
    return this.bgmList;
  }

  /**
   * Clear all BGM
   */
  clear() {
    this.audioEngine.clear();
    this.bgmList = [];
    this.render();
    this.onBgmChange?.(this.bgmList);
  }

  /**
   * Render BGM list
   */
  render() {
    if (!this.bgmListEl) return;

    if (this.bgmList.length === 0) {
      this.bgmListEl.innerHTML = `
        <div style="padding: var(--spacing-md); text-align: center; color: var(--color-text-secondary);">
          暂无BGM，点击下方按钮添加
        </div>
      `;
      return;
    }

    this.bgmListEl.innerHTML = this.bgmList.map((bgm, index) => `
      <div class="bgm-item" data-index="${index}" draggable="true">
        <span class="bgm-item-index">${index + 1}</span>
        <span class="bgm-item-name">${bgm.name}</span>
        <span class="bgm-item-duration">${formatDuration(bgm.duration)}</span>
        <button class="btn btn-ghost btn-icon remove-bgm-btn" data-index="${index}" title="删除">
          🗑️
        </button>
      </div>
    `).join('');
  }

  /**
   * Get audio engine for video export
   * @returns {AudioEngine} Audio engine instance
   */
  getAudioEngine() {
    return this.audioEngine;
  }
}
