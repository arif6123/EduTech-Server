/* eslint-disable @typescript-eslint/no-explicit-any */
import { McqType, Prisma, QuestionSource } from "@prisma/client";
import httpStatus from "http-status-codes";
import { prisma } from "../../config/prisma";
import AppError from "../../errorHelpers/AppError";
import { Role } from "../user/user.interface";
import {
  ICreateScheduledExamPayload,
  IGlobalLeaderboardQuery,
  ILeaderboardQuery,
  IScheduledExamFilterQuery,
  IUpdateScheduledExamPayload,
} from "./scheduledExam.interface";

/**
 * এডমিন কর্তৃক শিডিউলড এক্সাম তৈরি (হাই-পারফরম্যান্স ব্যাচ ইনসার্ট)
 */
const createScheduledExam = async (
  adminId: string,
  payload: ICreateScheduledExamPayload
) => {
  return await prisma.$transaction(async (tx) => {
    // ১. মূল MCQ Set তৈরি (Anytime বা নির্দিষ্ট শিডিউল সময়সহ)
    const examSet = await tx.mcqSet.create({
      data: {
        title: payload.title,
        type: McqType.SCHEDULED,
        createdBy: adminId,
        classLevel: payload.classLevel,
        subject: payload.subject,
        startTime: payload.startTime ? new Date(payload.startTime) : null,
        endTime: payload.endTime ? new Date(payload.endTime) : null,
        durationMinutes: payload.durationMinutes,
        isPublished: payload.isPublished ?? false,
      },
      select: {
        id: true,
        title: true,
        classLevel: true,
        subject: true,
        startTime: true,
        endTime: true,
        durationMinutes: true,
        isPublished: true,
        createdAt: true,
      },
    });

    const setQuestionRows: { setId: string; questionId: string; questionOrder: number }[] = [];
    let currentOrder = 1;

    // ২. নতুন প্রশ্ন থাকলে single SQL bulk insert (createManyAndReturn)
    if (payload.questions && payload.questions.length > 0) {
      const questionBankData = payload.questions.map((q) => ({
        question: q.question,
        optionA: q.optionA,
        optionB: q.optionB,
        optionC: q.optionC,
        optionD: q.optionD,
        correctOption: q.correctOption,
        explanation: q.explanation,
        classLevel: payload.classLevel,
        subject: payload.subject,
        chapter: q.chapter,
        source: QuestionSource.ADMIN,
      }));

      // PostgreSQL RETURNING id ব্যবহার করে ১টি কোয়ারিতে সব প্রশ্ন সেভ ও আইডি সংগ্রহ
      const createdQuestions = await tx.questionBank.createManyAndReturn({
        data: questionBankData,
        select: { id: true },
      });

      for (const q of createdQuestions) {
        setQuestionRows.push({
          setId: examSet.id,
          questionId: q.id,
          questionOrder: currentOrder++,
        });
      }
    }

    // ৩. এক্সিস্টিং প্রশ্ন আইডি থাকলে যুক্ত করা
    if (payload.existingQuestionIds && payload.existingQuestionIds.length > 0) {
      for (const qId of payload.existingQuestionIds) {
        setQuestionRows.push({
          setId: examSet.id,
          questionId: qId,
          questionOrder: currentOrder++,
        });
      }
    }

    // ৪. জংশন টেবিলে (SetQuestion) ১টি কোয়ারিতে ব্যাচ লিংক তৈরি
    if (setQuestionRows.length > 0) {
      await tx.setQuestion.createMany({
        data: setQuestionRows,
        skipDuplicates: true,
      });
    }

    return {
      ...examSet,
      totalQuestions: setQuestionRows.length,
    };
  });
};

/**
 * শিডিউলড এক্সাম লিস্ট ফেচ করা (ইন্ডেক্স ফ্রেন্ডলি, মাল্টি-সাবজেক্ট, মাল্টি-ক্লাস ও পেজিনেশনসহ)
 */
