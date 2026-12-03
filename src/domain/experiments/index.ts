import type { ExperimentModel, Subject } from "@/types/domain";
import { ohmsLawModel, OHMS_LAW_MODEL_ID } from "./physics/ohms-law";
import {
  newtonsSecondLawModel,
  NEWTONS_SECOND_LAW_MODEL_ID,
} from "./physics/newtons-second-law";
import {
  projectileMotionModel,
  PROJECTILE_MOTION_MODEL_ID,
} from "./physics/projectile-motion";
import {
  reflectionModel,
  REFLECTION_MODEL_ID,
} from "./physics/reflection-of-light";
import { dilutionModel, DILUTION_MODEL_ID } from "./chemistry/dilution";
import {
  titrationModel,
  TITRATION_MODEL_ID,
} from "./chemistry/acid-base-titration";
import {
  reactionRateModel,
  REACTION_RATE_MODEL_ID,
} from "./chemistry/reaction-rate";
import {
  electrolysisModel,
  ELECTROLYSIS_MODEL_ID,
} from "./chemistry/electrolysis";
import {
  photosynthesisModel,
  PHOTOSYNTHESIS_MODEL_ID,
} from "./biology/photosynthesis";
import { osmosisModel, OSMOSIS_MODEL_ID } from "./biology/osmosis";
import {
  heartCirculationModel,
  HEART_CIRCULATION_MODEL_ID,
} from "./biology/heart-circulation";
import {
  mendelianGeneticsModel,
  GENETICS_MODEL_ID,
} from "./biology/mendelian-genetics";

const MODELS: Record<string, ExperimentModel> = {
  [OHMS_LAW_MODEL_ID]: ohmsLawModel,
  [NEWTONS_SECOND_LAW_MODEL_ID]: newtonsSecondLawModel,
  [PROJECTILE_MOTION_MODEL_ID]: projectileMotionModel,
  [REFLECTION_MODEL_ID]: reflectionModel,
  [DILUTION_MODEL_ID]: dilutionModel,
  [TITRATION_MODEL_ID]: titrationModel,
  [REACTION_RATE_MODEL_ID]: reactionRateModel,
  [ELECTROLYSIS_MODEL_ID]: electrolysisModel,
  [PHOTOSYNTHESIS_MODEL_ID]: photosynthesisModel,
  [OSMOSIS_MODEL_ID]: osmosisModel,
  [HEART_CIRCULATION_MODEL_ID]: heartCirculationModel,
  [GENETICS_MODEL_ID]: mendelianGeneticsModel,
};

export function getExperimentModel(modelId: string): ExperimentModel | undefined {
  return MODELS[modelId];
}

export function requireExperimentModel(modelId: string): ExperimentModel {
  const model = MODELS[modelId];
  if (!model) {
    throw new Error(`Unknown experiment model: ${modelId}`);
  }
  return model;
}

export function listExperimentModels(): ExperimentModel[] {
  return Object.values(MODELS);
}

export const SUBJECT_MODEL_ID: Record<Subject, string> = {
  physics: OHMS_LAW_MODEL_ID,
  chemistry: DILUTION_MODEL_ID,
  biology: PHOTOSYNTHESIS_MODEL_ID,
};

export {
  ohmsLawModel,
  newtonsSecondLawModel,
  projectileMotionModel,
  reflectionModel,
  dilutionModel,
  titrationModel,
  reactionRateModel,
  electrolysisModel,
  photosynthesisModel,
  osmosisModel,
  heartCirculationModel,
  mendelianGeneticsModel,
};
export {
  OHMS_LAW_MODEL_ID,
  NEWTONS_SECOND_LAW_MODEL_ID,
  PROJECTILE_MOTION_MODEL_ID,
  REFLECTION_MODEL_ID,
  DILUTION_MODEL_ID,
  TITRATION_MODEL_ID,
  REACTION_RATE_MODEL_ID,
  ELECTROLYSIS_MODEL_ID,
  PHOTOSYNTHESIS_MODEL_ID,
  OSMOSIS_MODEL_ID,
  HEART_CIRCULATION_MODEL_ID,
  GENETICS_MODEL_ID,
};
