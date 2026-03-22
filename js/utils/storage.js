/**
 * LocalStorage utilities
 */

import { STORAGE_KEYS } from '../config.js';

/**
 * Save data to localStorage
 * @param {string} key - Storage key
 * @param {any} data - Data to save
 */
export function saveToStorage(key, data) {
  try {
    const serialized = JSON.stringify(data);
    localStorage.setItem(key, serialized);
    return true;
  } catch (error) {
    console.error('Failed to save to storage:', error);
    return false;
  }
}

/**
 * Load data from localStorage
 * @param {string} key - Storage key
 * @param {any} defaultValue - Default value if key doesn't exist
 * @returns {any} Parsed data or default value
 */
export function loadFromStorage(key, defaultValue = null) {
  try {
    const serialized = localStorage.getItem(key);
    if (serialized === null) {
      return defaultValue;
    }
    return JSON.parse(serialized);
  } catch (error) {
    console.error('Failed to load from storage:', error);
    return defaultValue;
  }
}

/**
 * Remove data from localStorage
 * @param {string} key - Storage key
 */
export function removeFromStorage(key) {
  try {
    localStorage.removeItem(key);
    return true;
  } catch (error) {
    console.error('Failed to remove from storage:', error);
    return false;
  }
}

/**
 * Save anime data
 * @param {Array} data - Array of anime entries
 */
export function saveAnimeData(data) {
  return saveToStorage(STORAGE_KEYS.ANIME_DATA, data);
}

/**
 * Load anime data
 * @returns {Array} Array of anime entries
 */
export function loadAnimeData() {
  return loadFromStorage(STORAGE_KEYS.ANIME_DATA, []);
}

/**
 * Save application settings
 * @param {Object} settings - Settings object
 */
export function saveSettings(settings) {
  return saveToStorage(STORAGE_KEYS.SETTINGS, settings);
}

/**
 * Load application settings
 * @returns {Object} Settings object
 */
export function loadSettings() {
  return loadFromStorage(STORAGE_KEYS.SETTINGS, {
    scrollSpeed: 100,
    volume: 0.8,
    resolution: '1080p'
  });
}

/**
 * Clear all application data
 */
export function clearAllData() {
  Object.values(STORAGE_KEYS).forEach(key => {
    removeFromStorage(key);
  });
}
