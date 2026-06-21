import { PredictionResponse, HistoryItem } from './types';

export const ELEMENT_SUGGESTIONS = [
  { symbol: "Cu", name: "Copper", radius: 128, structure: "FCC", valency: 1, electronegativity: 1.9 },
  { symbol: "Zn", name: "Zinc", radius: 134, structure: "HCP", valency: 2, electronegativity: 1.6 },
  { symbol: "Fe", name: "Iron", radius: 126, structure: "BCC", valency: 2, electronegativity: 1.83 },
  { symbol: "C", name: "Carbon", radius: 77, structure: "Hexagonal", valency: 4, electronegativity: 2.55 },
  { symbol: "Al", name: "Aluminum", radius: 143, structure: "FCC", valency: 3, electronegativity: 1.61 },
  { symbol: "Ni", name: "Nickel", radius: 124, structure: "FCC", valency: 2, electronegativity: 1.91 },
  { symbol: "Ti", name: "Titanium", radius: 147, structure: "HCP", valency: 4, electronegativity: 1.54 },
  { symbol: "Sn", name: "Tin", radius: 141, structure: "Tetragonal", valency: 4, electronegativity: 1.96 },
  { symbol: "Pb", name: "Lead", radius: 175, structure: "FCC", valency: 4, electronegativity: 2.33 },
  { symbol: "Mg", name: "Magnesium", radius: 160, structure: "HCP", valency: 2, electronegativity: 1.31 },
];

export interface Preset {
  name: string;
  elementA: string;
  elementB: string;
  compositionB: number;
  temperature: number;
  description: string;
}

export const ALLOY_PRESETS: Preset[] = [
  {
    name: "alpha-Brass",
    elementA: "Copper",
    elementB: "Zinc",
    compositionB: 30,
    temperature: 300,
    description: "Classic ductile brass used for cartridges, musical instruments, and decorative trim."
  },
  {
    name: "beta-Brass (Ordered)",
    elementA: "Copper",
    elementB: "Zinc",
    compositionB: 47,
    temperature: 250,
    description: "High-strength, less-ductile brass phase showcasing an ordered BCC (CsCl type) lattice below 454°C."
  },
  {
    name: "Mild Steel (BCC ferrite)",
    elementA: "Iron",
    elementB: "Carbon",
    compositionB: 0.8,
    temperature: 400,
    description: "Structural alloy displaying interstitials of Carbon inside the body-centered cubic Ferrite matrix."
  },
  {
    name: "Austenitic Steel",
    elementA: "Iron",
    elementB: "Carbon",
    compositionB: 1.2,
    temperature: 950,
    description: "High-temperature FCC structure containing interstitial solid solution of Carbon in gamma-Iron."
  },
  {
    name: "Nitinol Shape Memory",
    elementA: "Nickel",
    elementB: "Titanium",
    compositionB: 50,
    temperature: 25,
    description: "Smart alloy exhibiting near-equiatomic reversible thermoelastic martensitic transition."
  },
  {
    name: "Lead-Tin Solder (Eutectic)",
    elementA: "Lead",
    elementB: "Tin",
    compositionB: 61.9,
    temperature: 183,
    description: "Historical alloy with exceptionally low melting eutectic point for circuit board soldering."
  }
];

