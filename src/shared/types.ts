export type PageName =
  | "Overview"
  | "URL Threat Analyzer"
  | "AI Message Detector"
  | "Explainable AI"
  | "Threat Analytics"
  | "Scan History"
  | "Cyber Awareness Academy"
  | "About SENTINEL AI"
  | "Settings"
  | "Privacy Policy"
  | "Not Found";

export interface UrlIndicator {
  id: string;
  name: string;
  severity: string;
  weight: number;
  evidence: string;
  explanation: string;
}

export interface UrlFeatures {
  original_input: string;
  normalized_url: string;
  scheme: string;
  scheme_assumed: boolean;
  hostname: string;
  port: number | null;
  path: string;
  query: string;
  url_length: number;
  hostname_length: number;
  path_length: number;
  query_length: number;
  dot_count: number;
  subdomain_count: number;
  hyphen_count_in_host: number;
  digit_count_in_host: number;
  percent_encoding_count: number;
  is_ip_literal: boolean;
  has_userinfo: boolean;
  has_punycode: boolean;
  tld: string;
  has_suspicious_tld: boolean;
  is_url_shortener: boolean;
  has_double_slash_in_path: boolean;
  has_non_standard_port: boolean;
  suspicious_keywords: string[];
}

export interface UrlAnalysisResult {
  is_valid: boolean;
  error_message: string | null;
  method_used: string;
  features: UrlFeatures | null;
  indicators: UrlIndicator[];
  heuristic_score: number;
  risk_band: string;
  classification_label: string;
  summary: string;
  limitations_note: string;
  recommendations: string[];
  reference?: string;
  timestamp?: string;
}

export interface TokenContribution {
  token: string;
  tfidf: number;
  weight: number;
  contribution: number;
  direction: "phishing" | "legitimate";
}

export interface LinguisticCue {
  id: string;
  name: string;
  severity: "low" | "medium" | "high";
  evidence: string;
  explanation: string;
}

export interface EmbeddedUrlFinding {
  url: string;
  hostname: string | null;
  heuristic_score: number;
  risk_band: string;
  indicator_count: number;
}

export interface ModelEvaluationReport {
  status: "ready" | "missing" | "error";
  status_message: string;
  algorithm: string;
  model_version: string;
  dataset_path: string;
  model_artifact_path: string;
  label_mapping: Record<string, string>;
  total_samples: number;
  duplicates_removed: number;
  train_samples: number;
  test_samples: number;
  vocabulary_size: number;
  precision: number;
  recall: number;
  f1_score: number;
  accuracy: number;
  confusion_matrix: {
    true_positive: number;
    false_positive: number;
    true_negative: number;
    false_negative: number;
  };
  dataset_notes: string;
  trained_at: string;
}

export interface MessageAnalysisResult {
  is_valid: boolean;
  error_message: string | null;
  model_unavailable?: boolean;
  method_used: string;
  predicted_class: 0 | 1 | null;
  predicted_class_name: string;
  character_count: number;
  word_count: number;
  phishing_probability: number;
  risk_score: number;
  risk_band: "Low" | "Medium" | "High" | "Invalid" | "Unavailable";
  classification_label: string;
  summary: string;
  limitations_note: string;
  top_features: TokenContribution[];
  linguistic_cues: LinguisticCue[];
  embedded_urls: EmbeddedUrlFinding[];
  recommendations: string[];
  logit_breakdown?: {
    bias: number;
    feature_sum: number;
    total_logit: number;
    active_token_count: number;
  };
  model_meta: {
    status: "ready" | "missing" | "error";
    algorithm: string;
    model_version: string;
    vocabulary_size: number;
    training_samples: number;
  };
  reference?: string;
  timestamp?: string;
}

export type ScanType = "url" | "message";
export type RiskBand = "Low" | "Medium" | "High";

export interface ScanHistoryEntry {
  id: string;
  reference: string;
  sha256: string;
  scan_type: ScanType;
  risk_band: RiskBand;
  score: number;
  model_version: string | null;
  indicator_ids: string[];
  indicator_count: number;
  input_length: number;
  classification_label: string;
  timestamp: string;
  occurrences: number;
}

export interface AnalyticsSummary {
  total_scans: number;
  url_scans: number;
  message_scans: number;
  potential_phishing_count: number;
  average_score: number;
  url_average_score: number;
  message_average_confidence: number;
  band_distribution: {
    Low: number;
    Medium: number;
    High: number;
  };
  url_band_distribution: {
    Low: number;
    Medium: number;
    High: number;
  };
  category_counts: Array<{
    category: string;
    count: number;
  }>;
  indicator_frequency: Array<{
    id: string;
    label: string;
    count: number;
    scan_type: ScanType;
  }>;
  timeline: Array<{
    reference: string;
    scan_type: ScanType;
    score: number;
    risk_band: RiskBand;
    timestamp: string;
  }>;
}

export interface AppSettings {
  url_medium_threshold: number;
  url_high_threshold: number;
  ml_medium_threshold: number;
  ml_high_threshold: number;
  privacy_hash_only: boolean;
  database_path: string;
  model_path: string;
  dataset_path: string;
}
