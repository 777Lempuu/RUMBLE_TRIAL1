export interface Ingredient {
  name: string;
  risk: number;
  fiber_g_per_100g: number;
  category: string;
  fodmap_notes: string;
}

export interface UserIngredient {
  name: string;
  amount: number;
}

export interface RiskResult {
  score: number;
  rawScore: number;
  chartData: { name: string; risk: number }[];
  highRisk: string[];
  breakdown: Array<UserIngredient & Partial<Ingredient>>;
  hasUnknownIngredients?: boolean;
  unknownIngredients?: string[];
}

export interface Recipe {
  id: number;
  title: string;
  image: string;
  readyInMinutes: number;
  extendedIngredients?: Array<{
    name: string;
    amount: number;
  }>;
  analyzedInstructions?: Array<{
    steps: Array<{
      step: string;
    }>;
  }>;
  aggregateRisk?: number;
  riskAnalysis?: RiskResult;
}
