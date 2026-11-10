const assert = require("node:assert/strict");
const { after, beforeEach, test } = require("node:test");

require("ts-node/register/transpile-only");

let providerError;
let providerRequest;

const genaiPath = require.resolve("@google/genai");
const originalGenaiModule = require.cache[genaiPath];
require.cache[genaiPath] = {
  id: genaiPath,
  filename: genaiPath,
  loaded: true,
  exports: {
    GoogleGenAI: class {
      models = {
        generateContent: async (request) => {
          providerRequest = request;
          if (providerError) throw providerError;
          return { text: JSON.stringify({ questions: generatedQuestions }) };
        },
      };
    },
  },
};

const generatedQuestions = Array.from({ length: 22 }, (_, index) => ({
  question: `Question ${index + 1}?`,
  options: {
    A: `Option A ${index + 1}`,
    B: `Option B ${index + 1}`,
    C: `Option C ${index + 1}`,
    D: `Option D ${index + 1}`,
  },
  correctAnswer: "A",
  explanation: `Explanation ${index + 1}`,
}));

const { prisma } = require("../src/app/config/prisma");
const embeddingModule = require("../src/app/utils/embedding");
const { CreditService } = require("../src/app/modules/credit/credit.service");

const originals = {
  userFindUnique: prisma.user.findUnique,
  generationCreate: prisma.aiMcqGenerationRequest.create,
  generationUpdateMany: prisma.aiMcqGenerationRequest.updateMany,
  answerFindMany: prisma.examAnswer.findMany,
  questionFindMany: prisma.questionBank.findMany,
  queryRaw: prisma.$queryRaw,
  transaction: prisma.$transaction,
  embeddings: embeddingModule.generateBatchEmbeddings,
  spendCredits: CreditService.spendCredits,
  refundCredits: CreditService.refundCredits,
};

const { AiMcqService } = require("../src/app/modules/aiMcq/aiMcq.service");

const payload = {
  title: "Physics Practice",
  classLevel: 10,
  subject: "Physics",
  topic: "Motion",
  count: 20,
};

let lifecycleUpdates;
let transactionLifecycleUpdates;
let createdSet;
let createdSetQuestions;
let databaseError;
let creditsSpent;
let creditsRefunded;
let insertedQuestionCount;

beforeEach(() => {
  providerError = undefined;
  providerRequest = undefined;
  databaseError = undefined;
  lifecycleUpdates = [];
  transactionLifecycleUpdates = [];
  createdSet = undefined;
  createdSetQuestions = undefined;
  creditsSpent = 0;
  creditsRefunded = 0;
  insertedQuestionCount = 0;

  prisma.user.findUnique = async () => ({
    isDeleted: false,
    isActive: "ACTIVE",
  });

  prisma.aiMcqGenerationRequest.create = async (args) => ({
    id: "generation-id",
    ...args.data,
  });

  prisma.aiMcqGenerationRequest.updateMany = async (args) => {
    lifecycleUpdates.push(args);
    return { count: 1 };
  };

  prisma.examAnswer.findMany = async () => [];
  prisma.questionBank.findMany = async () => [];
  prisma.$queryRaw = async () => [];

  embeddingModule.generateBatchEmbeddings = async (texts) =>
    texts.map(() => Array(768).fill(0.01));

  CreditService.spendCredits = async () => {
    creditsSpent += 10;
  };

  CreditService.refundCredits = async () => {
    creditsRefunded += 10;
  };

  prisma.$transaction = async (callback) => {
    const tx = {
      mcqSet: {
        create: async (args) => {
          if (databaseError) throw databaseError;
          createdSet = { id: "set-id", ...args.data };
          return createdSet;
        },
      },
      $queryRaw: async () => {
        insertedQuestionCount += 1;
        return [{ id: `question-${insertedQuestionCount}` }];
      },
      setQuestion: {
        createMany: async (args) => {
          createdSetQuestions = args.data;
          return { count: args.data.length };
        },
      },
      aiMcqGenerationRequest: {
        updateMany: async (args) => {
          transactionLifecycleUpdates.push(args);
          return { count: 1 };
        },
      },
    };

    return callback(tx);
  };
});

after(async () => {
  prisma.user.findUnique = originals.userFindUnique;
  prisma.aiMcqGenerationRequest.create = originals.generationCreate;
  prisma.aiMcqGenerationRequest.updateMany = originals.generationUpdateMany;
  prisma.examAnswer.findMany = originals.answerFindMany;
  prisma.questionBank.findMany = originals.questionFindMany;
  prisma.$queryRaw = originals.queryRaw;
  prisma.$transaction = originals.transaction;
  embeddingModule.generateBatchEmbeddings = originals.embeddings;
  CreditService.spendCredits = originals.spendCredits;
  CreditService.refundCredits = originals.refundCredits;

  if (originalGenaiModule) require.cache[genaiPath] = originalGenaiModule;
  else delete require.cache[genaiPath];

  await prisma.$disconnect();
});

test("complete generation moves PENDING to GENERATING to COMPLETED", async () => {
  const result = await AiMcqService.generateMCQ("user-id", payload);

  assert.equal(result.id, "set-id");
  assert.equal(result.questions.length, 20);
  assert.equal(createdSet.createdBy, "user-id");
  assert.equal(createdSetQuestions.length, 20);
  assert.equal(creditsSpent, 10);
  assert.equal(creditsRefunded, 0);
  assert.equal(lifecycleUpdates[0].data.status, "GENERATING");
  assert.equal(transactionLifecycleUpdates[0].data.status, "COMPLETED");
  assert.equal(transactionLifecycleUpdates[0].data.mcqSetId, "set-id");
  assert.equal(providerRequest.config.responseJsonSchema.properties.questions.minItems, 22);
});

test("provider failure records FAILED and refunds spent credits", async () => {
  providerError = new Error("provider unavailable");

  await assert.rejects(
    AiMcqService.generateMCQ("user-id", payload),
    { statusCode: 502 }
  );

  assert.equal(creditsSpent, 10);
  assert.equal(creditsRefunded, 10);
  assert.equal(lifecycleUpdates[0].data.status, "GENERATING");
  assert.equal(lifecycleUpdates[1].data.status, "FAILED");
  assert.equal(lifecycleUpdates[1].data.failureCode, "AI_PROVIDER_ERROR");
  assert.equal(transactionLifecycleUpdates.length, 0);
});

test("persistence failure rolls back completion and records FAILED", async () => {
  databaseError = new Error("database unavailable");

  await assert.rejects(
    AiMcqService.generateMCQ("user-id", payload),
    (error) => error === databaseError
  );

  assert.equal(creditsSpent, 10);
  assert.equal(creditsRefunded, 10);
  assert.equal(lifecycleUpdates[0].data.status, "GENERATING");
  assert.equal(lifecycleUpdates[1].data.status, "FAILED");
  assert.equal(lifecycleUpdates[1].data.failureCode, "PERSISTENCE_ERROR");
  assert.equal(transactionLifecycleUpdates.length, 0);
});