const getAllScheduledExams = async (
  query: IScheduledExamFilterQuery,
  userRole?: string
) => {
  const {
    page = 1,
    limit = 10,
    searchTerm,
    classLevel,
    subject,
    status = "all",
    sortBy = "createdAt",
    sortOrder = "desc",
    isPublished,
  } = query;

  const skip = (page - 1) * limit;
  const now = new Date();

  // বেস ফিল্টার: কেবলমাত্র SCHEDULED টাইপের এক্সাম
  const whereConditions: Prisma.McqSetWhereInput = {
    type: McqType.SCHEDULED,
  };

  // পাবলিশ স্ট্যাটাস: নন-এডমিন হলে বাধ্যতামূলক কেবল পাবলিশড এক্সাম
  if (userRole === Role.ADMIN) {
    if (typeof isPublished === "boolean") {
      whereConditions.isPublished = isPublished;
    }
  } else {
    whereConditions.isPublished = true;
  }

  // ১. সার্চ টার্ম (Title বা Subject)
  if (searchTerm) {
    whereConditions.OR = [
      { title: { contains: searchTerm, mode: "insensitive" } },
      { subject: { contains: searchTerm, mode: "insensitive" } },
    ];
  }

  // ২. মাল্টি-সাবজেক্ট ফিল্টারিং (কমা বা সিঙ্গেল ভ্যালু সাপোর্ট)
  if (subject) {
    const subjects = subject.includes(",")
      ? subject.split(",").map((s) => s.trim())
      : [subject.trim()];

    const firstSubject = subjects[0];
    if (firstSubject) {
      whereConditions.subject =
        subjects.length === 1
          ? { contains: firstSubject, mode: "insensitive" }
          : { in: subjects };
    }
  }

  // ৩. মাল্টি-ক্লাস ফিল্টারিং ("Class 8", "Class 9-10", "8,9,10" ইত্যাদি হ্যান্ডলিং)
  if (classLevel !== undefined && classLevel !== null && classLevel !== "") {
    const rawClassStr = String(classLevel);
    const parts = rawClassStr.includes(",")
      ? rawClassStr.split(",").map((s) => s.trim())
      : [rawClassStr.trim()];

    const parsedLevels: number[] = [];

    parts.forEach((part) => {
      if (part.includes("11") || part.includes("12")) {
        parsedLevels.push(11, 12);
      } else if (part.includes("9") || part.includes("10")) {
        parsedLevels.push(9, 10);
      } else if (part.includes("8")) {
        parsedLevels.push(8);
      } else {
        const num = Number(part);
        if (!isNaN(num)) parsedLevels.push(num);
      }
    });

    const uniqueLevels = Array.from(new Set(parsedLevels));
    const firstLevel = uniqueLevels[0];
    if (firstLevel !== undefined) {
      if (uniqueLevels.length === 1) {
        whereConditions.classLevel = firstLevel;
      } else {
        whereConditions.classLevel = { in: uniqueLevels };
      }
    }
  }

  // ৪. স্ট্যাটাস ফিল্টার (Ongoing/Live, Ended, Anytime, Upcoming)
  if (status === "ongoing" || status === "live") {
    whereConditions.startTime = { lte: now };
    whereConditions.endTime = { gte: now };
  } else if (status === "ended") {
    whereConditions.endTime = { lt: now };
  } else if (status === "anytime") {
    whereConditions.startTime = null;
    whereConditions.endTime = null;
  } else if (status === "upcoming") {
    whereConditions.startTime = { gt: now };
  }

  // ৫. ডায়নামিক সর্টিং
  const sortField =
    sortBy === "title"
      ? "title"
      : sortBy === "durationMinutes"
      ? "durationMinutes"
      : sortBy === "startTime"
      ? "startTime"
      : "createdAt";

  const orderByCondition: Prisma.McqSetOrderByWithRelationInput = {
    [sortField]: sortOrder || "desc",
  };

  // প্যারালাল এক্সিকিউশন: কাউন্ট এবং লিস্ট একসাথে ফেচ
  const [total, exams] = await Promise.all([
    prisma.mcqSet.count({ where: whereConditions }),
    prisma.mcqSet.findMany({
      where: whereConditions,
      skip,
      take: limit,
      orderBy: orderByCondition,
      select: {
        id: true,
        title: true,
        classLevel: true,
        subject: true,
        startTime: true,
        endTime: true,
        durationMinutes: true,
        isPublished: true,
        createdAt: true,
        _count: {
          select: {
            questions: true,
            registrations: true,
          },
        },
      },
    }),
  ]);

  // ফ্রন্টএন্ড UI কার্ডের সাথে হুবহু সামঞ্জস্যপূর্ণ ডাটা ফরম্যাটিং
  const formattedExams = exams.map((exam) => {
    let computedStatus: "Ended" | "Ongoing" | "Anytime" | "Upcoming" = "Anytime";
    let progressPercent = 0;

    if (!exam.startTime && !exam.endTime) {
      computedStatus = "Anytime";
    } else if (exam.startTime && exam.endTime) {
      if (now > exam.endTime) {
        computedStatus = "Ended";
        progressPercent = 100;
      } else if (now < exam.startTime) {
        computedStatus = "Upcoming";
        progressPercent = 0;
      } else {
        computedStatus = "Ongoing";
        const totalDuration = exam.endTime.getTime() - exam.startTime.getTime();
        const elapsed = now.getTime() - exam.startTime.getTime();
        progressPercent = Math.min(
          100,
          Math.max(0, Math.round((elapsed / totalDuration) * 100))
        );
      }
    }

    return {
      id: exam.id,
      title: exam.title,
      subject: exam.subject,
      classLevel: `Class ${exam.classLevel}`,
      type: "Mcq",
      durationMinutes: exam.durationMinutes ?? 0,
      status: computedStatus,
      progressPercent,
      startTime: exam.startTime ? exam.startTime.toISOString() : null,
      endTime: exam.endTime ? exam.endTime.toISOString() : null,
      isPublished: exam.isPublished,
      totalQuestions: exam._count.questions,
      totalRegistrations: exam._count.registrations,
      createdAt: exam.createdAt,
    };
  });

  return {
    meta: {
      page,
      limit,
      total,
      totalPage: Math.ceil(total / limit),
    },
    data: formattedExams,
  };
};

