import { z } from "zod";

// একক প্রশ্নের ভ্যালিডেশন স্কিমা
const scheduledQuestionSchema = z.object({
  question: z.string().trim().min(1, "Question text is required"),
  optionA: z.string().trim().min(1, "Option A is required"),
  optionB: z.string().trim().min(1, "Option B is required"),
  optionC: z.string().trim().min(1, "Option C is required"),
  optionD: z.string().trim().min(1, "Option D is required"),
  correctOption: z.enum(["A", "B", "C", "D"], {
    message: "Correct option must be A, B, C, or D",
  }),
  explanation: z.string().trim().min(1, "Explanation is required"),
  chapter: z.string().trim().min(1, "Chapter is required"),
});

// শিডিউলড এক্সাম তৈরি ভ্যালিডেশন (টাইম লজিক এবং প্রশ্নের উপস্থিতি যাচাইসহ)
const createScheduledExamSchema = z
  .object({
    title: z.string().trim().min(3, "Title must be at least 3 characters").max(200),
    classLevel: z.number().int().min(1, "Class level must be at least 1").max(12),
    subject: z.string().trim().min(1, "Subject is required"),
    startTime: z.string().datetime({ message: "Invalid ISO format for startTime" }).optional().nullable(),
    endTime: z.string().datetime({ message: "Invalid ISO format for endTime" }).optional().nullable(),
    durationMinutes: z.number().int().positive("Duration must be greater than 0"),
    isPublished: z.boolean().optional().default(false),
    questions: z.array(scheduledQuestionSchema).optional(),
    existingQuestionIds: z.array(z.string().uuid("Invalid question ID format")).optional(),
  })
  .refine(
    (data) => {
      if (data.startTime && data.endTime) {
        return new Date(data.startTime) < new Date(data.endTime);
      }
      return true;
    },
    {
      message: "startTime must be earlier than endTime",
      path: ["endTime"],
    }
  )
  .refine(
    (data) => {
      if (data.startTime && data.endTime) {
        const start = new Date(data.startTime).getTime();
        const end = new Date(data.endTime).getTime();
        const windowMinutes = (end - start) / (1000 * 60);
        return data.durationMinutes <= windowMinutes;
      }
      return true;
    },
    {
      message: "durationMinutes cannot exceed the total window between startTime and endTime",
      path: ["durationMinutes"],
    }
  )
  .refine(
    (data) => {
      const hasNew = Boolean(data.questions && data.questions.length > 0);
      const hasExisting = Boolean(data.existingQuestionIds && data.existingQuestionIds.length > 0);
      return hasNew || hasExisting;
    },
    {
      message: "At least one question (new or existing) must be provided",
      path: ["questions"],
    }
  );

// শিডিউলড এক্সাম আপডেট ভ্যালিডেশন
const updateScheduledExamSchema = z
  .object({
    title: z.string().trim().min(3, "Title must be at least 3 characters").max(200).optional(),
    classLevel: z.number().int().min(1).max(12).optional(),
    subject: z.string().trim().min(1).optional(),
    startTime: z.string().datetime({ message: "Invalid ISO format for startTime" }).optional().nullable(),
    endTime: z.string().datetime({ message: "Invalid ISO format for endTime" }).optional().nullable(),
    durationMinutes: z.number().int().positive().optional(),
    isPublished: z.boolean().optional(),
  })
  .refine(
    (data) => {
      if (data.startTime && data.endTime) {
        return new Date(data.startTime) < new Date(data.endTime);
      }
      return true;
    },
    {
      message: "startTime must be earlier than endTime",
      path: ["endTime"],
    }
  );

// লিডারবোর্ড কুয়েরি ভ্যালিডেশন
const leaderboardQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});

// গ্লোবাল লিডারবোর্ড কুয়েরি ভ্যালিডেশন
const globalLeaderboardQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(10),
  classLevel: z.coerce.number().int().min(1).max(12).optional(),
  subject: z.string().trim().optional(),
});

// লিস্ট ফিল্টারিং ভ্যালিডেশন
const filterQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(10),
  searchTerm: z.string().trim().optional(),
  classLevel: z.string().trim().optional(),
  subject: z.string().trim().optional(),
  status: z
    .enum(["upcoming", "live", "ongoing", "ended", "anytime", "all"])
    .optional()
    .default("all"),
  sortBy: z
    .enum(["createdAt", "startTime", "title", "durationMinutes", "releaseDate"])
    .optional()
    .default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
  isPublished: z
    .enum(["true", "false"])
    .optional()
    .transform((val) => (val === undefined ? undefined : val === "true")),
});

export const ScheduledExamValidation = {
  createScheduledExamSchema,
  updateScheduledExamSchema,
  leaderboardQuerySchema,
  globalLeaderboardQuerySchema,
  filterQuerySchema,
};
