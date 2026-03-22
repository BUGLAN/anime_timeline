/**
 * Form validation utilities
 */

import { ANIME_SCHEMA } from '../config.js';

/**
 * Validate a single field
 * @param {string} fieldName - Field name
 * @param {any} value - Field value
 * @returns {Object} Validation result { valid: boolean, error: string|null }
 */
export function validateField(fieldName, value) {
  const schema = ANIME_SCHEMA[fieldName];
  if (!schema) {
    return { valid: true, error: null };
  }

  // Check required
  if (schema.required && (value === null || value === undefined || value === '')) {
    return { valid: false, error: `${schema.label}为必填项` };
  }

  // Skip further validation if not required and empty
  if (!schema.required && (value === null || value === undefined || value === '')) {
    return { valid: true, error: null };
  }

  // Type validation
  switch (schema.type) {
    case 'number':
      if (isNaN(Number(value))) {
        return { valid: false, error: `${schema.label}必须是数字` };
      }
      if (schema.min !== undefined && Number(value) < schema.min) {
        return { valid: false, error: `${schema.label}不能小于${schema.min}` };
      }
      break;

    case 'string':
      if (typeof value !== 'string') {
        return { valid: false, error: `${schema.label}必须是文本` };
      }
      if (schema.maxLength && value.length > schema.maxLength) {
        return { valid: false, error: `${schema.label}不能超过${schema.maxLength}个字符` };
      }
      if (schema.pattern && !schema.pattern.test(value)) {
        return { valid: false, error: `${schema.label}格式不正确` };
      }
      break;

    case 'enum':
      if (!schema.options.includes(value)) {
        return { valid: false, error: `${schema.label}必须是: ${schema.options.join(', ')}` };
      }
      break;
  }

  return { valid: true, error: null };
}

/**
 * Validate an entire anime entry
 * @param {Object} entry - Anime entry object
 * @returns {Object} Validation result { valid: boolean, errors: Object }
 */
export function validateEntry(entry) {
  const errors = {};
  let valid = true;

  for (const [fieldName, schema] of Object.entries(ANIME_SCHEMA)) {
    const result = validateField(fieldName, entry[fieldName]);
    if (!result.valid) {
      valid = false;
      errors[fieldName] = result.error;
    }
  }

  return { valid, errors };
}

/**
 * Validate image file
 * @param {File} file - Image file
 * @param {Object} options - Validation options
 * @returns {Object} Validation result { valid: boolean, error: string|null }
 */
export function validateImageFile(file, options = {}) {
  const { maxSize = 10 * 1024 * 1024, acceptedTypes = ['image/jpeg', 'image/png', 'image/webp'] } = options;

  if (!file) {
    return { valid: false, error: '请选择图片文件' };
  }

  if (!acceptedTypes.includes(file.type)) {
    return { valid: false, error: '只支持 JPG, PNG, WebP 格式' };
  }

  if (file.size > maxSize) {
    return { valid: false, error: `文件大小不能超过 ${Math.round(maxSize / 1024 / 1024)}MB` };
  }

  return { valid: true, error: null };
}

/**
 * Validate audio file
 * @param {File} file - Audio file
 * @param {Object} options - Validation options
 * @returns {Object} Validation result { valid: boolean, error: string|null }
 */
export function validateAudioFile(file, options = {}) {
  const { maxSize = 50 * 1024 * 1024, acceptedTypes = ['audio/mpeg', 'audio/mp3', 'audio/wav'] } = options;

  if (!file) {
    return { valid: false, error: '请选择音频文件' };
  }

  if (!acceptedTypes.includes(file.type) && !file.name.match(/\.(mp3|wav)$/i)) {
    return { valid: false, error: '只支持 MP3, WAV 格式' };
  }

  if (file.size > maxSize) {
    return { valid: false, error: `文件大小不能超过 ${Math.round(maxSize / 1024 / 1024)}MB` };
  }

  return { valid: true, error: null };
}

/**
 * Validate URL
 * @param {string} url - URL string
 * @returns {Object} Validation result { valid: boolean, error: string|null }
 */
export function validateUrl(url) {
  if (!url || url.trim() === '') {
    return { valid: false, error: 'URL不能为空' };
  }

  try {
    new URL(url);
    return { valid: true, error: null };
  } catch {
    return { valid: false, error: 'URL格式不正确' };
  }
}