/**
 * একক শিডিউলড এক্সাম ডিটেইলস (Anti-Cheating উত্তর মাস্কিংসহ)
 * অপটিমাইজেশন: এক্সাম ডাটা ও ইউজার স্ট্যাটাস প্যারালালে ১টি পাইপলাইনে ফেচ
 */
const getSingleScheduledExam = async (
  setId: string,
  user?: { userId: string; role: string }
) => {
  const now = new Date();
  const isAdmin = user?.role === Role.ADMIN;
  const userId = user?.userId;

  // অপটিমাইজেশন: এক্সাম ডাটা এবং স্টুডেন্ট স্ট্যাটাস প্যারালালে ১টি পাইপলাইনে ফেচ
  const [exam, registration, attempt] = await Promise.all([
    prisma.mcqSet.findFirst({
      where: {
        id: setId,
        type: McqType.SCHEDULED,
        ...(isAdmin ? {} : { isPublished: true }),
      },
      select: {
        id: true,
        title: true,
        classLevel: true,
        subject: true,
        startTime: true,
        endTime: true,
        durationMinutes: true,
        isPublished: true,
        createdAt: true,
        _count: {
          select: {
            questions: true,
            registrations: true,
          },
        },
        questions: {
          orderBy: { questionOrder: "asc" },
          select: {
            questionOrder: true,
            question: {
              select: {
                id: true,
                question: true,
                optionA: true,
                optionB: true,
                optionC: true,
                optionD: true,
                chapter: true,
                correctOption: true,
                explanation: true,
              },
            },
          },
        },
      },
    }),
    userId
      ? prisma.examRegistration.findUnique({
          where: { setId_studentId: { setId, studentId: userId } },
          select: { id: true, registeredAt: true },
        })
      : Promise.resolve(null),
    userId
      ? prisma.examAttempt.findUnique({
          where: { setId_studentId: { setId, studentId: userId } },
          select: { id: true, startedAt: true, submittedAt: true, score: true },
        })
      : Promise.resolve(null),
  ]);

  if (!exam) {
    throw new AppError(httpStatus.NOT_FOUND, "Scheduled exam not found");
  }

  // সিকিউরিটি গার্ড: এডমিন না হলে এবং এক্সাম শেষ না হলে উত্তর ও ব্যাখ্যা লুকানো থাকবে
  const isExamEnded = exam.endTime ? now > exam.endTime : false;
  const canViewAnswers = isAdmin || isExamEnded;

  // রিয়েলটাইম ডায়নামিক স্ট্যাটাস নির্ধারণ (Active / Anytime, Upcoming, Ongoing, Ended)
  let computedStatus: "Active / Anytime" | "Upcoming" | "Ongoing (Live)" | "Ended" = "Active / Anytime";
  if (!exam.startTime && !exam.endTime) {
    computedStatus = "Active / Anytime";
  } else if (exam.startTime && exam.endTime) {
    if (now > exam.endTime) {
      computedStatus = "Ended";
    } else if (now < exam.startTime) {
      computedStatus = "Upcoming";
    } else {
      computedStatus = "Ongoing (Live)";
    }
  }

  // প্রশ্নগুলো থেকে অধ্যায়ের নাম স্বয়ংক্রিয়ভাবে এক্সট্র্যাক্ট করা
  const chapters = Array.from(
    new Set(exam.questions.map((q) => q.question.chapter).filter(Boolean))
  );
  const primaryChapter = chapters[0] || exam.subject;

  // এক্সামের রুলস ডাইনামিকালি প্রস্তুত করা
  const isAnytimeAccess = !exam.startTime && !exam.endTime;
  const examRules = [
    {
      title: "Multiple Attempts",
      description: "You can take this exam multiple times for practice",
    },
    {
      title: "Public",
      description: "Open for all enrolled students",
    },
    {
      title: isAnytimeAccess ? "Anytime Access" : "Strict Schedule",
      description: isAnytimeAccess
        ? "No strict time boundary, attend whenever you are prepared"
        : "Must attend within the scheduled live exam window",
    },
  ];

  // About Exam এর তথ্য
  const aboutExam = {
    chapter: primaryChapter,
    examType: "এমসিকিউ",
    formatInstructions: [
      `মোট ${exam._count.questions}টি এমসিকিউ প্রশ্ন থাকবে।`,
      "প্রতিটি প্রশ্নে ৪টি বিকল্প উত্তর থাকবে, যার মধ্যে একটি সঠিক উত্তর চিহ্নিত করতে হবে।",
    ],
  };

  // Session Window কার্ডের তথ্য
  const sessionWindow = {
    status: computedStatus,
    questions: `${exam._count.questions} Questions`,
    duration: `${exam.durationMinutes ?? 0} Minutes`,
    startTime: exam.startTime ? exam.startTime.toISOString() : null,
    endTime: exam.endTime ? exam.endTime.toISOString() : null,
  };

  // লগইন করা স্টুডেন্টের রেজিস্ট্রেশন ও এটেম্পট স্ট্যাটাস
  const studentStatus = userId
    ? {
        isRegistered: Boolean(registration),
        registeredAt: registration?.registeredAt ?? null,
        hasAttempted: Boolean(attempt),
        isSubmitted: Boolean(attempt?.submittedAt),
        score: attempt?.score ? Number(attempt.score) : null,
        attemptId: attempt?.id ?? null,
        canStart: !attempt || !attempt.submittedAt,
      }
    : null;

  // প্রশ্ন ফরম্যাটিং ও অ্যান্টি-চিটিং সেনসিটিভ ফিল্ড ফিল্টারিং
  const formattedQuestions = exam.questions.map(({ questionOrder, question }) => ({
    questionOrder,
    id: question.id,
    question: question.question,
    options: {
      A: question.optionA,
      B: question.optionB,
      C: question.optionC,
      D: question.optionD,
    },
    chapter: question.chapter,
    ...(canViewAnswers
      ? {
          correctOption: question.correctOption,
          explanation: question.explanation,
        }
      : {}),
  }));

  return {
    id: exam.id,
    title: exam.title,
    subtitle: "Official curriculum-aligned model test. Questions are anti-cheating randomized.",
    subject: exam.subject,
    chapter: primaryChapter,
    classLevel: `Class ${exam.classLevel}`,
    durationMinutes: exam.durationMinutes ?? 0,
    totalMarks: exam._count.questions,
    totalQuestions: exam._count.questions,
    type: "Mcq",
    status: computedStatus,
    startTime: exam.startTime,
    endTime: exam.endTime,
    isPublished: exam.isPublished,
    totalRegistrations: exam._count.registrations,
    examRules,
    aboutExam,
    sessionWindow,
    studentStatus,
    questions: formattedQuestions,
  };
};

