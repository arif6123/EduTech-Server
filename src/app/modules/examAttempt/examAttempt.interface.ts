import type { McqOption } from "@prisma/client";

export type THistoryType = "ALL" | "SCHEDULED" | "AI_GENERATED";

export interface ISubmitAnswer {
  questionId: string;
  selectedOption: McqOption;
}

export interface ISubmitExamPayload {
  answers: ISubmitAnswer[];
}

export interface IExamResultQuestion {
  questionId: string;
  questionOrder: number;
  question: string;
  options: Record<McqOption, string>;
  selectedOption: McqOption;
  correctOption: McqOption;
  isCorrect: boolean;
  explanation: string;
}

export interface IExamResult {
  attemptId: string;
  setId: string;
  title: string;
  subject: string;
  classLevel: number;
  submittedAt: Date;
  summary: {
    score: number;
    totalScore: number;
    correctAnswers: number;
    wrongAnswers: number;
    accuracy: number;
  };
  questions: IExamResultQuestion[];
}
