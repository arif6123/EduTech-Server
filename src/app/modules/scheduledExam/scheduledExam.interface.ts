import { McqOption } from "@prisma/client";

// একক প্রশ্ন তৈরির পেলোড
export interface ICreateScheduledQuestion {
  question: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOption: McqOption;
  explanation: string;
  chapter: string;
}

// শিডিউলড এক্সাম তৈরির মূল পেলোড (exactOptionalPropertyTypes সাপোর্টেড)
export interface ICreateScheduledExamPayload {
  title: string;
  classLevel: number;
  subject: string;
  startTime?: string | null | undefined; // ISO DateTime (Anytime হলে null/undefined)
  endTime?: string | null | undefined;   // ISO DateTime (Anytime হলে null/undefined)
  durationMinutes: number;
  isPublished?: boolean | undefined;
  questions?: ICreateScheduledQuestion[] | undefined;
  existingQuestionIds?: string[] | undefined;
}

// এক্সাম স্ট্যাটাস ফিল্টার টাইপ (Anytime ও Ongoing সাপোর্টেড)
export type TExamStatusFilter =
  | "upcoming"
  | "live"
  | "ongoing"
  | "ended"
  | "anytime"
  | "all";

// লিস্ট ফিল্টার কুয়েরি ইন্টারফেস (মাল্টি-সাবজেক্ট, মাল্টি-ক্লাস ও সর্টিং সাপোর্টেড)
export interface IScheduledExamFilterQuery {
  page?: number | undefined;
  limit?: number | undefined;
  searchTerm?: string | undefined;
  classLevel?: string | number | undefined;
  subject?: string | undefined;
  status?: TExamStatusFilter | undefined;
  sortBy?: "createdAt" | "startTime" | "title" | "durationMinutes" | "releaseDate" | undefined;
  sortOrder?: "asc" | "desc" | undefined;
  isPublished?: boolean | undefined;
}

// এক্সাম আপডেট করার পেলোড
export interface IUpdateScheduledExamPayload {
  title?: string | undefined;
  classLevel?: number | undefined;
  subject?: string | undefined;
  startTime?: string | null | undefined;
  endTime?: string | null | undefined;
  durationMinutes?: number | undefined;
  isPublished?: boolean | undefined;
}

// লিডারবোর্ড কুয়েরি ইন্টারফেস
export interface ILeaderboardQuery {
  page?: number | undefined;
  limit?: number | undefined;
}

// লিডারবোর্ডের একক র‍্যাঙ্কিং এন্ট্রি
export interface ILeaderboardEntry {
  rank: number;
  studentId: string;
  studentName: string;
  studentAvatar: string | null;
  score: number;
  totalScore: number;
  timeTakenSeconds: number;
  submittedAt: Date;
}

// গ্লোবাল লিডারবোর্ড কুয়েরি ইন্টারফেস
export interface IGlobalLeaderboardQuery {
  page?: number | undefined;
  limit?: number | undefined;
  classLevel?: number | undefined;
  subject?: string | undefined;
}

// গ্লোবাল লিডারবোর্ডের একক মেরিট এন্ট্রি (UI সামঞ্জস্যপূর্ণ)
export interface IGlobalMeritEntry {
  rank: number;
  rankDisplay: string;
  studentId: string;
  studentName: string;
  studentAvatar: string | null;
  institution: string | null;
  score: number;
  totalMarks: number;
  scoreDisplay: string;
  accuracy: number;
  accuracyDisplay: string;
  timeTakenSeconds: number;
  timeTakenDisplay: string;
  isCurrentUser: boolean;
}

// ইউজারের নিজস্ব পারসোনাল স্ট্যাটাস কার্ড (Top Pinned Card)
export interface IStudentGlobalStats {
  rank: number;
  rankDisplay: string;
  studentName: string;
  classLevel: string;
  percentileText: string;
  totalTests: number;
  totalTestsDisplay: string;
  avgAccuracy: number;
  avgAccuracyDisplay: string;
  totalPoints: number;
  totalPointsDisplay: string;
}