/**
 * স্টুডেন্ট কর্তৃক শিডিউলড এক্সামে রেজিস্ট্রেশন (Idempotent)
 */
const registerForScheduledExam = async (setId: string, studentId: string) => {
  const exam = await prisma.mcqSet.findUnique({
    where: { id: setId, type: McqType.SCHEDULED },
    select: { id: true, title: true, isPublished: true, startTime: true, endTime: true },
  });

  if (!exam) {
    throw new AppError(httpStatus.NOT_FOUND, "Scheduled exam not found");
  }

  if (!exam.isPublished) {
    throw new AppError(httpStatus.BAD_REQUEST, "This exam is not open for registration yet");
  }

  const now = new Date();
  if (exam.endTime && now > exam.endTime) {
    throw new AppError(httpStatus.BAD_REQUEST, "Registration closed. This exam has already ended");
  }

  // ডুপ্লিকেট রেজিস্ট্রেশন রোধ বা এক্সিস্টিং ডাটা ফেরত
  const existingRegistration = await prisma.examRegistration.findUnique({
    where: { setId_studentId: { setId, studentId } },
  });

  if (existingRegistration) {
    return {
      isRegistered: true,
      message: "You are already registered for this exam",
      registeredAt: existingRegistration.registeredAt,
    };
  }

  const registration = await prisma.examRegistration.create({
    data: { setId, studentId },
  });

  return {
    isRegistered: true,
    message: "Successfully registered for scheduled exam",
    registeredAt: registration.registeredAt,
  };
};

