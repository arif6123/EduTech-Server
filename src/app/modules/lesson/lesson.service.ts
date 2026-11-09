/* eslint-disable @typescript-eslint/no-explicit-any */
import { GoogleGenAI } from "@google/genai";
import { prisma } from "../../config/prisma";
import { ILesson } from "./lesson.interface";
import AppError from "../../errorHelpers/AppError";
import httpStatus from "http-status-codes";

// Helper: Format seconds to MM:SS string
const formatSecondsToTime = (totalSeconds: number): string => {
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  return `${mins < 10 ? "0" : ""}${mins}:${secs < 10 ? "0" : ""}${secs}`;
};

const createLesson = async (payload: ILesson) => {
  const { section, ...rest } = payload;
  const lesson = await prisma.lesson.create({
    data: {
      ...rest,
      sectionId: String(section),
    },
  });
  return lesson;
};

const getLessonsBySection = async (sectionId: string) => {
  const lessons = await prisma.lesson.findMany({
    where: { sectionId },
    orderBy: { order: "asc" },
  });

  return lessons;
};

const updateLesson = async (lessonId: string, payload: any) => {
  const { section, id, ...rest } = payload;
  const updateData: any = { ...rest };
  if (section) {
    updateData.sectionId = String(section);
  }
  const lesson = await prisma.lesson.update({
    where: { id: lessonId },
    data: updateData,
  });
  return lesson;
};

const deleteLesson = async (lessonId: string) => {
  const lesson = await prisma.lesson.delete({
    where: { id: lessonId },
  });
  return lesson;
};

const getLessonTranscript = async (lessonId: string) => {
  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    select: { id: true, title: true, transcript: true, durationSeconds: true },
  });

  if (!lesson) {
    throw new AppError(httpStatus.NOT_FOUND, "Lesson not found");
  }

  let segments: { id: string; time: string; seconds: number; text: string }[] = [];

  if (lesson.transcript) {
    try {
      const parsed = JSON.parse(lesson.transcript);
      if (Array.isArray(parsed) && parsed.length > 0) {
        segments = parsed;
      }
    } catch {
      // Split plain text by sentences (supports English .?! and Bengali ।) and calculate dynamic timestamps
      const sentences = lesson.transcript
        .split(/(?<=[.?!|।])\s+/)
        .map((s) => s.trim())
        .filter(Boolean);

      const totalSec = lesson.durationSeconds || 600;
      const step = Math.max(1, Math.floor(totalSec / Math.max(1, sentences.length)));

      segments = sentences.map((text, idx) => {
        const sec = Math.min(totalSec, idx * step);
        return {
          id: `tr-${idx + 1}`,
          time: formatSecondsToTime(sec),
          seconds: sec,
          text,
        };
      });
    }
  }

  // Fallback default sample segments if transcript was empty
  if (segments.length === 0) {
    segments = [
      {
        id: "tr-1",
        time: "00:05",
        seconds: 5,
        text: `Welcome to "${lesson.title}". In this lesson, we will explore the core concepts and principles.`,
      },
      {
        id: "tr-2",
        time: "01:15",
        seconds: 75,
        text: "Let's first review the fundamental prerequisites and foundational architecture.",
      },
      {
        id: "tr-3",
        time: "03:40",
        seconds: 220,
        text: "Now observe the step-by-step practical implementation and key formulas.",
      },
      {
        id: "tr-4",
        time: "06:20",
        seconds: 380,
        text: "Be mindful of common edge cases and best optimization practices in this area.",
      },
      {
        id: "tr-5",
        time: "09:50",
        seconds: 590,
        text: "Summary and takeaways before proceeding to the next exercise.",
      },
    ];
  }

  return segments;
};

const updateLessonTranscript = async (lessonId: string, transcriptData: any) => {
  const content =
    typeof transcriptData === "string" ? transcriptData : JSON.stringify(transcriptData);
  const lesson = await prisma.lesson.update({
    where: { id: lessonId },
    data: { transcript: content },
  });
  return lesson;
};

