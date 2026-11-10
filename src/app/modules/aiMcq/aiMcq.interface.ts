import type { z } from "zod";
import type { AiMcqValidation } from "./aiMcq.validation";

export type IGenerateMCQ = z.infer<typeof AiMcqValidation.generateMcqRequestSchema>;
export type IMCQQuestion = z.infer<typeof AiMcqValidation.singleQuestionSchema>;
export type IMCQOption = IMCQQuestion["options"];

export interface IMCQResponse {
  id: string;
  title: string;
  type: "AI_GENERATED";
  creditsSpent: number;
  questions: {
    id: string;
    questionOrder: number;
    question: string;
    options: IMCQOption;
  }[];
}