// Beautiful initial default state for Copper-Zinc (alpha-brass) binary system
export const DEFAULT_PREDICTION: PredictionResponse = {
  alloySystem: "Copper-Zinc (Cu-Zn) Binary System",
  formulaLaTeX: "\\text{Cu}_{0.70}\\text{Zn}_{0.30}",
  crystalStructure: "FCC (Face-Centered Cubic) α-brass solid solution",
  crystalStructureDetails: "Copper and Zinc form a substitutional solid solution. Up to ~35 at.% Zinc, the zinc atoms randomly substitute copper atoms in the FCC lattice. The lattice parameters expand slightly from a = 3.61 Å in pure copper because zinc has a slightly larger atomic radius (134 pm) than copper (128 pm). No long-range ordering occurs in this alpha phase.",
  phaseName: "Alpha (α) Phase",
  governingRuleTitle: "Hume-Rothery Rules for Primary Solid Solubility",
  governingRuleExplanation: "The primary solid solubility of Zinc in Copper is governed by Hume-Rothery Rules. First, the size difference is (134 - 128) / 128 = +4.7%, well within the ±15% threshold for complete/high solubility. Second, both have high chemical affinity (close electronegativity, Δχ = 0.3), meaning they dissolve rather than forming strong intermetallic compounds immediately. Third, although Cu is FCC and Zn is HCP, the size factor allows substantial solubility up to the electron-to-atom limit of e/a ≈ 1.35 (below which FCC is stable).",
  keyProperty: "Mechanical Hardness & Yield Strength",
  keyPropertyExplanation: "The dissolution of zinc in copper leads to solid-solution strengthening. Solute zinc atoms create local elastic strain fields in the FCC lattice which impede dislocation glide. This changes the Vickers hardness from ~50 HV in pure copper to ~85 HV in Cu-30%Zn, whilst increasing cold-working ductility.",
  atomicRatiosLaTeX: [
    "\\text{Size mismatch: } \\delta = \\left| \\frac{r_{\\text{Zn}} - r_{\\text{Cu}}}{r_{\\text{Cu}}} \\right| = 4.69\\%",
    "\\text{Electron-to-atom ratio: } \\frac{e}{a} = 0.70(1) + 0.30(2) = 1.30",
    "\\text{Valency mismatch factor: } \\Delta z = z_{\\text{Zn}} - z_{\\text{Cu}} = 2 - 1 = +1"
  ],
  temperatureRange: {
    min: 0,
    max: 1200
  },
  regions: [
    {
      label: "L",
      description: "Liquid status: homogenous molten copper-zinc liquid phase",
      points: [
        { x: 0, y: 1085 },
        { x: 100, y: 419 },
        { x: 100, y: 1200 },
        { x: 0, y: 1200 }
      ]
    },
    {
      label: "α",
      description: "Alpha Phase: FCC substitutional solid solution of Zinc in Copper",
      points: [
        { x: 0, y: 0 },
        { x: 35, y: 0 },
        { x: 37, y: 454 },
        { x: 32, y: 902 },
        { x: 0, y: 1085 }
      ]
    },
    {
      label: "α + L",
      description: "Coexistence of FCC solid alpha phase and copper-rich liquid",
      points: [
        { x: 0, y: 1085 },
        { x: 32, y: 902 },
        { x: 37, y: 902 }
      ]
    },
    {
      label: "β",
      description: "Beta Phase: BCC structure which undergoes order-disorder at 454°C",
      points: [
        { x: 37, y: 454 },
        { x: 45, y: 454 },
        { x: 50, y: 850 },
        { x: 37, y: 902 }
      ]
    },
    {
      label: "α + β",
      description: "Two-phase ductile/high-strength hybrid zone",
      points: [
        { x: 35, y: 0 },
        { x: 45, y: 0 },
        { x: 45, y: 454 },
        { x: 37, y: 454 }
      ]
    },
    {
      label: "L + β",
      description: "Coexistence of BCC beta phase and intermediate liquid melt",
      points: [
        { x: 37, y: 902 },
        { x: 50, y: 850 },
        { x: 55, y: 850 }
      ]
    },
    {
      label: "γ",
      description: "Gamma Phase: Complicated complex-cubic intermetallic (brittle brass)",
      points: [
        { x: 56, y: 0 },
        { x: 67, y: 0 },
        { x: 67, y: 600 },
        { x: 59, y: 700 }
      ]
    },
    {
      label: "β + γ",
      description: "Coexistence of high-temp beta phase and brittle gamma Phase",
      points: [
        { x: 45, y: 0 },
        { x: 56, y: 0 },
        { x: 59, y: 700 },
        { x: 50, y: 850 }
      ]
    }
  ],
  humeRothery: {
    sizeFactor: "128 pm (Cu) vs 134 pm (Zn) leads to a +4.69% difference, which is well below the critical ±15% threshold for extensive mutual solid solution formulation.",
    crystalStructureMatch: "Cu is FCC (Face-Centered Cubic) while Zn is HCP (Hexagonal Close-Packed). Since structures differ, complete solubility across the full 0-100% composition is impossible, triggering intermediate phase fields like BCC β and complex γ.",
    valency: "Copper has a valency of 1 (effective 1 in FCC state) and Zinc has 2. Solubility boundary decreases rapidly as Zinc concentration drives the electron density e/a beyond standard limit.",
    electronegativity: "Electronegativity is 1.9 for Cu and 1.6 for Zn. The difference is relatively small (Δχ = 0.3), meaning electrochemical force doesn't favor immediate deep intermetallic bounding, letting the alpha-substitutional phase expand broadly.",
    isHumeRotheryApplicable: true
  }
};
