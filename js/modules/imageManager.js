/**
 * Image Manager Module - Handles image upload, URL loading, and cropping
 */

import { IMAGE } from '../config.js';
import { validateImageFile, validateUrl } from '../utils/validation.js';
import { readAsDataURL, createObjectURL, revokeObjectURL } from '../utils/fileUtils.js';

/**
 * Image Manager class
 */
export class ImageManager {
  constructor() {
    this.currentImage = null;
    this.imageUrl = null;
    this.objectUrl = null;

    // DOM elements
    this.uploadArea = null;
    this.fileInput = null;
    this.previewImg = null;
    this.placeholderEl = null;
    this.actionsEl = null;

    // Callbacks
    this.onImageLoad = null;
    this.onImageError = null;
  }

  /**
   * Initialize the manager
   * @param {Object} elements - DOM elements
   */
  init(elements) {
    this.uploadArea = elements.uploadArea;
    this.fileInput = elements.fileInput;
    this.previewImg = elements.previewImg;
    this.placeholderEl = elements.placeholderEl;
    this.actionsEl = elements.actionsEl;

    this.setupDragDrop();
    this.setupClickUpload();
  }

  /**
   * Setup drag and drop
   */
  setupDragDrop() {
    if (!this.uploadArea) return;

    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
      this.uploadArea.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
      });
    });

    ['dragenter', 'dragover'].forEach(eventName => {
      this.uploadArea.addEventListener(eventName, () => {
        this.uploadArea.classList.add('dragover');
      });
    });

    ['dragleave', 'drop'].forEach(eventName => {
      this.uploadArea.addEventListener(eventName, () => {
        this.uploadArea.classList.remove('dragover');
      });
    });

    this.uploadArea.addEventListener('drop', (e) => {
      const files = e.dataTransfer.files;
      if (files.length > 0) {
        this.handleFile(files[0]);
      }
    });
  }

  /**
   * Setup click upload
   */
  setupClickUpload() {
    if (!this.uploadArea || !this.fileInput) return;

    this.uploadArea.addEventListener('click', (e) => {
      if (!e.target.closest('.btn')) {
        this.fileInput.click();
      }
    });

    this.fileInput.addEventListener('change', (e) => {
      if (e.target.files.length > 0) {
        this.handleFile(e.target.files[0]);
      }
    });
  }

  /**
   * Handle file upload
   * @param {File} file - Image file
   */
  async handleFile(file) {
    const validation = validateImageFile(file, {
      maxSize: IMAGE.MAX_FILE_SIZE,
      acceptedTypes: IMAGE.ACCEPTED_TYPES
    });

    if (!validation.valid) {
      this.onImageError?.(validation.error);
      return;
    }

    try {
      // Revoke previous object URL
      if (this.objectUrl) {
        revokeObjectURL(this.objectUrl);
      }

      // Create object URL for local file
      this.objectUrl = createObjectURL(file);
      await this.loadImage(this.objectUrl);
    } catch (error) {
      this.onImageError?.('图片加载失败');
    }
  }

  /**
   * Load image from URL
   * @param {string} url - Image URL
   */
  async loadFromUrl(url) {
    const validation = validateUrl(url);
    if (!validation.valid) {
      this.onImageError?.(validation.error);
      return;
    }

    try {
      await this.loadImage(url);
    } catch (error) {
      this.onImageError?.('图片加载失败，请检查URL是否正确');
    }
  }

  /**
   * Load image and display preview
   * @param {string} src - Image source (URL or data URI)
   */
  async loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.referrerPolicy = 'no-referrer';

      img.onload = () => {
        this.currentImage = img;
        this.imageUrl = src;
        this.showPreview(src);
        this.onImageLoad?.(src);
        resolve(src);
      };

      img.onerror = () => {
        reject(new Error('Failed to load image'));
      };

      img.src = src;
    });
  }

  /**
   * Show image preview
   * @param {string} src - Image source
   */
  showPreview(src) {
    if (!this.previewImg || !this.placeholderEl || !this.actionsEl || !this.uploadArea) return;

    this.previewImg.src = src;
    this.previewImg.style.display = 'block';
    this.placeholderEl.style.display = 'none';
    this.actionsEl.style.display = 'flex';
    this.uploadArea.classList.add('has-image');
  }

  /**
   * Clear image
   */
  clearImage() {
    if (this.objectUrl) {
      revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }

    this.currentImage = null;
    this.imageUrl = null;

    if (this.previewImg) {
      this.previewImg.src = '';
      this.previewImg.style.display = 'none';
    }

    if (this.placeholderEl) {
      this.placeholderEl.style.display = 'flex';
    }

    if (this.actionsEl) {
      this.actionsEl.style.display = 'none';
    }

    if (this.uploadArea) {
      this.uploadArea.classList.remove('has-image');
    }

    if (this.fileInput) {
      this.fileInput.value = '';
    }
  }

  /**
   * Get current image URL
   * @returns {string|null} Image URL
   */
  getImageUrl() {
    return this.imageUrl;
  }

  /**
   * Check if image is loaded
   * @returns {boolean} True if image is loaded
   */
  hasImage() {
    return this.imageUrl !== null;
  }

  /**
   * Resize image to fit constraints
   * @param {HTMLImageElement} img - Image element
   * @param {number} maxWidth - Maximum width
   * @param {number} maxHeight - Maximum height
   * @returns {string} Data URL of resized image
   */
  resizeImage(img, maxWidth = IMAGE.MAX_WIDTH, maxHeight = IMAGE.MAX_HEIGHT) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    let { width, height } = img;

    // Calculate new dimensions maintaining aspect ratio
    if (width > maxWidth || height > maxHeight) {
      const ratio = Math.min(maxWidth / width, maxHeight / height);
      width = width * ratio;
      height = height * ratio;
    }

    canvas.width = width;
    canvas.height = height;

    ctx.drawImage(img, 0, 0, width, height);

    return canvas.toDataURL('image/webp', 0.9);
  }

  /**
   * Crop image to specific aspect ratio
   * @param {HTMLImageElement} img - Image element
   * @param {number} aspectRatio - Target aspect ratio (width/height)
   * @returns {string} Data URL of cropped image
   */
  cropToAspectRatio(img, aspectRatio = 3 / 4) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    const imgAspect = img.width / img.height;
    let cropWidth, cropHeight, cropX, cropY;

    if (imgAspect > aspectRatio) {
      // Image is wider, crop sides
      cropHeight = img.height;
      cropWidth = img.height * aspectRatio;
      cropX = (img.width - cropWidth) / 2;
      cropY = 0;
    } else {
      // Image is taller, crop top/bottom
      cropWidth = img.width;
      cropHeight = img.width / aspectRatio;
      cropX = 0;
      cropY = (img.height - cropHeight) / 2;
    }

    canvas.width = cropWidth;
    canvas.height = cropHeight;

    ctx.drawImage(img, cropX, cropY, cropWidth, cropHeight, 0, 0, cropWidth, cropHeight);

    return canvas.toDataURL('image/webp', 0.9);
  }
}
