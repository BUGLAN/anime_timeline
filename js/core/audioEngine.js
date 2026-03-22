/**
 * Audio Engine - Web Audio API wrapper for BGM handling
 */

import { AUDIO } from '../config.js';

/**
 * Audio Engine class
 */
export class AudioEngine {
  constructor() {
    this.audioContext = null;
    this.gainNode = null;
    this.audioBuffers = [];
    this.currentSource = null;
    this.currentBufferIndex = 0;
    this.isPlaying = false;
    this.isMuted = false;
    this.volume = AUDIO.DEFAULT_VOLUME;
    this.startTime = 0;
    this.pausedAt = 0;

    // Callbacks
    this.onEnded = null;
    this.onProgress = null;
  }

  /**
   * Initialize audio context
   */
  async init() {
    if (this.audioContext) return;

    this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    this.gainNode = this.audioContext.createGain();
    this.gainNode.connect(this.audioContext.destination);
    this.setVolume(this.volume);
  }

  /**
   * Load audio file
   * @param {File|ArrayBuffer|string} source - Audio source
   * @returns {Promise<AudioBuffer>}
   */
  async loadAudio(source) {
    await this.init();

    let arrayBuffer;

    if (source instanceof File) {
      arrayBuffer = await source.arrayBuffer();
    } else if (source instanceof ArrayBuffer) {
      arrayBuffer = source;
    } else if (typeof source === 'string') {
      const response = await fetch(source);
      arrayBuffer = await response.arrayBuffer();
    } else {
      throw new Error('Invalid audio source');
    }

    return this.audioContext.decodeAudioData(arrayBuffer);
  }

  /**
   * Add audio to playlist
   * @param {AudioBuffer} buffer - Audio buffer
   * @param {Object} metadata - Audio metadata (name, duration)
   */
  addAudio(buffer, metadata = {}) {
    this.audioBuffers.push({
      buffer,
      name: metadata.name || `Track ${this.audioBuffers.length + 1}`,
      duration: buffer.duration
    });
  }

  /**
   * Remove audio from playlist
   * @param {number} index - Audio index
   */
  removeAudio(index) {
    this.audioBuffers.splice(index, 1);
    if (this.currentBufferIndex >= this.audioBuffers.length) {
      this.currentBufferIndex = Math.max(0, this.audioBuffers.length - 1);
    }
  }

  /**
   * Reorder audio in playlist
   * @param {number} fromIndex - Source index
   * @param {number} toIndex - Destination index
   */
  reorderAudio(fromIndex, toIndex) {
    const [item] = this.audioBuffers.splice(fromIndex, 1);
    this.audioBuffers.splice(toIndex, 0, item);
  }

  /**
   * Play audio
   * @param {number} index - Buffer index (optional)
   */
  play(index = null) {
    if (this.audioBuffers.length === 0) return;

    if (index !== null) {
      this.currentBufferIndex = index;
      this.pausedAt = 0;
    }

    if (this.isPlaying) {
      this.stop();
    }

    const audioData = this.audioBuffers[this.currentBufferIndex];
    if (!audioData) return;

    this.currentSource = this.audioContext.createBufferSource();
    this.currentSource.buffer = audioData.buffer;
    this.currentSource.connect(this.gainNode);

    this.currentSource.onended = () => {
      if (this.isPlaying) {
        this.playNext();
      }
    };

    const offset = this.pausedAt;
    this.currentSource.start(0, offset);
    this.startTime = this.audioContext.currentTime - offset;
    this.isPlaying = true;

    // Start progress monitoring
    this.monitorProgress();
  }

  /**
   * Pause audio
   */
  pause() {
    if (!this.isPlaying || !this.currentSource) return;

    this.pausedAt = this.audioContext.currentTime - this.startTime;
    this.currentSource.stop();
    this.currentSource = null;
    this.isPlaying = false;
  }

  /**
   * Stop audio
   */
  stop() {
    if (this.currentSource) {
      this.currentSource.stop();
      this.currentSource = null;
    }
    this.isPlaying = false;
    this.pausedAt = 0;
    this.currentBufferIndex = 0;
  }

  /**
   * Play next track
   */
  playNext() {
    this.currentBufferIndex++;
    if (this.currentBufferIndex >= this.audioBuffers.length) {
      this.currentBufferIndex = 0;
      this.onEnded?.();
      return;
    }
    this.play(this.currentBufferIndex);
  }

  /**
   * Play previous track
   */
  playPrevious() {
    this.currentBufferIndex--;
    if (this.currentBufferIndex < 0) {
      this.currentBufferIndex = this.audioBuffers.length - 1;
    }
    this.play(this.currentBufferIndex);
  }

  /**
   * Set volume
   * @param {number} volume - Volume (0-1)
   */
  setVolume(volume) {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.gainNode) {
      this.gainNode.gain.setValueAtTime(this.isMuted ? 0 : this.volume, this.audioContext.currentTime);
    }
  }

  /**
   * Toggle mute
   */
  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.gainNode) {
      this.gainNode.gain.setValueAtTime(
        this.isMuted ? 0 : this.volume,
        this.audioContext.currentTime
      );
    }
    return this.isMuted;
  }

  /**
   * Monitor progress
   */
  monitorProgress() {
    if (!this.isPlaying) return;

    const audioData = this.audioBuffers[this.currentBufferIndex];
    const currentTime = this.audioContext.currentTime - this.startTime;
    const duration = audioData.duration;

    this.onProgress?.({
      currentTime,
      duration,
      progress: currentTime / duration,
      trackIndex: this.currentBufferIndex,
      trackName: audioData.name
    });

    requestAnimationFrame(() => this.monitorProgress());
  }

  /**
   * Seek to position
   * @param {number} time - Time in seconds
   */
  seek(time) {
    if (!this.audioBuffers[this.currentBufferIndex]) return;

    const wasPlaying = this.isPlaying;
    if (wasPlaying) {
      this.pause();
    }

    this.pausedAt = Math.max(0, Math.min(time, this.audioBuffers[this.currentBufferIndex].duration));

    if (wasPlaying) {
      this.play();
    }
  }

  /**
   * Get total duration of all tracks
   * @returns {number} Total duration in seconds
   */
  getTotalDuration() {
    return this.audioBuffers.reduce((total, audio) => total + audio.duration, 0);
  }

  /**
   * Get audio list
   * @returns {Array} Audio list
   */
  getAudioList() {
    return this.audioBuffers.map((audio, index) => ({
      index,
      name: audio.name,
      duration: audio.duration
    }));
  }

  /**
   * Create media stream destination for recording
   * @returns {MediaStreamAudioDestinationNode}
   */
  createStreamDestination() {
    if (!this.audioContext) return null;
    return this.audioContext.createMediaStreamDestination();
  }

  /**
   * Connect to destination for recording
   * @param {AudioNode} destination - Destination node
   */
  connectToDestination(destination) {
    if (this.gainNode && destination) {
      this.gainNode.connect(destination);
    }
  }

  /**
   * Resume audio context (required after user interaction)
   */
  async resume() {
    if (this.audioContext && this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }
  }

  /**
   * Clear all audio
   */
  clear() {
    this.stop();
    this.audioBuffers = [];
    this.currentBufferIndex = 0;
    this.pausedAt = 0;
  }
}