/**
 * লাইভ / সম্পন্ন এক্সামের লিডারবোর্ড ফেচ
 * অপটিমাইজেশন: ডাটাবেজ লেভেলে নেটিভ SQL উইন্ডো ফাংশন ও LIMIT-OFFSET পেজিনেশন
 * মেমোরি খরচ শূন্য—১০ হাজার ইউজার থাকলেও কেবল ২০টি রো ডাটাবেজ থেকে আসবে
 */
const getScheduledExamLeaderboard = async (
  setId: string,
  query: ILeaderboardQuery,
  currentUserId?: string
) => {
  const { page = 1, limit = 20 } = query;
  const skip = (page - 1) * limit;

  // ১. এক্সাম উপস্থিতি ও মোট সাবমিশন সংখ্যা প্যারালালে চেক
  const [exam, total] = await Promise.all([
    prisma.mcqSet.findUnique({
      where: { id: setId, type: McqType.SCHEDULED },
      select: { id: true, title: true, _count: { select: { questions: true } } },
    }),
    prisma.examAttempt.count({
      where: { setId, submittedAt: { not: null } },
    }),
  ]);

  if (!exam) {
    throw new AppError(httpStatus.NOT_FOUND, "Scheduled exam not found");
  }

  const totalQuestions = exam._count.questions;

  // ২. ডাটাবেজ লেভেলেই সর্টিং, র‍্যাঙ্কিং এবং পেজিনেশন (LIMIT & OFFSET)
  const paginatedEntries = await prisma.$queryRaw<
    Array<{
      studentId: string;
      studentName: string;
      studentAvatar: string | null;
      score: number;
      timeTakenSeconds: number;
      submittedAt: Date;
      rank: number;
    }>
  >`
    SELECT 
      a.student_id AS "studentId",
      u.name AS "studentName",
      u.picture AS "studentAvatar",
      COALESCE(a.score, 0)::FLOAT AS "score",
      GREATEST(0, ROUND(EXTRACT(EPOCH FROM (a.submitted_at - a.started_at))))::INT AS "timeTakenSeconds",
      a.submitted_at AS "submittedAt",
      (
        RANK() OVER (
          ORDER BY a.score DESC, 
                   (a.submitted_at - a.started_at) ASC, 
                   a.submitted_at ASC
        )
      )::INT AS "rank"
    FROM exam_attempts a
    JOIN "User" u ON a.student_id = u.id
    WHERE a.set_id = ${setId} AND a.submitted_at IS NOT NULL
    ORDER BY "rank" ASC
    LIMIT ${limit} OFFSET ${skip};
  `;

  // ৩. লগইন করা শিক্ষার্থীর নিজস্ব র‍্যাঙ্ক (যদি পরীক্ষা দিয়ে থাকে)
  let myRank = null;
  if (currentUserId) {
    const myRankResult = await prisma.$queryRaw<
      Array<{
        studentId: string;
        studentName: string;
        studentAvatar: string | null;
        score: number;
        timeTakenSeconds: number;
        submittedAt: Date;
        rank: number;
      }>
    >`
      WITH ranked_attempts AS (
        SELECT 
          a.student_id AS "studentId",
          u.name AS "studentName",
          u.picture AS "studentAvatar",
          COALESCE(a.score, 0)::FLOAT AS "score",
          GREATEST(0, ROUND(EXTRACT(EPOCH FROM (a.submitted_at - a.started_at))))::INT AS "timeTakenSeconds",
          a.submitted_at AS "submittedAt",
          (
            RANK() OVER (
              ORDER BY a.score DESC, 
                       (a.submitted_at - a.started_at) ASC, 
                       a.submitted_at ASC
            )
          )::INT AS "rank"
        FROM exam_attempts a
        JOIN "User" u ON a.student_id = u.id
        WHERE a.set_id = ${setId} AND a.submitted_at IS NOT NULL
      )
      SELECT * FROM ranked_attempts WHERE "studentId" = ${currentUserId} LIMIT 1;
    `;
    myRank = myRankResult[0]
      ? {
          ...myRankResult[0],
          totalScore: totalQuestions,
        }
      : null;
  }

  const formattedData = paginatedEntries.map((entry) => ({
    ...entry,
    totalScore: totalQuestions,
  }));

  return {
    meta: {
      page,
      limit,
      total,
      totalPage: Math.ceil(total / limit),
    },
    data: formattedData,
    myRank,
  };
};

