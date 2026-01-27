export interface AnalysisResult {
  score: number;
  isAI: boolean;
  modelScore?: number;
  linguisticScore?: number;
}

export interface Settings {
  enabled: boolean;
  threshold: number;
  showBadge: boolean;
}

export interface StorageResult {
  enabled?: boolean;
  customSites?: string[];
}

export type MessageType =
  | 'ANALYZE_TEXT'
  | 'ANALYZE_PAGE'
  | 'GET_SETTINGS'
  | 'UPDATE_SETTINGS'
  | 'REANALYZE'
  | 'ANALYSIS_RESULT';

export interface BaseMessage {
  type: MessageType;
  target?: 'offscreen';
}

export interface AnalyzeTextMessage extends BaseMessage {
  type: 'ANALYZE_TEXT';
  text: string;
}

export interface AnalyzePageMessage extends BaseMessage {
  type: 'ANALYZE_PAGE';
}

export interface GetSettingsMessage extends BaseMessage {
  type: 'GET_SETTINGS';
}

export interface UpdateSettingsMessage extends BaseMessage {
  type: 'UPDATE_SETTINGS';
  settings: Partial<Settings>;
}

export interface ReanalyzeMessage extends BaseMessage {
  type: 'REANALYZE';
}

export interface AnalysisResultMessage extends BaseMessage {
  type: 'ANALYSIS_RESULT';
  probability: number;
}

export type Message =
  | AnalyzeTextMessage
  | AnalyzePageMessage
  | GetSettingsMessage
  | UpdateSettingsMessage
  | ReanalyzeMessage
  | AnalysisResultMessage;

export interface MessageResponse {
  success: boolean;
  error?: string;
}

export interface AnalysisResponse extends MessageResponse {
  result?: AnalysisResult;
}

export interface SettingsResponse extends MessageResponse {
  settings?: Settings;
}

export interface AnalyzePageResponse extends MessageResponse {
  probability?: number;
}

export interface SiteConfig {
  patterns: string[];
  article: string;
  title: string;
  content: string;
  exclude: string[];
}
