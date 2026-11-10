import { z } from "zod";

const setIdParamSchema = z.string().uuid("Invalid MCQ set ID");

const historyQuerySchema = z.object({
  type: z.enum(["ALL", "SCHEDULED", "AI_GENERATED"]).default("ALL"),
});

const submitExamSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string().uuid("Invalid question ID"),
        selectedOption: z.enum(["A", "B", "C", "D"]),
      }).strict()
    )
    .min(1, "At least one answer is required")
    .max(20, "Maximum 20 answers are allowed"),
}).strict().superRefine(({ answers }, context) => {
  const questionIds = new Set<string>();
  answers.forEach(({ questionId }, index) => {
    if (questionIds.has(questionId)) {
      context.addIssue({
        code: "custom",
        message: "A question can only be answered once",
        path: ["answers", index, "questionId"],
      });
    }
    questionIds.add(questionId);
  });
});

export const ExamAttemptValidation = {
  setIdParamSchema,
  historyQuerySchema,
  submitExamSchema,
};