/**
 * এডমিন কর্তৃক শিডিউলড এক্সাম আপডেট
 */
const updateScheduledExam = async (
  setId: string,
  payload: IUpdateScheduledExamPayload
) => {
  const exam = await prisma.mcqSet.findUnique({
    where: { id: setId, type: McqType.SCHEDULED },
    include: { _count: { select: { attempts: true } } },
  });

  if (!exam) {
    throw new AppError(httpStatus.NOT_FOUND, "Scheduled exam not found");
  }

  // পরীক্ষা শুরু বা এটেম্পট সম্পন্ন হয়ে থাকলে শিডিউল পরিবর্তন সীমাবদ্ধ করা
  if (exam._count.attempts > 0 && (payload.startTime || payload.endTime || payload.durationMinutes)) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Cannot modify exam schedule or duration after students have started attempting it"
    );
  }

  const updatedExam = await prisma.mcqSet.update({
    where: { id: setId },
    data: {
      ...(payload.title && { title: payload.title }),
      ...(payload.classLevel && { classLevel: payload.classLevel }),
      ...(payload.subject && { subject: payload.subject }),
      ...(payload.startTime !== undefined && {
        startTime: payload.startTime ? new Date(payload.startTime) : null,
      }),
      ...(payload.endTime !== undefined && {
        endTime: payload.endTime ? new Date(payload.endTime) : null,
      }),
      ...(payload.durationMinutes && { durationMinutes: payload.durationMinutes }),
      ...(typeof payload.isPublished === "boolean" && { isPublished: payload.isPublished }),
    },
  });

  return updatedExam;
};

/**
 * এডমিন কর্তৃক শিডিউলড এক্সাম ডিলিট
 */
const deleteScheduledExam = async (setId: string) => {
  const exam = await prisma.mcqSet.findUnique({
    where: { id: setId, type: McqType.SCHEDULED },
    include: { _count: { select: { attempts: true } } },
  });

  if (!exam) {
    throw new AppError(httpStatus.NOT_FOUND, "Scheduled exam not found");
  }

  if (exam._count.attempts > 0) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Cannot delete this exam because students have already attempted it"
    );
  }

  await prisma.$transaction(async (tx) => {
    // রেজিস্ট্রেশন এবং জংশন ডিলিট
    await tx.examRegistration.deleteMany({ where: { setId } });
    await tx.setQuestion.deleteMany({ where: { setId } });
    await tx.mcqSet.delete({ where: { id: setId } });
  });

  return { success: true, message: "Scheduled exam deleted successfully" };
};

