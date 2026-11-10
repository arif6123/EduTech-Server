/* eslint-disable @typescript-eslint/no-explicit-any */
import { GoogleGenAI } from "@google/genai";
import httpStatus from "http-status-codes";
import AppError from "../errorHelpers/AppError";

let aiClient: GoogleGenAI | null = null;

// সিঙ্গেলটন প্যাটার্নে AI ক্লায়েন্ট ইনিশিয়ালাইজ করা
const getAiClient = (): GoogleGenAI => {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      // Backend Error: কনফিগারেশন অনুপস্থিত
      throw new AppError(
        httpStatus.INTERNAL_SERVER_ERROR,
        "Backend Error: GEMINI_API_KEY is not configured on the server"
      );
    }
    aiClient = new GoogleGenAI({ apiKey });
  }
  return aiClient;
};

/**
 * একাধিক প্রশ্নের জন্য ১টি মাত্র API কলে 768-ডাইমেনশনের ব্যাচ ভেক্টর তৈরি করা
 * Google Gemini-এর gemini-embedding-001 মডেল ব্যবহার করে 768 ডাইমেনশনে রেডিউস করা হচ্ছে
 */
export const generateBatchEmbeddings = async (
  texts: string[]
): Promise<number[][]> => {
  if (!texts.length) return [];

  const ai = getAiClient();

  try {
    // gemini-embedding-001 মডেলে ব্যাচ রিকোয়েস্ট (outputDimensionality: 768 নিশ্চিত করা)
    const response = await ai.models.embedContent({
      model: "gemini-embedding-001",
      contents: texts,
      config: {
        outputDimensionality: 768,
      },
    });

    if (response.embeddings && response.embeddings.length === texts.length) {
      return response.embeddings.map((e) => e.values || []);
    }

    // অল্টারনেটিভ ফলব্যাক: কোনো কারণে ব্যাচ মিসম্যাচ হলে প্যারালাল কল
    const individualResults = await Promise.all(
      texts.map((text) =>
        ai.models.embedContent({
          model: "gemini-embedding-001",
          contents: text,
          config: {
            outputDimensionality: 768,
          },
        })
      )
    );

    return individualResults.map(
      (res) => res.embeddings?.[0]?.values || []
    );
  } catch (error) {
    // Provider / External Service Error হ্যান্ডলিং
    console.error("Embedding generation failed (Backend Service Error):", error);
    throw new AppError(
      httpStatus.BAD_GATEWAY,
      "Backend Error: Failed to generate question vector embeddings. Please retry."
    );
  }
};
