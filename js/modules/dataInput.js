/**
 * Data Input Module - Handles form CRUD, validation, and JSON import/export
 */

import { ANIME_SCHEMA } from '../config.js';
import { saveAnimeData, loadAnimeData } from '../utils/storage.js';
import { validateEntry } from '../utils/validation.js';
import { downloadJSON, loadJSON } from '../utils/fileUtils.js';

/**
 * Data Input Manager class
 */
export class DataInputManager {
  constructor() {
    this.entries = [];
    this.selectedEntryId = null;
    this.isEditing = false;

    // DOM elements
    this.entryListEl = null;
    this.formEl = null;

    // Callbacks
    this.onEntriesChange = null;
    this.onEntrySelect = null;
  }

  /**
   * Initialize the manager
   * @param {HTMLElement} entryListEl - Entry list container
   * @param {HTMLElement} formEl - Form element
   */
  init(entryListEl, formEl) {
    this.entryListEl = entryListEl;
    this.formEl = formEl;

    // Load saved data
    this.entries = loadAnimeData();
    this.render();
  }

  /**
   * Add new entry
   * @param {Object} data - Entry data
   * @returns {Object} Created entry
   */
  addEntry(data) {
    const entry = {
      id: crypto.randomUUID(),
      ...data,
      createdAt: new Date().toISOString()
    };

    const validation = validateEntry(entry);
    if (!validation.valid) {
      throw new Error(Object.values(validation.errors)[0]);
    }

    this.entries.push(entry);
    this.saveAndRender();

    return entry;
  }

  /**
   * Update entry
   * @param {string} id - Entry ID
   * @param {Object} data - Updated data
   * @returns {Object} Updated entry
   */
  updateEntry(id, data) {
    const index = this.entries.findIndex(e => e.id === id);
    if (index === -1) {
      throw new Error('Entry not found');
    }

    const updatedEntry = {
      ...this.entries[index],
      ...data,
      updatedAt: new Date().toISOString()
    };

    const validation = validateEntry(updatedEntry);
    if (!validation.valid) {
      throw new Error(Object.values(validation.errors)[0]);
    }

    this.entries[index] = updatedEntry;
    this.saveAndRender();

    return updatedEntry;
  }

  /**
   * Delete entry
   * @param {string} id - Entry ID
   */
  deleteEntry(id) {
    const index = this.entries.findIndex(e => e.id === id);
    if (index === -1) return;

    this.entries.splice(index, 1);

    if (this.selectedEntryId === id) {
      this.selectedEntryId = null;
      this.isEditing = false;
    }

    this.saveAndRender();
  }

  /**
   * Get entry by ID
   * @param {string} id - Entry ID
   * @returns {Object|null} Entry or null
   */
  getEntry(id) {
    return this.entries.find(e => e.id === id) || null;
  }

  /**
   * Get all entries
   * @returns {Array} All entries
   */
  getAllEntries() {
    return [...this.entries];
  }

  /**
   * Select entry for editing
   * @param {string} id - Entry ID
   */
  selectEntry(id) {
    this.selectedEntryId = id;
    this.isEditing = true;
    this.render();
    this.onEntrySelect?.(this.getEntry(id));
  }

  /**
   * Clear selection
   */
  clearSelection() {
    this.selectedEntryId = null;
    this.isEditing = false;
    this.render();
  }

  /**
   * Reorder entries
   * @param {number} fromIndex - Source index
   * @param {number} toIndex - Destination index
   */
  reorderEntries(fromIndex, toIndex) {
    const [entry] = this.entries.splice(fromIndex, 1);
    this.entries.splice(toIndex, 0, entry);
    this.saveAndRender();
  }

  /**
   * Import entries from JSON
   * @param {Array} data - Array of entries
   */
  importEntries(data) {
    if (!Array.isArray(data)) {
      throw new Error('Invalid data format');
    }

    const validatedEntries = [];
    const errors = [];

    data.forEach((item, index) => {
      const validation = validateEntry(item);
      if (validation.valid) {
        validatedEntries.push({
          id: item.id || crypto.randomUUID(),
          ...item
        });
      } else {
        errors.push(`Entry ${index + 1}: ${Object.values(validation.errors).join(', ')}`);
      }
    });

    if (errors.length > 0) {
      console.warn('Import warnings:', errors);
    }

    this.entries = validatedEntries;
    this.saveAndRender();

    return { imported: validatedEntries.length, errors };
  }