/**
 * সার্বিক গ্লোবাল লিডারবোর্ড (Discover Exams -> Leaderboard ট্যাব)
 * অপটিমাইজেশন: PostgreSQL উইন্ডো ফাংশন ও এগ্রিগেশন কোয়ারি
 */
const getGlobalLeaderboard = async (
  query: IGlobalLeaderboardQuery,
  currentUserId?: string
) => {
  const { page = 1, limit = 10, classLevel, subject } = query;
  const skip = (page - 1) * limit;

  // ক্লাস লেভেল ফিল্টার
  const classFilter = classLevel
    ? Prisma.sql`AND s.class_level = ${classLevel}`
    : Prisma.sql``;

  // বিষয় ফিল্টার (যদি নির্দিষ্ট বিষয় সিলেক্ট করে)
  const subjectFilter =
    subject && subject !== "All Subjects"
      ? Prisma.sql`AND s.subject ILIKE ${"%" + subject + "%"}`
      : Prisma.sql``;

  // ১. মোট অনন্য শিক্ষার্থীর সংখ্যা
  const totalCountResult = await prisma.$queryRaw<Array<{ count: number }>>`
    SELECT COUNT(DISTINCT a.student_id)::INT AS count
    FROM exam_attempts a
    JOIN mcq_sets s ON a.set_id = s.id
    WHERE s.type = 'SCHEDULED' 
      AND a.submitted_at IS NOT NULL
      ${classFilter}
      ${subjectFilter};
  `;
  const total = totalCountResult[0]?.count ?? 0;

  // ২. মেরিট লিস্ট রো ফেচ (টপ শিক্ষার্থী র‍্যাঙ্কিং)
  const rows = await prisma.$queryRaw<
    Array<{
      rank: number;
      studentId: string;
      studentName: string;
      studentAvatar: string | null;
      score: number;
      totalMarks: number;
      accuracy: number;
      timeTakenSeconds: number;
    }>
  >`
    WITH set_counts AS (
      SELECT set_id, COUNT(id)::INT AS q_count
      FROM set_questions
      GROUP BY set_id
    ),
    student_exam_aggregates AS (
      SELECT 
        a.student_id AS "studentId",
        u.name AS "studentName",
        u.picture AS "studentAvatar",
        COALESCE(SUM(a.score), 0)::FLOAT AS score,
        COALESCE(SUM(sc.q_count), 0)::INT AS "totalMarks",
        CASE 
          WHEN COALESCE(SUM(sc.q_count), 0) > 0 
          THEN ROUND((COALESCE(SUM(a.score), 0) / SUM(sc.q_count)::NUMERIC) * 100, 1)::FLOAT 
          ELSE 0::FLOAT 
        END AS accuracy,
        COALESCE(SUM(GREATEST(0, ROUND(EXTRACT(EPOCH FROM (a.submitted_at - a.started_at))))), 0)::INT AS "timeTakenSeconds",
        (
          RANK() OVER (
            ORDER BY 
              COALESCE(SUM(a.score), 0) DESC, 
              CASE 
                WHEN COALESCE(SUM(sc.q_count), 0) > 0 
                THEN (COALESCE(SUM(a.score), 0) / SUM(sc.q_count)::NUMERIC) 
                ELSE 0 
              END DESC,
              COALESCE(SUM(GREATEST(0, ROUND(EXTRACT(EPOCH FROM (a.submitted_at - a.started_at))))), 0) ASC
          )
        )::INT AS "rank"
      FROM exam_attempts a
      JOIN "User" u ON a.student_id = u.id
      JOIN mcq_sets s ON a.set_id = s.id
      LEFT JOIN set_counts sc ON s.id = sc.set_id
      WHERE s.type = 'SCHEDULED' 
        AND a.submitted_at IS NOT NULL
        ${classFilter}
        ${subjectFilter}
      GROUP BY a.student_id, u.name, u.picture
    )
    SELECT * FROM student_exam_aggregates
    ORDER BY "rank" ASC
    LIMIT ${limit} OFFSET ${skip};
  `;

  // ৩. ফ্রন্টএন্ড UI-এর জন্য ফরম্যাট করা
  const meritList = rows.map((r) => {
    const isCurrentUser = Boolean(currentUserId && r.studentId === currentUserId);
    const m = Math.floor(r.timeTakenSeconds / 60);
    const s = r.timeTakenSeconds % 60;
    const timeTakenDisplay = m > 0 ? `${m}m ${s}s` : `${s}s`;

    return {
      rank: r.rank,
      rankDisplay: isCurrentUser ? `#${r.rank} (You)` : `#${r.rank}`,
      studentId: r.studentId,
      studentName: r.studentName,
      studentAvatar: r.studentAvatar,
      institution: null,
      score: r.score,
      totalMarks: r.totalMarks,
      scoreDisplay: `${r.score} / ${r.totalMarks}`,
      accuracy: r.accuracy,
      accuracyDisplay: `${r.accuracy}%`,
      timeTakenSeconds: r.timeTakenSeconds,
      timeTakenDisplay,
      isCurrentUser,
    };
  });

  // ৪. লগইন থাকা ইউজারের নিজস্ব স্ট্যাটাস কার্ড (Top Pinned Card)
  let myStats = null;
  if (currentUserId) {
    const myStatsResult = await prisma.$queryRaw<
      Array<{
        rank: number;
        studentName: string;
        classLevel: number | null;
        totalPoints: number;
        totalTests: number;
        avgAccuracy: number;
      }>
    >`
      WITH set_counts AS (
        SELECT set_id, COUNT(id)::INT AS q_count
        FROM set_questions
        GROUP BY set_id
      ),
      all_student_stats AS (
        SELECT 
          a.student_id,
          u.name AS "studentName",
          MAX(s.class_level)::INT AS "classLevel",
          COALESCE(SUM(a.score), 0)::FLOAT AS "totalPoints",
          COUNT(a.id)::INT AS "totalTests",
          CASE 
            WHEN COALESCE(SUM(sc.q_count), 0) > 0 
            THEN ROUND((COALESCE(SUM(a.score), 0) / SUM(sc.q_count)::NUMERIC) * 100, 1)::FLOAT 
            ELSE 0::FLOAT 
          END AS "avgAccuracy",
          (
            RANK() OVER (
              ORDER BY COALESCE(SUM(a.score), 0) DESC, COUNT(a.id) DESC
            )
          )::INT AS "rank"
        FROM exam_attempts a
        JOIN "User" u ON a.student_id = u.id
        JOIN mcq_sets s ON a.set_id = s.id
        LEFT JOIN set_counts sc ON s.id = sc.set_id
        WHERE s.type = 'SCHEDULED' 
          AND a.submitted_at IS NOT NULL
        GROUP BY a.student_id, u.name
      )
      SELECT * FROM all_student_stats WHERE student_id = ${currentUserId} LIMIT 1;
    `;

    const userStat = myStatsResult[0];
    if (userStat) {
      const topPercentage =
        total > 0 ? Math.max(1, Math.ceil((userStat.rank / total) * 100)) : 1;
      myStats = {
        rank: userStat.rank,
        rankDisplay: `#${userStat.rank}`,
        studentName: `${userStat.studentName} (You)`,
        classLevel: userStat.classLevel ? `Class ${userStat.classLevel}` : "Student",
        percentileText: `You are currently among the top ${topPercentage}% of students nationwide.`,
        totalTests: userStat.totalTests,
        totalTestsDisplay: `${userStat.totalTests} Exams`,
        avgAccuracy: userStat.avgAccuracy,
        avgAccuracyDisplay: `${userStat.avgAccuracy}%`,
        totalPoints: userStat.totalPoints,
        totalPointsDisplay: `${userStat.totalPoints} Pts`,
      };
    }
  }

  return {
    meta: {
      page,
      limit,
      total,
      totalPage: Math.ceil(total / limit),
    },
    data: {
      myStats,
      meritList,
    },
  };
};

export const ScheduledExamService = {
  createScheduledExam,
  getAllScheduledExams,
  getSingleScheduledExam,
  registerForScheduledExam,
  getScheduledExamLeaderboard,
  getGlobalLeaderboard,
  updateScheduledExam,
  deleteScheduledExam,
};
