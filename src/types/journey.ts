export type Language = "fr" | "ar";

export type JourneySceneId =
  | "checkin"
  | "boarding"
  | "departure"
  | "stop-supplies"
  | "stop-books"
  | "stop-bus"
  | "mosaic"
  | "destination";

export type OcrErrorKind =
  | "not_found"
  | "unreadable"
  | "multiple"
  | "unsupported_file"
  | "file_too_large"
  | "ocr_failed"
  | null;

export interface OcrScanResponse {
  status: "found" | "multiple" | "not_found" | "unreadable";
  detectedAmount: number | null;
  donationLineCount?: number;
  candidateAmounts?: number[];
  matchedLabel: string | null;
  confidence: "high" | "medium" | "low";
  engine?: string;
  contribution?: ContributionResult | null;
  campaign?: CampaignSnapshot;
}

export interface ContributionResult {
  counted: boolean;
  reason: "duplicate" | "no_receipt_id" | null;
}

export interface CampaignSnapshot {
  totalDt: number;
  receipts: number;
  goalDt: number;
  percent: number;
}

export interface JourneyStopInfo {
  id: JourneySceneId;
  cameraFocusIndex: number;
  stepNumber: string;
}

export type MosaicRegionId = "supplies" | "books" | "bus" | "school";

export interface SosChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
}

export interface SosChatResponse {
  reply: string;
}
