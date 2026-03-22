/**
 * Canvas Renderer - Handles canvas rendering with image caching
 */

import { CARD, CANVAS, IMAGE, THEME } from '../config.js';

/**
 * Image cache with LRU eviction
 */
class ImageCache {
  constructor(maxSize = IMAGE.CACHE_SIZE) {
    this.cache = new Map();
    this.maxSize = maxSize;
    this.pendingLoads = new Map();
  }

  /**
   * Load image from URL or data URI
   * @param {string} url - Image URL or data URI
   * @returns {Promise<HTMLImageElement>}
   */
  async load(url) {
    // Return cached image if exists
    if (this.cache.has(url)) {
      const img = this.cache.get(url);
      // Move to end (most recently used)
      this.cache.delete(url);
      this.cache.set(url, img);
      return img;
    }

    // Check if load is already in progress
    if (this.pendingLoads.has(url)) {
      return this.pendingLoads.get(url);
    }

    // Start new load
    const loadPromise = new Promise((resolve, reject) => {
      const img = new Image();
      // blob URL 和 data URL 不需要 crossOrigin
      if (!url.startsWith('blob:') && !url.startsWith('data:')) {
        img.crossOrigin = 'anonymous';
      }

      // 设置 referrerPolicy 以绕过防盗链
      img.referrerPolicy = 'no-referrer';

      img.onload = () => {
        this.evictIfNeeded();
        this.cache.set(url, img);
        this.pendingLoads.delete(url);
        resolve(img);
      };

      img.onerror = () => {
        this.pendingLoads.delete(url);
        reject(new Error(`Failed to load image: ${url}`));
      };

      img.src = url;
    });

    this.pendingLoads.set(url, loadPromise);
    return loadPromise;
  }

  /**
   * Evict oldest entries if cache is full
   */
  evictIfNeeded() {
    while (this.cache.size >= this.maxSize) {
      const firstKey = this.cache.keys().next().value;
      this.cache.delete(firstKey);
    }
  }

  /**
   * Clear cache
   */
  clear() {
    this.cache.clear();
    this.pendingLoads.clear();
  }

  /**
   * Get cache size
   */
  get size() {
    return this.cache.size;
  }
}

/**
 * Canvas Renderer class
 */
