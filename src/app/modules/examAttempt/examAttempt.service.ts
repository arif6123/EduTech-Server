import { McqOption, McqType, Prisma } from "@prisma/client";
import httpStatus from "http-status-codes";
import { prisma } from "../../config/prisma";
import AppError from "../../errorHelpers/AppError";
import type {
  IExamResult,
  IExamResultQuestion,
  ISubmitExamPayload,
  THistoryType,
} from "./examAttempt.interface";

const optionsFromQuestion = (question: {
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
}): Record<McqOption, string> => ({
  A: question.optionA,
  B: question.optionB,
  C: question.optionC,
  D: question.optionD,
});

const calculateSummary = (questions: IExamResultQuestion[]) => {
  const correctAnswers = questions.filter(({ isCorrect }) => isCorrect).length;
  const totalScore = questions.length;

  return {
    score: correctAnswers,
    totalScore,
    correctAnswers,
    wrongAnswers: totalScore - correctAnswers,
    accuracy: totalScore === 0
      ? 0
      : Number(((correctAnswers / totalScore) * 100).toFixed(1)),
  };
};

const submitExam = async (
  studentId: string,
  setId: string,
  payload: ISubmitExamPayload
): Promise<IExamResult> => {
  const set = await prisma.mcqSet.findUnique({
    where: { id: setId },
    include: {
      questions: {
        orderBy: { questionOrder: "asc" },
        include: { question: true },
      },
    },
  });

  if (!set) {
    throw new AppError(httpStatus.NOT_FOUND, "MCQ set not found");
  }

  const now = new Date();

  // এক্সাম টাইপ ও সময়সীমা যাচাই
  if (set.type === McqType.AI_GENERATED) {
    if (set.createdBy !== studentId) {
      throw new AppError(httpStatus.FORBIDDEN, "You cannot submit another student's practice set");
    }
  } else if (set.type === McqType.SCHEDULED) {
    if (!set.isPublished) {
      throw new AppError(httpStatus.BAD_REQUEST, "This scheduled exam is not published yet");
    }
    if (set.startTime && now < set.startTime) {
      throw new AppError(httpStatus.BAD_REQUEST, "Exam has not started yet");
    }
    if (set.endTime && now > set.endTime) {
      throw new AppError(httpStatus.BAD_REQUEST, "Exam submission time window has expired");
    }
  }

  const existingAttempt = await prisma.examAttempt.findUnique({
    where: { setId_studentId: { setId, studentId } },
    select: { id: true },
  });
  if (existingAttempt) {
    throw new AppError(
      httpStatus.CONFLICT,
      "This MCQ set has already been submitted and cannot be attempted again"
    );
  }

  if (payload.answers.length !== set.questions.length) {
    throw new AppError(httpStatus.BAD_REQUEST, "Answer every question before submitting");
  }

  const submittedAnswers = new Map(
    payload.answers.map((answer) => [answer.questionId, answer.selectedOption])
  );
  const hasUnknownQuestion = payload.answers.some(
    ({ questionId }) => !set.questions.some((item) => item.questionId === questionId)
  );
  if (hasUnknownQuestion || submittedAnswers.size !== set.questions.length) {
    throw new AppError(httpStatus.BAD_REQUEST, "Submitted answers do not match this MCQ set");
  }

  const submittedAt = new Date();
  const resultQuestions: IExamResultQuestion[] = set.questions.map(
    ({ question, questionOrder }) => {
      const selectedOption = submittedAnswers.get(question.id);
      if (!selectedOption) {
        throw new AppError(httpStatus.BAD_REQUEST, "Answer every question before submitting");
      }
      return {
        questionId: question.id,
        questionOrder,
        question: question.question,
        options: optionsFromQuestion(question),
        selectedOption,
        correctOption: question.correctOption,
        isCorrect: selectedOption === question.correctOption,
        explanation: question.explanation,
      };
    }
  );
  const summary = calculateSummary(resultQuestions);

  let attempt: { id: string };
  try {
    attempt = await prisma.examAttempt.create({
      data: {
        setId,
        studentId,
        score: summary.score,
        submittedAt,
        answers: {
          create: resultQuestions.map(({ questionId, selectedOption, isCorrect }) => ({
            questionId,
            selectedOption,
            isCorrect,
          })),
        },
      },
      select: { id: true },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new AppError(
        httpStatus.CONFLICT,
        "This MCQ set has already been submitted and cannot be attempted again"
      );
    }
    throw error;
  }

  return {
    attemptId: attempt.id,
    setId: set.id,
    title: set.title,
    subject: set.subject,
    classLevel: set.classLevel,
    submittedAt,
    summary,
    questions: resultQuestions,
  };
};

const getSavedResult = async (studentId: string, setId: string): Promise<IExamResult> => {
  const attempt = await prisma.examAttempt.findUnique({
    where: { setId_studentId: { setId, studentId } },
    include: {
      set: true,
      answers: {
        include: {
          question: {
            include: {
              sets: {
                where: { setId },
                select: { questionOrder: true },
                take: 1,
              },
            },
          },
        },
      },
    },
  });

  if (!attempt || !attempt.submittedAt) {
    throw new AppError(httpStatus.NOT_FOUND, "Submitted MCQ result not found");
  }

  if (attempt.studentId !== studentId) {
    throw new AppError(httpStatus.FORBIDDEN, "You are not authorized to view this result");
  }

  if (attempt.set.type === McqType.AI_GENERATED && attempt.set.createdBy !== studentId) {
    throw new AppError(httpStatus.FORBIDDEN, "You cannot view another student's practice set");
  }

  const questions: IExamResultQuestion[] = attempt.answers
    .map(({ question, selectedOption, isCorrect }) => {
      if (!selectedOption || isCorrect === null || !question.sets[0]) {
        throw new AppError(httpStatus.INTERNAL_SERVER_ERROR, "Saved result is incomplete");
      }
      return {
        questionId: question.id,
        questionOrder: question.sets[0].questionOrder,
        question: question.question,
        options: optionsFromQuestion(question),
        selectedOption,
        correctOption: question.correctOption,
        isCorrect,
        explanation: question.explanation,
      };
    })
    .sort((a, b) => a.questionOrder - b.questionOrder);

  return {
    attemptId: attempt.id,
    setId: attempt.setId,
    title: attempt.set.title,
    subject: attempt.set.subject,
    classLevel: attempt.set.classLevel,
    submittedAt: attempt.submittedAt,
    summary: calculateSummary(questions),
    questions,
  };
};

const getCompletedSets = async (studentId: string, type: THistoryType) => {
  const completedWhere: Prisma.ExamAttemptWhereInput = {
    studentId,
    submittedAt: { not: null },
  };
  const filteredWhere: Prisma.ExamAttemptWhereInput = {
    ...completedWhere,
    ...(type === "ALL" ? {} : { set: { type } }),
  };

  const [attempts, allCount, scheduledCount, aiGeneratedCount] = await Promise.all([
    prisma.examAttempt.findMany({
      where: filteredWhere,
      include: {
        set: { include: { _count: { select: { questions: true } } } },
      },
      orderBy: { submittedAt: "desc" },
    }),
    prisma.examAttempt.count({ where: completedWhere }),
    prisma.examAttempt.count({
      where: { ...completedWhere, set: { type: McqType.SCHEDULED } },
    }),
    prisma.examAttempt.count({
      where: { ...completedWhere, set: { type: McqType.AI_GENERATED } },
    }),
  ]);

  const data = attempts.map((attempt) => {
    const totalScore = attempt.set._count.questions;
    const score = Number(attempt.score ?? 0);
    return {
      attemptId: attempt.id,
      setId: attempt.setId,
      type: attempt.set.type,
      title: attempt.set.title,
      subject: attempt.set.subject,
      classLevel: attempt.set.classLevel,
      score,
      totalScore,
      accuracy: totalScore === 0 ? 0 : Number(((score / totalScore) * 100).toFixed(1)),
      submittedAt: attempt.submittedAt,
    };
  });

  return {
    meta: {
      total: data.length,
      counts: {
        all: allCount,
        scheduled: scheduledCount,
        aiGenerated: aiGeneratedCount,
      },
    },
    data,
  };
};

export const ExamAttemptService = {
  submitExam,
  getSavedResult,
  getCompletedSets,
};
