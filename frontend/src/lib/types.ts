export interface ActivityRecord {
  id: number;
  user: string;
  description: string;
  verified: boolean;
  credits: number;
  registerTxHash: string;
  verifyTxHash?: string;
}

export interface AnalyzeResponse {
  caption: string;
  suggestedCredits: number;
  confidence: number;
  isValid: boolean;
}

export interface ImpactMetrics {
  totalIssued: number;
  totalRetired: number;
  activeCredits: number;
  co2OffsetTonnes: number;
}

export interface RecentTransaction {
  type: "REGISTER" | "VERIFY" | "TRANSFER" | "RETIRE";
  txHash: string;
  actor: string;
  from?: string;
  to?: string;
  amount?: number;
  activityId?: number;
  timestamp?: number;
}

export interface MarketplaceListing {
  id: number;
  seller: string;
  amountAvailable: number;
  pricePerCreditWei: string;
  description: string;
  active: boolean;
}