const chatWithLessonAI = async (
  lessonId: string,
  userMessage: string,
  conversationHistory?: Array<{ role: string; content: string }>
) => {
  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    include: {
      section: {
        include: {
          course: true,
        },
      },
    },
  });

  if (!lesson) {
    throw new AppError(httpStatus.NOT_FOUND, "Lesson not found");
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new AppError(
      httpStatus.INTERNAL_SERVER_ERROR,
      "Backend Error: GEMINI_API_KEY is not configured"
    );
  }

  const ai = new GoogleGenAI({ apiKey });

  // Format transcript context if available
  let transcriptContext = "";
  if (lesson.transcript) {
    try {
      const parsed = JSON.parse(lesson.transcript);
      if (Array.isArray(parsed)) {
        transcriptContext = parsed.map((p: any) => `[${p.time}] ${p.text}`).join("\n");
      } else {
        transcriptContext = lesson.transcript;
      }
    } catch {
      transcriptContext = lesson.transcript;
    }
  }

  const systemInstruction = `You are the EduTech AI Course Assistant, a world-class STEM and computer science tutor.
You are currently helping a student who is learning from the following lesson:
Course: ${lesson.section.course.title}
Module/Section: ${lesson.section.title}
Lesson Title: ${lesson.title}
${transcriptContext ? `Lesson Transcript Content:\n${transcriptContext}\n` : ""}

CRITICAL TEACHING & FORMULA FORMATTING GUIDELINES:
1. Always explain the underlying THEORY thoroughly with intuitive concepts, step-by-step logic, and clear real-world examples.
2. WHENEVER a formula, mathematical law, equation, or code implementation is mentioned or relevant, ALWAYS isolate it in a dedicated code block with syntax identifier 'formula', 'math', or the programming language name (e.g. \`\`\`formula, \`\`\`math, \`\`\`typescript, \`\`\`python).
3. Inside each formula code block, explicitly define each variable and its unit.
   Example:
   \`\`\`formula
   F = m * a
   Where:
   • F = Net Force (in Newtons, N)
   • m = Mass of the object (in kg)
   • a = Acceleration produced (in m/s²)
   \`\`\`
4. In normal text and prose, NEVER use raw LaTeX dollar delimiters like $\\theta$ or $\\circ$. Instead, use clean readable Unicode characters (such as θ, α, °, R_max, F_net, m/s²).
5. DO NOT use emojis (no 💡, 🪄, 🚀, etc.). Use clean text titles like "### Key Takeaways", "### Concept Breakdown".
6. If the student asks for "Key takeaways", provide a structured summary of the core principles and all relevant formulas in code blocks.
7. If the student asks for "Quick Quiz", provide 2 distinct, highly relevant practice questions with answers and step-by-step solutions.
8. Support Bengali or English naturally based on the student's question and lesson context. Keep all mathematical formulas in clean standard notation inside formula code blocks.
9. Be encouraging, clear, educational, and structured with bold headers and bullet points.`;

  // Build message history
  const contents: any[] = [];

  // Add previous conversation if provided
  if (conversationHistory && Array.isArray(conversationHistory)) {
    for (const item of conversationHistory.slice(-6)) {
      contents.push({
        role: item.role === "user" ? "user" : "model",
        parts: [{ text: item.content }],
      });
    }
  }

  // Add current user query
  contents.push({
    role: "user",
    parts: [{ text: userMessage }],
  });

  const modelCandidates = [
    process.env.GEMINI_MODEL || "gemini-3.8-flash",
    "gemini-3.5-flash-lite",
    "gemini-2.5-flash",
  ];

  let replyText = "";
  let lastError: any = null;

  for (const modelName of modelCandidates) {
    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents,
        config: {
          systemInstruction,
          temperature: 0.5,
          maxOutputTokens: 2048,
        },
      });

      if (response && response.text) {
        replyText = response.text;
        break;
      }
    } catch (err: any) {
      lastError = err;
      continue;
    }
  }

  if (!replyText) {
    throw new AppError(
      httpStatus.BAD_GATEWAY,
      `AI Service temporarily unavailable: ${lastError?.message || "Unknown error"}`
    );
  }

  return {
    reply: replyText,
    timestamp: new Date().toISOString(),
  };
};

export const LessonService = {
  createLesson,
  getLessonsBySection,
  updateLesson,
  deleteLesson,
  getLessonTranscript,
  updateLessonTranscript,
  chatWithLessonAI,
};
