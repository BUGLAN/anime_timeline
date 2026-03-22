/**
 * File handling utilities
 */

/**
 * Read file as Data URL
 * @param {File} file - File object
 * @returns {Promise<string>} Data URL string
 */
export function readAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

/**
 * Read file as ArrayBuffer
 * @param {File} file - File object
 * @returns {Promise<ArrayBuffer>} ArrayBuffer
 */
export function readAsArrayBuffer(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsArrayBuffer(file);
  });
}

/**
 * Read file as text
 * @param {File} file - File object
 * @returns {Promise<string>} Text content
 */
export function readAsText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsText(file);
  });
}

/**
 * Download a blob as file
 * @param {Blob} blob - Blob to download
 * @param {string} filename - Filename for download
 */
export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Download JSON data as file
 * @param {any} data - Data to download
 * @param {string} filename - Filename for download
 */
export function downloadJSON(data, filename) {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  downloadBlob(blob, filename);
}

/**
 * Load JSON file
 * @param {File} file - JSON file
 * @returns {Promise<any>} Parsed JSON data
 */
export function loadJSON(file) {
  return readAsText(file).then(text => JSON.parse(text));
}

/**
 * Create object URL from file
 * @param {File} file - File object
 * @returns {string} Object URL
 */
export function createObjectURL(file) {
  return URL.createObjectURL(file);
}

/**
 * Revoke object URL
 * @param {string} url - Object URL to revoke
 */
export function revokeObjectURL(url) {
  URL.revokeObjectURL(url);
}

/**
 * Get file extension
 * @param {string} filename - Filename
 * @returns {string} File extension (lowercase, without dot)
 */
export function getFileExtension(filename) {
  const match = filename.match(/\.([^.]+)$/);
  return match ? match[1].toLowerCase() : '';
}

/**
 * Generate unique filename
 * @param {string} baseName - Base name
 * @param {string} extension - File extension
 * @returns {string} Unique filename
 */
export function generateUniqueFilename(baseName, extension) {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substr(2, 6);
  return `${baseName}_${timestamp}_${random}.${extension}`;
}

/**
 * Check if file type is image
 * @param {string} type - MIME type
 * @returns {boolean} True if image type
 */
export function isImageType(type) {
  return ['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(type);
}

/**
 * Check if file type is audio
 * @param {string} type - MIME type
 * @returns {boolean} True if audio type
 */
export function isAudioType(type) {
  return ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg'].includes(type);
}
