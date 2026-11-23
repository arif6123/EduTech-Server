import { z } from "zod";
import { AI_PROVIDER_IDS } from "./aiMcq.provider";

const generateMcqRequestSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  classLevel: z.number().int().min(8).max(12),
  subject: z.string().trim().min(1).max(100),
  chapterCode: z.string().trim().min(1).max(100),
  topic: z.string().trim().min(1).max(200),
  count: z.number().int().min(1).max(20).optional().default(20),
  modelMode: z
    .enum(["AUTO", "FAST", "BALANCED", "ADVANCED"])
    .optional()
    .default("AUTO"),
  provider: z.enum(AI_PROVIDER_IDS).optional().default("AUTO"),
  model: z.string().trim().min(1).max(120).optional(),
});

const singleQuestionSchema = z.object({
  question: z.string().trim().min(1),
  options: z.object({
    A: z.string().trim().min(1),
    B: z.string().trim().min(1),
    C: z.string().trim().min(1),
    D: z.string().trim().min(1),
  }).strict(),
  correctAnswer: z.enum(["A", "B", "C", "D"]),
  explanation: z.string().trim().min(1),
}).refine(
  ({ options }) => new Set(Object.values(options).map((value) => value.toLowerCase())).size === 4,
  { message: "Question options must be distinct", path: ["options"] }
);

const geminiMcqResponseSchema = z.object({
  // বাফারসহ সর্বোচ্চ ২৫টি পর্যন্ত প্রশ্ন গ্রহণ করার অনুমোদন
  questions: z.array(singleQuestionSchema).min(1).max(25),
}).refine(
  ({ questions }) => new Set(questions.map(({ question }) => question.toLowerCase())).size === questions.length,
  { message: "Generated questions must be distinct", path: ["questions"] }
);

export const AiMcqValidation = {
  generateMcqRequestSchema,
  singleQuestionSchema,
  geminiMcqResponseSchema,
};
