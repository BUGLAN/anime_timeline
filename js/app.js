/**
 * Main Application - Orchestrates all modules
 */

import { DataInputManager } from './modules/dataInput.js';
import { ImageManager } from './modules/imageManager.js';
import { ScrollController } from './modules/scrollController.js';
import { PreviewManager } from './modules/preview.js';
import { VideoExporter } from './modules/videoExport.js';
import { formatDuration } from './utils/format.js';

/**
 * Main Application class
 */
class App {
  constructor() {
    // Module instances
    this.dataInput = new DataInputManager();
    this.imageManager = new ImageManager();
    this.scrollController = null;
    this.preview = new PreviewManager();
    this.videoExporter = new VideoExporter();

    // DOM elements cache
    this.elements = {};

    // State
    this.currentEditingId = null;
  }

  /**
   * Initialize the application
   */
  async init() {
    this.cacheElements();
    this.initModules();
    this.setupEventListeners();
    this.updateUI();

    console.log('Anime Timeline initialized');
  }

  /**
   * Cache DOM elements
   */
  cacheElements() {
    this.elements = {
      // Entry list
      entryList: document.getElementById('entryList'),
      addEntryBtn: document.getElementById('addEntryBtn'),

      // Form
      entryForm: document.getElementById('entryForm'),
      formTitle: document.getElementById('formTitle'),
      imageUploadArea: document.getElementById('imageUploadArea'),
      imageInput: document.getElementById('imageInput'),
      imagePreview: document.getElementById('imagePreview'),
      imagePlaceholder: document.getElementById('imagePlaceholder'),
      imageActions: document.getElementById('imageActions'),
      changeImageBtn: document.getElementById('changeImageBtn'),
      removeImageBtn: document.getElementById('removeImageBtn'),
      imageUrl: document.getElementById('imageUrl'),
      loadUrlBtn: document.getElementById('loadUrlBtn'),
      ranking: document.getElementById('ranking'),
      title: document.getElementById('title'),
      airDate: document.getElementById('airDate'),
      genre: document.getElementById('genre'),
      adaptationType: document.getElementById('adaptationType'),
      studio: document.getElementById('studio'),
      voiceActors: document.getElementById('voiceActors'),
      synopsis: document.getElementById('synopsis'),
      synopsisCount: document.getElementById('synopsisCount'),
      cancelBtn: document.getElementById('cancelBtn'),
      saveBtn: document.getElementById('saveBtn'),

      // Import/Export
      importBtn: document.getElementById('importBtn'),
      exportBtn: document.getElementById('exportBtn'),
      importInput: document.getElementById('importInput'),
      loadSampleBtn: document.getElementById('loadSampleBtn'),

      // Preview
      previewContainer: document.getElementById('previewContainer'),
      previewCanvas: document.getElementById('previewCanvas'),
      previewEmpty: document.getElementById('previewEmpty'),
      fullscreenBtn: document.getElementById('fullscreenBtn'),
      fullscreenExitBtn: document.getElementById('fullscreenExitBtn'),
      entryCount: document.getElementById('entryCount'),
      estimatedDuration: document.getElementById('estimatedDuration'),

      // Controls
      playBtn: document.getElementById('playBtn'),
      prevBtn: document.getElementById('prevBtn'),
      nextBtn: document.getElementById('nextBtn'),
      progressBar: document.getElementById('progressBar'),
      progressFill: document.getElementById('progressFill'),
      progressHandle: document.getElementById('progressHandle'),
      currentTime: document.getElementById('currentTime'),
      totalTime: document.getElementById('totalTime'),
      speedSlider: document.getElementById('speedSlider'),
      speedValue: document.getElementById('speedValue'),

      // Export
      exportWebMBtn: document.getElementById('exportWebMBtn'),
      exportMP4Btn: document.getElementById('exportMP4Btn'),

      // Modal
      exportModal: document.getElementById('exportModal'),
      exportStatus: document.getElementById('exportStatus'),
      exportProgressFill: document.getElementById('exportProgressFill'),
      exportPercentage: document.getElementById('exportPercentage'),
      cancelExportBtn: document.getElementById('cancelExportBtn'),

      // Toast
      toastContainer: document.getElementById('toastContainer')
    };
  }