export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.imageCache = new ImageCache();
    this.prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /**
   * Clear canvas
   */
  clear() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  /**
   * Fill background - pure black
   * @param {string} color - Background color
   */
  fillBackground(color = '#000000') {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }

  /**
   * Draw background image
   * @param {HTMLImageElement|string} image - Image element or URL
   */
  async drawBackgroundImage(image) {
    let img;
    if (typeof image === 'string') {
      img = await this.imageCache.load(image);
    } else {
      img = image;
    }

    // Cover entire canvas
    const scale = Math.max(this.canvas.width / img.width, this.canvas.height / img.height);
    const width = img.width * scale;
    const height = img.height * scale;
    const x = (this.canvas.width - width) / 2;
    const y = (this.canvas.height - height) / 2;

    this.ctx.drawImage(img, x, y, width, height);
  }

  /**
   * Draw a card
   * @param {Object} entry - Anime entry data
   * @param {number} x - X position
   * @param {number} y - Y position
   * @param {number} alpha - Opacity (0-1)
   */
  async drawCard(entry, x, y, alpha = 1) {
    const ctx = this.ctx;
    const { WIDTH, HEIGHT, PADDING, IMAGE_RATIO, IMAGE_HEIGHT } = CARD;

    // Save context state
    ctx.save();

    // Apply alpha
    ctx.globalAlpha = alpha;

    // Draw card background - pure black with subtle gradient
    const gradient = ctx.createLinearGradient(x, y, x, y + HEIGHT);
    gradient.addColorStop(0, '#111111');
    gradient.addColorStop(1, '#0a0a0a');

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.roundRect(x, y, WIDTH, HEIGHT, 4);
    ctx.fill();

    // Draw border - subtle gold
    ctx.strokeStyle = 'rgba(212, 168, 83, 0.15)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Draw image - 使用配置的图片高度
    const imageWidth = WIDTH - 20;
    const imageHeight = IMAGE_HEIGHT || (imageWidth * IMAGE_RATIO);
    const imageX = x + 10;
    const imageY = y + 10;

    try {
      const img = await this.imageCache.load(entry.image);
      ctx.drawImage(img, imageX, imageY, imageWidth, imageHeight);
    } catch (error) {
      // Draw placeholder
      ctx.fillStyle = '#1a1a1a';
      ctx.fillRect(imageX, imageY, imageWidth, imageHeight);
      ctx.fillStyle = '#444444';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('无图片', imageX + imageWidth / 2, imageY + imageHeight / 2);
    }

    // Draw ranking badge - gold accent
    const badgeRadius = 14;
    const badgeX = x + 16;
    const badgeY = y + 16;

    let badgeGradient;
    if (entry.ranking === 1) {
      badgeGradient = ctx.createLinearGradient(badgeX - badgeRadius, badgeY - badgeRadius, badgeX + badgeRadius, badgeY + badgeRadius);
      badgeGradient.addColorStop(0, '#f5c842');
      badgeGradient.addColorStop(1, '#d4a853');
    } else if (entry.ranking === 2) {
      badgeGradient = ctx.createLinearGradient(badgeX - badgeRadius, badgeY - badgeRadius, badgeX + badgeRadius, badgeY + badgeRadius);
      badgeGradient.addColorStop(0, '#888888');
      badgeGradient.addColorStop(1, '#666666');
    } else if (entry.ranking === 3) {
      badgeGradient = ctx.createLinearGradient(badgeX - badgeRadius, badgeY - badgeRadius, badgeX + badgeRadius, badgeY + badgeRadius);
      badgeGradient.addColorStop(0, '#a0522d');
      badgeGradient.addColorStop(1, '#8b4513');
    } else {
      // Default - subtle gold outline on black
      badgeGradient = ctx.createLinearGradient(badgeX - badgeRadius, badgeY - badgeRadius, badgeX + badgeRadius, badgeY + badgeRadius);
      badgeGradient.addColorStop(0, '#1a1a1a');
      badgeGradient.addColorStop(1, '#111111');
    }

    ctx.fillStyle = badgeGradient;
    ctx.beginPath();
    ctx.arc(badgeX, badgeY, badgeRadius, 0, Math.PI * 2);
    ctx.fill();

    // Add border for default ranking
    if (entry.ranking > 3) {
      ctx.strokeStyle = 'rgba(212, 168, 83, 0.5)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.fillStyle = entry.ranking <= 2 ? '#000' : '#d4a853';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(entry.ranking.toString(), badgeX, badgeY);

    // Draw title
    const titleY = imageY + imageHeight + 24;
    ctx.fillStyle = '#ffffff';
    ctx.font = '500 16px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const maxWidth = WIDTH - 20;
    const title = this.truncateText(ctx, entry.title, maxWidth);
    ctx.fillText(title, x + 10, titleY);

    // Draw genre tag - subtle gold accent
    const genreY = titleY + 28;
    ctx.fillStyle = 'rgba(212, 168, 83, 0.15)';
    const genreWidth = ctx.measureText(entry.genre || '').width + 14;
    ctx.beginPath();
    ctx.roundRect(x + 10, genreY, genreWidth, 20, 2);
    ctx.fill();

    ctx.fillStyle = '#d4a853';
    ctx.font = '11px sans-serif';
    ctx.fillText(entry.genre || '', x + 17, genreY + 5);

    // Draw adaptation type tag
    if (entry.adaptationType) {
      const adaptY = genreY + 26;
      let adaptColor;
      switch (entry.adaptationType) {
        case '小说改':
          adaptColor = 'rgba(212, 168, 83, 0.15)';
          break;
        case '漫画改':
          adaptColor = 'rgba(201, 123, 132, 0.15)';
          break;
        default:
          adaptColor = 'rgba(136, 136, 136, 0.15)';
      }
      ctx.fillStyle = adaptColor;
      const adaptWidth = ctx.measureText(entry.adaptationType).width + 14;
      ctx.beginPath();
      ctx.roundRect(x + 10, adaptY, adaptWidth, 20, 2);
      ctx.fill();
      ctx.fillStyle = '#888888';
      ctx.font = '11px sans-serif';
      ctx.fillText(entry.adaptationType, x + 17, adaptY + 5);
    }

    // Restore context
    ctx.restore();
  }

  /**
   * Truncate text to fit width
   */
  truncateText(ctx, text, maxWidth) {
    if (ctx.measureText(text).width <= maxWidth) {
      return text;
    }
    let truncated = text;
    while (ctx.measureText(truncated + '...').width > maxWidth && truncated.length > 0) {
      truncated = truncated.slice(0, -1);
    }
    return truncated + '...';
  }

  /**
   * Load multiple images in batches
   * @param {string[]} urls - Array of image URLs
   */
  async loadImages(urls) {
    const results = [];
    for (let i = 0; i < urls.length; i += IMAGE.BATCH_LOAD_SIZE) {
      const batch = urls.slice(i, i + IMAGE.BATCH_LOAD_SIZE);
      const batchResults = await Promise.allSettled(
        batch.map(url => this.imageCache.load(url))
      );
      results.push(...batchResults);
    }
    return results;
  }

  /**
   * Get canvas as blob
   * @param {string} type - MIME type
   * @param {number} quality - Quality (0-1)
   * @returns {Promise<Blob>}
   */
  toBlob(type = 'image/webp', quality = 0.92) {
    return new Promise((resolve) => {
      this.canvas.toBlob(resolve, type, quality);
    });
  }

  /**
   * Get canvas as data URL
   * @param {string} type - MIME type
   * @param {number} quality - Quality (0-1)
   * @returns {string}
   */
  toDataURL(type = 'image/webp', quality = 0.92) {
    return this.canvas.toDataURL(type, quality);
  }
}

// Export singleton image cache
export const imageCache = new ImageCache();
