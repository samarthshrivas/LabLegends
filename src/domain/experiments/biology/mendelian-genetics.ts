import type {
  ExperimentInput,
  ExperimentModel,
  ExperimentResult,
  ValidationResult,
} from "@/types/domain";
import { formatValue } from "@/lib/utils";

/**
 * Mendelian Genetics — Single-Locus Autosomal Complete Dominance (Pea Flower Colour).
 *
 * Trait: Purple flowers (dominant allele P) vs White flowers (recessive allele p).
 * Genotype encoding:
 *   0 = pp (homozygous recessive, white)
 *   1 = Pp (heterozygous, purple)
 *   2 = PP (homozygous dominant, purple)
 *
 * Theoretical Punnett probabilities are exact over the 4 equally likely gamete pairs.
 * Simulated offspring counts for a cross of N plants are generated deterministically
 * using a seeded PRNG from (parent1, parent2, sampleSize, trialNumber) so repeated
 * breeding trials can be run and reproduced deterministically.
 *
 * Assumptions: independent assortment, equal gamete viability, complete dominance,
 * single gene without linkage, epistasis or environmental variation. Does not
 * represent all real-world inheritance patterns. Pending subject-expert review.
 */

export const GENETICS_MODEL_ID = "biology.mendelian-genetics";
export const GENETICS_VERSION = "0.1.0-conceptual";

export const GENOTYPE_RANGE = { min: 0, max: 2 } as const;
export const SAMPLE_SIZE_RANGE = { min: 4, max: 100 } as const;
export const TRIAL_RANGE = { min: 1, max: 20 } as const;

export type GenotypeCode = 0 | 1 | 2;

export const GENOTYPE_LABEL: Record<GenotypeCode, "pp" | "Pp" | "PP"> = {
  0: "pp",
  1: "Pp",
  2: "PP",
};

export function gametesFor(genotype: GenotypeCode): ["P" | "p", "P" | "p"] {
  if (genotype === 2) return ["P", "P"];
  if (genotype === 1) return ["P", "p"];
  return ["p", "p"];
}

export interface PunnettSummary {
  cells: ("PP" | "Pp" | "pp")[];
  probPP: number;
  probPp: number;
  probpp: number;
  dominantPct: number;
  recessivePct: number;
  genotypeRatio: string;
}

export function calculatePunnettSquare(
  parent1: GenotypeCode,
  parent2: GenotypeCode,
): PunnettSummary {
  if (![0, 1, 2].includes(parent1) || ![0, 1, 2].includes(parent2)) {
    throw new Error("Parent genotypes must be 0 (pp), 1 (Pp), or 2 (PP).");
  }

  const g1 = gametesFor(parent1);
  const g2 = gametesFor(parent2);
  const cells: ("PP" | "Pp" | "pp")[] = [];

  let countPP = 0;
  let countPp = 0;
  let countpp = 0;

  for (const a of g1) {
    for (const b of g2) {
      if (a === "P" && b === "P") {
        cells.push("PP");
        countPP += 1;
      } else if (a === "p" && b === "p") {
        cells.push("pp");
        countpp += 1;
      } else {
        cells.push("Pp");
        countPp += 1;
      }
    }
  }

  const dominantPct = ((countPP + countPp) / 4) * 100;
  const recessivePct = (countpp / 4) * 100;

  return {
    cells,
    probPP: (countPP / 4) * 100,
    probPp: (countPp / 4) * 100,
    probpp: (countpp / 4) * 100,
    dominantPct,
    recessivePct,
    genotypeRatio: `${countPP} PP : ${countPp} Pp : ${countpp} pp`,
  };
}

/** Pure deterministic Mulberry32 PRNG for reproducible simulated breeding crosses. */
function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface BreedingSample {
  purpleCount: number;
  whiteCount: number;
  offspringGenotypes: ("PP" | "Pp" | "pp")[];
  observedDominantPct: number;
}

export function simulateBreedingCross(
  parent1: GenotypeCode,
  parent2: GenotypeCode,
  sampleSize: number,
  trialNumber = 1,
): BreedingSample {
  if (!Number.isInteger(sampleSize) || sampleSize < 1) {
    throw new Error("Sample size must be a positive integer.");
  }
  const summary = calculatePunnettSquare(parent1, parent2);
  const seed =
    (parent1 + 1) * 73856093 ^
    (parent2 + 1) * 19349663 ^
    sampleSize * 83492791 ^
    trialNumber * 2971215073;
  const rand = seededRandom(seed);

  const offspringGenotypes: ("PP" | "Pp" | "pp")[] = [];
  let purpleCount = 0;
  let whiteCount = 0;

  for (let i = 0; i < sampleSize; i += 1) {
    const cell = summary.cells[Math.floor(rand() * 4)] ?? "Pp";
    offspringGenotypes.push(cell);
    if (cell === "pp") whiteCount += 1;
    else purpleCount += 1;
  }

  return {
    purpleCount,
    whiteCount,
    offspringGenotypes,
    observedDominantPct: (purpleCount / sampleSize) * 100,
  };
}