  /**
   * Initialize modules
   */
  async initModules() {
    // Initialize data input
    this.dataInput.init(this.elements.entryList, this.elements.entryForm);
    this.dataInput.onEntriesChange = (entries) => this.handleEntriesChange(entries);
    this.dataInput.onEntrySelect = (entry) => this.handleEntrySelect(entry);

    // Initialize image manager
    this.imageManager.init({
      uploadArea: this.elements.imageUploadArea,
      fileInput: this.elements.imageInput,
      previewImg: this.elements.imagePreview,
      placeholderEl: this.elements.imagePlaceholder,
      actionsEl: this.elements.imageActions
    });
    this.imageManager.onImageLoad = (url) => this.handleImageLoad(url);
    this.imageManager.onImageError = (error) => this.showToast(error, 'error');

    // Initialize preview
    this.preview.init({
      canvas: this.elements.previewCanvas,
      containerEl: this.elements.previewContainer,
      emptyStateEl: this.elements.previewEmpty,
      fullscreenBtn: this.elements.fullscreenBtn,
      fullscreenExitBtn: this.elements.fullscreenExitBtn
    });
    this.preview.onRender = (data) => this.handleRender(data);

    // Initialize scroll controller
    this.scrollController = new ScrollController(this.preview.getAnimator());
    this.scrollController.init({
      speedSlider: this.elements.speedSlider,
      speedValueEl: this.elements.speedValue,
      playBtn: this.elements.playBtn,
      prevBtn: this.elements.prevBtn,
      nextBtn: this.elements.nextBtn,
      progressBar: this.elements.progressBar,
      progressFill: this.elements.progressFill,
      progressHandle: this.elements.progressHandle,
      currentTimeEl: this.elements.currentTime,
      totalTimeEl: this.elements.totalTime
    });
    this.scrollController.onPlayStateChange = (isPlaying) => this.handlePlayStateChange(isPlaying);

    // Initialize video exporter
    this.videoExporter.init(
      {
        modalEl: this.elements.exportModal,
        statusEl: this.elements.exportStatus,
        progressFillEl: this.elements.exportProgressFill,
        percentageEl: this.elements.exportPercentage,
        cancelBtn: this.elements.cancelExportBtn
      },
      this.elements.previewCanvas
    );
  }