  /**
   * Export entries to JSON
   * @returns {string} JSON string
   */
  exportEntries() {
    return JSON.stringify(this.entries, null, 2);
  }

  /**
   * Download entries as JSON file
   */
  downloadEntries() {
    const timestamp = new Date().toISOString().slice(0, 10);
    downloadJSON(this.entries, `anime_timeline_${timestamp}.json`);
  }

  /**
   * Clear all entries
   */
  clearAll() {
    this.entries = [];
    this.selectedEntryId = null;
    this.isEditing = false;
    this.saveAndRender();
  }

  /**
   * Save to storage and render
   */
  saveAndRender() {
    saveAnimeData(this.entries);
    this.render();
    this.onEntriesChange?.(this.entries);
  }

  /**
   * Render entry list
   */
  render() {
    if (!this.entryListEl) return;

    if (this.entries.length === 0) {
      this.entryListEl.innerHTML = `
        <div class="empty-state" style="padding: var(--spacing-xl);">
          <div class="empty-state-icon">📺</div>
          <div class="empty-state-title">暂无番剧数据</div>
          <div class="empty-state-desc">点击下方按钮添加新番</div>
        </div>
      `;
      return;
    }

    this.entryListEl.innerHTML = this.entries
      .sort((a, b) => a.ranking - b.ranking)
      .map((entry, index) => `
        <div class="entry-item ${entry.id === this.selectedEntryId ? 'selected' : ''}"
             data-id="${entry.id}"
             draggable="true">
          <img class="entry-thumbnail"
               src="${entry.image}"
               alt="${entry.title}"
               onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 133%22><rect fill=%22%231a1a2e%22 width=%22100%22 height=%22133%22/><text x=%2250%22 y=%2270%22 text-anchor=%22middle%22 fill=%22%23a0a0a0%22 font-size=%2212%22>No Image</text></svg>'">
          <div class="entry-info">
            <div class="entry-rank">第${entry.ranking}位</div>
            <div class="entry-title">${entry.title}</div>
            <div class="entry-genre">${entry.genre}</div>
          </div>
          <div class="entry-actions">
            <button class="btn btn-ghost btn-icon edit-btn" title="编辑" data-id="${entry.id}">✏️</button>
            <button class="btn btn-ghost btn-icon delete-btn" title="删除" data-id="${entry.id}">🗑️</button>
          </div>
        </div>
      `)
      .join('');
  }

  /**
   * Get form data from form element
   * @param {HTMLFormElement} formEl - Form element
   * @returns {Object} Form data
   */
  getFormData(formEl) {
    const formData = new FormData(formEl);
    const data = {};

    for (const [key, value] of formData.entries()) {
      if (key === 'ranking') {
        data[key] = parseInt(value, 10);
      } else {
        data[key] = value;
      }
    }

    return data;
  }

  /**
   * Populate form with entry data
   * @param {HTMLFormElement} formEl - Form element
   * @param {Object} entry - Entry data
   */
  populateForm(formEl, entry) {
    const fields = ['ranking', 'title', 'image', 'airDate', 'genre', 'adaptationType', 'studio', 'voiceActors', 'synopsis'];

    fields.forEach(field => {
      const input = formEl.querySelector(`#${field}`);
      if (input && entry[field] !== undefined) {
        if (field === 'airDate' && entry[field]) {
          input.value = entry[field].slice(0, 10);
        } else {
          input.value = entry[field];
        }
      }
    });

    // Update adaptation type buttons
    const adaptBtns = formEl.querySelectorAll('.adaptation-type-btn');
    adaptBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.type === entry.adaptationType);
    });

    // Update image preview
    if (entry.image) {
      const preview = formEl.querySelector('#imagePreview');
      const placeholder = formEl.querySelector('#imagePlaceholder');
      const actions = formEl.querySelector('#imageActions');
      const uploadArea = formEl.querySelector('#imageUploadArea');

      if (preview && placeholder && actions && uploadArea) {
        preview.src = entry.image;
        preview.style.display = 'block';
        placeholder.style.display = 'none';
        actions.style.display = 'flex';
        uploadArea.classList.add('has-image');
      }
    }
  }
}
