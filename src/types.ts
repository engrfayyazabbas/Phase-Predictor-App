export interface Point {
  x: number; // Composition B percentage (0-100)
  y: number; // Temperature (°C)
}

export interface PhaseRegion {
  label: string;      // "α", "L", "α+L", etc.
  description: string; // What phases coexist
  points: Point[];    // Closed polygon coordinates
}

export interface HumeRotheryFactors {
  sizeFactor: string;
  crystalStructureMatch: string;
  valency: string;
  electronegativity: string;
  isHumeRotheryApplicable: boolean;
}

export interface PredictionResponse {
  alloySystem: string;
  formulaLaTeX: string;
  crystalStructure: string;
  crystalStructureDetails: string;
  phaseName: string;
  governingRuleTitle: string;
  governingRuleExplanation: string;
  keyProperty: string;
  keyPropertyExplanation: string;
  atomicRatiosLaTeX: string[];
  temperatureRange: {
    min: number;
    max: number;
  };
  regions: PhaseRegion[];
  humeRothery: HumeRotheryFactors;
}

export interface HistoryItem {
  id: string;
  elementA: string;
  elementB: string;
  compositionB: number;
  temperature: number;
  alloySystem: string;
  timestamp: string;
}