function isWholeGenotype(value: number): value is GenotypeCode {
  return Number.isInteger(value) && value >= 0 && value <= 2;
}

function validate(input: ExperimentInput): ValidationResult {
  const errors: string[] = [];
  const p1 = Number(input.parameters.parent1Genotype);
  const p2 = Number(input.parameters.parent2Genotype);
  const sampleSize = Number(input.parameters.sampleSize);
  const trialNumber = Number(input.parameters.trialNumber ?? 1);

  if (!isWholeGenotype(p1)) {
    errors.push("Parent 1 genotype must be 0 (pp), 1 (Pp) or 2 (PP).");
  }
  if (!isWholeGenotype(p2)) {
    errors.push("Parent 2 genotype must be 0 (pp), 1 (Pp) or 2 (PP).");
  }
  if (!Number.isInteger(sampleSize) || sampleSize < SAMPLE_SIZE_RANGE.min || sampleSize > SAMPLE_SIZE_RANGE.max) {
    errors.push(
      `Sample size must be a whole number between ${SAMPLE_SIZE_RANGE.min} and ${SAMPLE_SIZE_RANGE.max} offspring.`,
    );
  }
  if (!Number.isInteger(trialNumber) || trialNumber < TRIAL_RANGE.min || trialNumber > TRIAL_RANGE.max) {
    errors.push(`Breeding trial number must be between ${TRIAL_RANGE.min} and ${TRIAL_RANGE.max}.`);
  }

  return { isValid: errors.length === 0, errors };
}

function run(input: ExperimentInput): ExperimentResult {
  const p1 = Number(input.parameters.parent1Genotype) as GenotypeCode;
  const p2 = Number(input.parameters.parent2Genotype) as GenotypeCode;
  const sampleSize = Number(input.parameters.sampleSize);
  const trialNumber = Number(input.parameters.trialNumber ?? 1);

  const punnett = calculatePunnettSquare(p1, p2);
  const sample = simulateBreedingCross(p1, p2, sampleSize, trialNumber);
  const crossLabel = `${GENOTYPE_LABEL[p1]} × ${GENOTYPE_LABEL[p2]}`;

  const warnings: string[] = [
    "Simplified single-gene Mendelian model (complete dominance). Real inheritance also includes incomplete dominance, polygenic traits and environmental influence.",
  ];
  if (sampleSize <= 8) {
    warnings.push(
      "Small offspring samples often drift noticeably from the theoretical Punnett ratio; try larger sample sizes or repeated trials.",
    );
  }

  return {
    modelVersion: GENETICS_VERSION,
    explanation:
      `Crossing ${crossLabel} gives theoretical Punnett ratios of ${punnett.genotypeRatio} ` +
      `(${formatValue(punnett.dominantPct, 0)}% purple dominant, ${formatValue(punnett.recessivePct, 0)}% white recessive). ` +
      `In trial #${trialNumber} of ${sampleSize} offspring, ${sample.purpleCount} were purple (${formatValue(sample.observedDominantPct, 1)}%) and ${sample.whiteCount} were white.`,
    warnings,
    observations: [
      {
        id: "crossLabel",
        label: "Parent cross",
        value: crossLabel,
        description: "Genotypes of Parent 1 and Parent 2 (P = dominant purple, p = recessive white).",
      },
      {
        id: "dominantPhenotypePct",
        label: "Purple (dominant) probability",
        value: punnett.dominantPct,
        unit: "%",
        description: "Theoretical Punnett chance of at least one dominant P allele (PP or Pp).",
      },
      {
        id: "recessivePhenotypePct",
        label: "White (recessive) probability",
        value: punnett.recessivePct,
        unit: "%",
        description: "Theoretical Punnett chance of homozygous recessive pp.",
      },
      {
        id: "genotypeRatio",
        label: "Punnett genotype split",
        value: punnett.genotypeRatio,
        description: "Relative proportion across the four Punnett square outcomes.",
      },
      {
        id: "simulatedPurpleCount",
        label: "Observed purple offspring",
        value: sample.purpleCount,
        unit: `of ${sampleSize}`,
        description: "Simulated purple-flowered plants produced in this breeding trial.",
      },
      {
        id: "simulatedWhiteCount",
        label: "Observed white offspring",
        value: sample.whiteCount,
        unit: `of ${sampleSize}`,
        description: "Simulated white-flowered plants produced in this breeding trial.",
      },
    ],
  };
}

export const mendelianGeneticsModel: ExperimentModel = {
  id: GENETICS_MODEL_ID,
  version: GENETICS_VERSION,
  validate,
  run,
};

/** Observed dominant % across increasing sample sizes for the current cross — used by charts. */
export function geneticsConvergenceSeries(
  parent1: GenotypeCode,
  parent2: GenotypeCode,
  trialNumber = 1,
): { x: number; y: number }[] {
  const sizes = [4, 8, 12, 16, 24, 36, 48, 64, 80, 100];
  return sizes.map((size) => ({
    x: size,
    y: simulateBreedingCross(parent1, parent2, size, trialNumber).observedDominantPct,
  }));
}
