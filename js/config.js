/**
 * Configuration constants for anime_timeline
 */

// Video/Canvas dimensions
export const CANVAS = {
  WIDTH: 1920,
  HEIGHT: 1080,
  ASPECT_RATIO: 16 / 9,
  FPS: 30
};

// Card dimensions and layout
export const CARD = {
  WIDTH: 400,
  HEIGHT: 1000,  // 撑满画布高度 (1080 - 40*2 padding)
  GAP: 20,
  MAX_VISIBLE: 4,
  PADDING: 40,   // 上下左右边距
  IMAGE_RATIO: 3 / 4, // Portrait image ratio
  IMAGE_HEIGHT: 750  // 图片区域高度
};

// Animation settings
export const ANIMATION = {
  DEFAULT_SPEED: 100, // pixels per second
  SPEED_OPTIONS: {
    SLOW: 50,
    MEDIUM: 100,
    FAST: 200
  },
  FADE_DURATION: 500, // ms
  EASE_FUNCTION: 'cubic-bezier(0.4, 0, 0.2, 1)'
};

// Image settings
export const IMAGE = {
  MAX_WIDTH: 400,
  MAX_HEIGHT: 560,
  ACCEPTED_TYPES: ['image/jpeg', 'image/png', 'image/webp'],
  MAX_FILE_SIZE: 10 * 1024 * 1024, // 10MB
  CACHE_SIZE: 60, // Max cached images
  BATCH_LOAD_SIZE: 4 // Concurrent image loads
};

// Audio settings
export const AUDIO = {
  ACCEPTED_TYPES: ['audio/mpeg', 'audio/mp3', 'audio/wav'],
  MAX_FILE_SIZE: 50 * 1024 * 1024, // 50MB
  DEFAULT_VOLUME: 0.8
};

// Video export settings
export const EXPORT = {
  BITRATE_HIGH: 8000000,
  BITRATE_LOW: 4000000,
  AUDIO_BITRATE: 192000,
  MIME_TYPES: {
    WEBM: 'video/webm;codecs=vp9',
    MP4: 'video/webm' // MediaRecorder doesn't support MP4 directly
  }
};

// Data schema for anime entries
export const ANIME_SCHEMA = {
  id: {
    type: 'string',
    required: false,
    default: () => crypto.randomUUID()
  },
  ranking: {
    type: 'number',
    required: true,
    label: '序号',
    min: 1
  },
  title: {
    type: 'string',
    required: true,
    label: '番剧名称',
    maxLength: 100
  },
  image: {
    type: 'string',
    required: true,
    label: '主图'
  },
  airDate: {
    type: 'string',
    required: true,
    label: '播出时间',
    pattern: /^\d{4}-\d{2}-\d{2}$/
  },
  genre: {
    type: 'string',
    required: true,
    label: '题材',
    maxLength: 50
  },
  adaptationType: {
    type: 'enum',
    required: true,
    label: '改编类型',
    options: ['小说改', '漫画改', '原创']
  },
  studio: {
    type: 'string',
    required: false,
    label: '制作公司',
    maxLength: 50
  },
  voiceActors: {
    type: 'string',
    required: false,
    label: '声优',
    maxLength: 200
  },
  synopsis: {
    type: 'string',
    required: false,
    label: '简介',
    maxLength: 500
  }
};

// Storage keys
export const STORAGE_KEYS = {
  ANIME_DATA: 'anime_timeline_data',
  SETTINGS: 'anime_timeline_settings',
  BGM_FILES: 'anime_timeline_bgm'
};

// Theme colors - Luxury Cinema Dark Theme
export const THEME = {
  BACKGROUND: '#000000',
  SURFACE: '#0a0a0a',
  SURFACE_LIGHT: '#111111',
  PRIMARY: '#d4a853',
  PRIMARY_LIGHT: '#f5c842',
  ACCENT: '#c97b84',
  TEXT: '#ffffff',
  TEXT_SECONDARY: '#888888',
  ERROR: '#c75c5c',
  SUCCESS: '#4a9d6e'
};