  /**
   * Setup event listeners
   */
  setupEventListeners() {
    // Add entry button
    this.elements.addEntryBtn?.addEventListener('click', () => this.showAddForm());

    // Form submission
    this.elements.entryForm?.addEventListener('submit', (e) => this.handleFormSubmit(e));

    // Cancel button
    this.elements.cancelBtn?.addEventListener('click', () => this.hideForm());

    // Image buttons
    this.elements.changeImageBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.elements.imageInput?.click();
    });

    this.elements.removeImageBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.imageManager.clearImage();
    });

    // Load image from URL
    this.elements.loadUrlBtn?.addEventListener('click', () => {
      const url = this.elements.imageUrl?.value.trim();
      if (url) {
        this.imageManager.loadFromUrl(url);
      }
    });

    // Adaptation type buttons
    document.querySelectorAll('.adaptation-type-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.adaptation-type-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        if (this.elements.adaptationType) {
          this.elements.adaptationType.value = btn.dataset.type;
        }
      });
    });

    // Synopsis counter
    this.elements.synopsis?.addEventListener('input', () => {
      if (this.elements.synopsisCount) {
        this.elements.synopsisCount.textContent = this.elements.synopsis.value.length;
      }
    });

    // Entry list clicks (edit/delete)
    this.elements.entryList?.addEventListener('click', (e) => {
      const editBtn = e.target.closest('.edit-btn');
      const deleteBtn = e.target.closest('.delete-btn');
      const entryItem = e.target.closest('.entry-item');

      if (deleteBtn) {
        const id = deleteBtn.dataset.id;
        this.dataInput.deleteEntry(id);
        this.updatePreview();
      } else if (editBtn) {
        const id = editBtn.dataset.id;
        this.showEditForm(id);
      } else if (entryItem) {
        const id = entryItem.dataset.id;
        this.dataInput.selectEntry(id);
      }
    });

    // Import/Export
    this.elements.importBtn?.addEventListener('click', () => {
      this.elements.importInput?.click();
    });

    this.elements.importInput?.addEventListener('change', (e) => {
      this.handleImport(e);
    });

    this.elements.exportBtn?.addEventListener('click', () => {
      this.dataInput.downloadEntries();
      this.showToast('数据已导出', 'success');
    });

    // Load sample data
    this.elements.loadSampleBtn?.addEventListener('click', () => {
      this.loadSampleData();
    });

    // Export buttons
    this.elements.exportWebMBtn?.addEventListener('click', () => this.handleWebMExport());
    this.elements.exportMP4Btn?.addEventListener('click', () => this.handleMP4Export());
  }

  /**
   * Show add form
   */
  showAddForm() {
    this.currentEditingId = null;
    this.resetForm();

    if (this.elements.formTitle) {
      this.elements.formTitle.textContent = '添加新番';
    }

    if (this.elements.entryForm) {
      this.elements.entryForm.style.display = 'block';
    }

    // Set next ranking
    const entries = this.dataInput.getAllEntries();
    const nextRanking = entries.length > 0
      ? Math.max(...entries.map(e => e.ranking)) + 1
      : 1;

    if (this.elements.ranking) {
      this.elements.ranking.value = nextRanking;
    }
  }

  /**
   * Show edit form
   * @param {string} id - Entry ID
   */
  showEditForm(id) {
    const entry = this.dataInput.getEntry(id);
    if (!entry) return;

    this.currentEditingId = id;
    this.dataInput.populateForm(this.elements.entryForm, entry);
    this.imageManager.loadImage(entry.image).catch(() => {});

    if (this.elements.formTitle) {
      this.elements.formTitle.textContent = '编辑番剧';
    }

    if (this.elements.entryForm) {
      this.elements.entryForm.style.display = 'block';
    }
  }

  /**
   * Hide form
   */
  hideForm() {
    if (this.elements.entryForm) {
      this.elements.entryForm.style.display = 'none';
    }

    this.imageManager.clearImage();
    this.dataInput.clearSelection();
    this.currentEditingId = null;
  }

  /**
   * Reset form
   */
  resetForm() {
    if (this.elements.entryForm) {
      this.elements.entryForm.reset();
    }

    document.querySelectorAll('.adaptation-type-btn').forEach(b => b.classList.remove('active'));
    this.imageManager.clearImage();

    if (this.elements.synopsisCount) {
      this.elements.synopsisCount.textContent = '0';
    }
  }

  /**
   * Handle form submission
   * @param {Event} e - Submit event
   */
  async handleFormSubmit(e) {
    e.preventDefault();

    const imageUrl = this.imageManager.getImageUrl();
    if (!imageUrl) {
      this.showToast('请上传主图', 'error');
      return;
    }

    const data = {
      ranking: parseInt(this.elements.ranking?.value, 10),
      title: this.elements.title?.value.trim(),
      image: imageUrl,
      airDate: this.elements.airDate?.value,
      genre: this.elements.genre?.value.trim(),
      adaptationType: this.elements.adaptationType?.value,
      studio: this.elements.studio?.value.trim() || null,
      voiceActors: this.elements.voiceActors?.value.trim() || null,
      synopsis: this.elements.synopsis?.value.trim() || null
    };

    try {
      if (this.currentEditingId) {
        this.dataInput.updateEntry(this.currentEditingId, data);
        this.showToast('已更新', 'success');
      } else {
        this.dataInput.addEntry(data);
        this.showToast('已添加', 'success');
      }

      this.hideForm();
      this.updatePreview();
    } catch (error) {
      this.showToast(error.message, 'error');
    }
  }

  /**
   * Handle entries change
   * @param {Array} entries - Updated entries
   */
  handleEntriesChange(entries) {
    this.updateUI();
  }

  /**
   * Handle entry select
   * @param {Object} entry - Selected entry
   */
  handleEntrySelect(entry) {
    if (entry) {
      this.showEditForm(entry.id);
    }
  }

  /**
   * Handle image load
   * @param {string} url - Image URL
   */
  handleImageLoad(url) {
    console.log('Image loaded:', url);
  }

  /**
   * Handle render callback
   * @param {Object} data - Render data
   */
  handleRender(data) {
    if (data.progress !== undefined) {
      this.scrollController.updateProgress(data.progress, data.time);
    }

    if (data.complete) {
      this.scrollController.stop();
    }
  }

  /**
   * Handle play state change
   * @param {boolean} isPlaying - Playing state
   */
  handlePlayStateChange(isPlaying) {
    if (this.elements.playBtn) {
      this.elements.playBtn.classList.toggle('playing', isPlaying);
    }
  }

  /**
   * Handle import
   * @param {Event} e - Change event
   */
  async handleImport(e) {
    const file = e.target.files[0];
    if (!file) return;

    try {
      const text = await file.text();
      const data = JSON.parse(text);
      const result = this.dataInput.importEntries(data);

      this.showToast(`已导入 ${result.imported} 条数据`, 'success');
      this.updatePreview();
    } catch (error) {
      this.showToast('导入失败：' + error.message, 'error');
    }

    e.target.value = '';
  }

  /**
   * Load sample data for testing (append to existing data)
   */
  loadSampleData() {
    const sampleData = [
      {
        title: '葬送的芙莉莲',
        image: 'https://placehold.co/400x750/0a0a0a/d4a853?text=Frieren',
        airDate: '2023-09-29',
        genre: '奇幻、冒险',
        adaptationType: '漫画改',
        studio: 'MADHOUSE',
        voiceActors: '种崎敦美、市ノ瀬加那',
        synopsis: '打倒魔王的勇者一行人，在结束冒险后的故事。长生不老的精灵魔法使芙莉莲，开始寻找与人类相处的意义。'
      },
      {
        title: '药屋少女的呢喃',
        image: 'https://placehold.co/400x750/111111/d4a853?text=Kusuriya',
        airDate: '2023-10-21',
        genre: '推理、宫廷',
        adaptationType: '小说改',
        studio: 'TOHO animation',
        voiceActors: '悠木碧、大冢刚央',
        synopsis: '宫廷内的药屋少女猫猫，被卷入后宫阴谋的故事。运用药学知识解决各种谜团。'
      },
      {
        title: '我推的孩子',
        image: 'https://placehold.co/400x750/0a0a0a/d4a853?text=Oshi+no+Ko',
        airDate: '2023-04-12',
        genre: '悬疑、娱乐',
        adaptationType: '漫画改',
        studio: '动画工房',
        voiceActors: '高桥李依、大久保瑠美',
        synopsis: '妇产科医生转生为自己推的偶像的孩子，在演艺圈中寻找母亲死亡的真相。'
      },
      {
        title: '迷宫饭',
        image: 'https://placehold.co/400x750/111111/d4a853?text=Dungeon+Meshi',
        airDate: '2024-01-04',
        genre: '奇幻、美食',
        adaptationType: '漫画改',
        studio: 'TRIGGER',
        voiceActors: '熊谷健太郎、加隈亚衣',
        synopsis: '在地下城中冒险的同时，烹饪并食用魔物。一部独特的奇幻美食冒险故事。'
      },
      {
        title: '怪兽8号',
        image: 'https://placehold.co/400x750/0a0a0a/d4a853?text=Kaiju+No.8',
        airDate: '2024-04-13',
        genre: '动作、科幻',
        adaptationType: '漫画改',
        studio: 'Production I.G',
        voiceActors: '福西胜也、加藤涉',
        synopsis: '能够变身成怪兽的怪兽清洁工，追逐成为防卫队员梦想的故事。'
      }
    ];

    try {
      // 获取当前最大 ranking
      const existingEntries = this.dataInput.getAllEntries();
      let nextRanking = existingEntries.length > 0
        ? Math.max(...existingEntries.map(e => e.ranking)) + 1
        : 1;

      // 添加示例数据
      let addedCount = 0;
      for (const data of sampleData) {
        this.dataInput.addEntry({
          ...data,
          ranking: nextRanking++
        });
        addedCount++;
      }

      this.showToast(`已添加 ${addedCount} 条示例数据`, 'success');
      this.updatePreview();
    } catch (error) {
      this.showToast('加载示例数据失败：' + error.message, 'error');
    }
  }

  /**
   * Handle WebM export
   */
  async handleWebMExport() {
    const entries = this.dataInput.getAllEntries();
    if (entries.length === 0) {
      this.showToast('请先添加番剧数据', 'error');
      return;
    }

    try {
      // Start preview animation
      this.preview.setEntries(entries);
      this.scrollController.play();

      // Export
      const blob = await this.videoExporter.exportWebM({
        quality: 'high',
        onProgress: () => this.preview.getAnimator().getProgress()
      });

      // Stop and download
      await this.videoExporter.stopAndDownload('anime_timeline.webm');
      this.scrollController.stop();

      this.showToast('视频已导出', 'success');
    } catch (error) {
      this.showToast('导出失败：' + error.message, 'error');
      this.scrollController.stop();
    }
  }

  /**
   * Handle MP4 export (generate ffmpeg script)
   */
  handleMP4Export() {
    const entries = this.dataInput.getAllEntries();
    if (entries.length === 0) {
      this.showToast('请先添加番剧数据', 'error');
      return;
    }

    this.videoExporter.downloadFFmpegScript();
    this.showToast('ffmpeg脚本已下载', 'success');
  }

  /**
   * Update preview
   */
  updatePreview() {
    const entries = this.dataInput.getAllEntries();
    this.preview.setEntries(entries);
    this.updateUI();
  }

  /**
   * Update UI
   */
  updateUI() {
    const entries = this.dataInput.getAllEntries();

    // Update entry count
    if (this.elements.entryCount) {
      this.elements.entryCount.textContent = entries.length;
    }

    // Update estimated duration
    if (this.elements.estimatedDuration) {
      const duration = this.preview.getAnimator()?.getDuration() || 0;
      this.elements.estimatedDuration.textContent = formatDuration(duration);
    }

    // Update total time
    if (this.elements.totalTime) {
      const duration = this.preview.getAnimator()?.getDuration() || 0;
      this.elements.totalTime.textContent = formatDuration(duration);
    }
  }

  /**
   * Show toast notification
   * @param {string} message - Toast message
   * @param {string} type - Toast type (success, error, warning)
   */
  showToast(message, type = 'success') {
    const container = this.elements.toastContainer;
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
      <span>${type === 'success' ? '✓' : type === 'error' ? '✗' : '⚠'}</span>
      <span>${message}</span>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.animation = 'slideIn 0.3s ease reverse';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  const app = new App();
  app.init();
});

export default App;
