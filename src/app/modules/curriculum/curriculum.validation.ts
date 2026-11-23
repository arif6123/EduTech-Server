import { z } from "zod";

const validateTopicSchema = z.object({
  classLevel: z.number().int().min(1).max(12),
  subject: z.string().trim().min(1).max(100),
  chapterCode: z.string().trim().min(1).max(100),
  topic: z.string().trim().min(1).max(200),
});

export const CurriculumValidation = {
  validateTopicSchema,
};
