export interface AnnualInsightPoint {
  year: number;
  label: string;
  totalCents: number;
  growthYoY: number | null;
  byCategory: Record<string, number>;
}

export interface MonthlyInsightPoint {
  year: number;
  month: number;
  label: string;
  totalCents: number;
  growthMoM: number | null;
  growthYoY: number | null;
  byCategory: Record<string, number>;
  isGap: boolean;
}

export interface ExpenseInsights {
  annual: AnnualInsightPoint[];
  monthlyByYear: Record<number, MonthlyInsightPoint[]>;
  topCategories: string[];
  years: number[];
  maxAnnualCents: number;
  maxMonthlyCents: number;
}
