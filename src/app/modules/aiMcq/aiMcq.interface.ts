import type { z } from "zod";
import type { AiMcqValidation } from "./aiMcq.validation";

export type IGenerateMCQ = z.infer<typeof AiMcqValidation.generateMcqRequestSchema>;
export type IAiModelMode = IGenerateMCQ["modelMode"];
export type IAiProvider = IGenerateMCQ["provider"];
export type IMCQQuestion = z.infer<typeof AiMcqValidation.singleQuestionSchema>;
export type IMCQOption = IMCQQuestion["options"];

export interface IMCQResponse {
  id: string;
  title: string;
  type: "AI_GENERATED";
  creditsSpent: number;
  requestedModelMode: IAiModelMode;
  requestedProvider: IAiProvider;
  requestedModel?: string;
  actualProvider: Exclude<IAiProvider, "AUTO">;
  actualModel: string;
  fallbackUsed: boolean;
  providerAttemptCount: number;
  questions: {
    id: string;
    questionOrder: number;
    question: string;
    options: IMCQOption;
  }[];
}
