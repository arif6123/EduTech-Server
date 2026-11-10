const assert = require("node:assert/strict");
const { after, beforeEach, test } = require("node:test");
require("ts-node/register/transpile-only");

const { prisma } = require("../src/app/config/prisma");
const { ExamAttemptService } = require("../src/app/modules/examAttempt/examAttempt.service");
const { ExamAttemptValidation } = require("../src/app/modules/examAttempt/examAttempt.validation");

const setId = "11111111-1111-4111-8111-111111111111";
const studentId = "student-id";
const firstQuestionId = "22222222-2222-4222-8222-222222222222";
const secondQuestionId = "33333333-3333-4333-8333-333333333333";

const makeQuestion = (id, correctOption, questionOrder) => ({
  id: `link-${questionOrder}`,
  setId,
  questionId: id,
  questionOrder,
  question: {
    id,
    question: `Question ${questionOrder}`,
    optionA: "Option A",
    optionB: "Option B",
    optionC: "Option C",
    optionD: "Option D",
    correctOption,
    explanation: `Explanation ${questionOrder}`,
  },
});

const mcqSet = {
  id: setId,
  title: "Physics Practice",
  subject: "Physics",
  classLevel: 11,
  type: "AI_GENERATED",
  createdBy: studentId,
  questions: [
    makeQuestion(firstQuestionId, "A", 1),
    makeQuestion(secondQuestionId, "C", 2),
  ],
};

const payload = {
  answers: [
    { questionId: firstQuestionId, selectedOption: "A" },
    { questionId: secondQuestionId, selectedOption: "B" },
  ],
};

let existingAttempt;
let createdAttempt;

beforeEach(() => {
  existingAttempt = null;
  createdAttempt = undefined;
  prisma.mcqSet.findFirst = async () => mcqSet;
  prisma.examAttempt.findUnique = async () => existingAttempt;
  prisma.examAttempt.create = async (args) => {
    createdAttempt = args;
    return { id: "attempt-id" };
  };
  prisma.examAttempt.findMany = async () => [];
  prisma.examAttempt.count = async () => 0;
});

after(async () => {
  await prisma.$disconnect();
});

test("submit saves graded answers and returns the result needed by the result modal", async () => {
  const result = await ExamAttemptService.submitExam(studentId, setId, payload);

  assert.deepEqual(result.summary, {
    score: 1,
    totalScore: 2,
    correctAnswers: 1,
    wrongAnswers: 1,
    accuracy: 50,
  });
  assert.equal(result.questions[0].isCorrect, true);
  assert.equal(result.questions[1].isCorrect, false);
  assert.equal(result.questions[1].correctOption, "C");
  assert.equal(result.questions[1].selectedOption, "B");
  assert.equal(createdAttempt.data.studentId, studentId);
  assert.equal(createdAttempt.data.score, 1);
  assert.equal(createdAttempt.data.answers.create.length, 2);
});

test("an already submitted set cannot be attempted again", async () => {
  existingAttempt = { id: "existing-attempt" };
  await assert.rejects(
    ExamAttemptService.submitExam(studentId, setId, payload),
    { statusCode: 409 }
  );
  assert.equal(createdAttempt, undefined);
});

test("submit requires one answer for every question in the set", async () => {
  await assert.rejects(
    ExamAttemptService.submitExam(studentId, setId, { answers: [payload.answers[0]] }),
    { statusCode: 400 }
  );
  await assert.rejects(
    ExamAttemptService.submitExam(studentId, setId, {
      answers: [
        payload.answers[0],
        { questionId: "44444444-4444-4444-8444-444444444444", selectedOption: "B" },
      ],
    }),
    { statusCode: 400 }
  );
  assert.equal(createdAttempt, undefined);
});

test("saved result can be retrieved for revision", async () => {
  existingAttempt = {
    id: "attempt-id",
    setId,
    studentId,
    submittedAt: new Date("2026-11-02T12:00:00.000Z"),
    set: mcqSet,
    answers: mcqSet.questions.map(({ question, questionOrder }, index) => ({
      selectedOption: index === 0 ? "A" : "B",
      isCorrect: index === 0,
      question: {
        ...question,
        sets: [{ questionOrder }],
      },
    })),
  };

  const result = await ExamAttemptService.getSavedResult(studentId, setId);
  assert.equal(result.attemptId, "attempt-id");
  assert.equal(result.summary.correctAnswers, 1);
  assert.equal(result.questions[1].explanation, "Explanation 2");
});

test("request validation rejects duplicate question answers", () => {
  const result = ExamAttemptValidation.submitExamSchema.safeParse({
    answers: [payload.answers[0], payload.answers[0]],
  });
  assert.equal(result.success, false);
});

test("history uses one endpoint for all, scheduled and AI filters with tab counts", async () => {
  let historyWhere;
  prisma.examAttempt.findMany = async ({ where }) => {
    historyWhere = where;
    return [{
      id: "attempt-id",
      setId,
      score: 1,
      submittedAt: new Date("2026-11-02T12:00:00.000Z"),
      set: {
        ...mcqSet,
        _count: { questions: 2 },
      },
    }];
  };
  prisma.examAttempt.count = async ({ where }) => {
    if (!where.set) return 6;
    return where.set.type === "SCHEDULED" ? 3 : 3;
  };

  const result = await ExamAttemptService.getCompletedSets(studentId, "AI_GENERATED");

  assert.equal(historyWhere.set.type, "AI_GENERATED");
  assert.deepEqual(result.meta, {
    total: 1,
    counts: { all: 6, scheduled: 3, aiGenerated: 3 },
  });
  assert.equal(result.data[0].type, "AI_GENERATED");
  assert.equal(result.data[0].accuracy, 50);
});

test("history query defaults to ALL and rejects unknown types", () => {
  assert.equal(ExamAttemptValidation.historyQuerySchema.parse({}).type, "ALL");
  assert.equal(
    ExamAttemptValidation.historyQuerySchema.safeParse({ type: "OTHER" }).success,
    false
  );
});
