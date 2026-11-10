const assert = require("node:assert/strict");
const { after, beforeEach, test } = require("node:test");

require("ts-node/register/transpile-only");

const { AiMcqGenerationStatus } = require("@prisma/client");
const { prisma } = require("../src/app/config/prisma");
const {
  AI_MCQ_FAILURE_CODE,
  AiMcqGenerationService,
} = require("../src/app/modules/aiMcq/aiMcqGeneration.service");

const originalCreate = prisma.aiMcqGenerationRequest.create;
const originalUpdateMany = prisma.aiMcqGenerationRequest.updateMany;

let createdWith;
let updatedWith;
let updateCount;

beforeEach(() => {
  createdWith = undefined;
  updatedWith = undefined;
  updateCount = 1;

  prisma.aiMcqGenerationRequest.create = async (args) => {
    createdWith = args;
    return { id: "generation-id", ...args.data };
  };

  prisma.aiMcqGenerationRequest.updateMany = async (args) => {
    updatedWith = args;
    return { count: updateCount };
  };
});

after(async () => {
  prisma.aiMcqGenerationRequest.create = originalCreate;
  prisma.aiMcqGenerationRequest.updateMany = originalUpdateMany;
  await prisma.$disconnect();
});

test("creates a pending generation request", async () => {
  const result = await AiMcqGenerationService.createGenerationRequest(
    "user-id",
    { classLevel: 10, subject: "Physics", topic: "Motion", count: 20 },
    20
  );

  assert.equal(result.id, "generation-id");
  assert.deepEqual(createdWith.data, {
    userId: "user-id",
    title: null,
    classLevel: 10,
    subject: "Physics",
    topic: "Motion",
    requestedCount: 20,
    status: AiMcqGenerationStatus.PENDING,
  });
});

test("starts only a pending generation request", async () => {
  await AiMcqGenerationService.markGenerationStarted("generation-id");

  assert.deepEqual(updatedWith.where, {
    id: "generation-id",
    status: AiMcqGenerationStatus.PENDING,
  });
  assert.equal(updatedWith.data.status, AiMcqGenerationStatus.GENERATING);
  assert.ok(updatedWith.data.startedAt instanceof Date);
});

test("completes generation in the supplied transaction", async () => {
  let transactionUpdate;
  const tx = {
    aiMcqGenerationRequest: {
      updateMany: async (args) => {
        transactionUpdate = args;
        return { count: 1 };
      },
    },
  };

  await AiMcqGenerationService.markGenerationCompleted(
    tx,
    "generation-id",
    "set-id"
  );

  assert.deepEqual(transactionUpdate.where, {
    id: "generation-id",
    status: AiMcqGenerationStatus.GENERATING,
    mcqSetId: null,
  });
  assert.equal(transactionUpdate.data.status, AiMcqGenerationStatus.COMPLETED);
  assert.equal(transactionUpdate.data.mcqSetId, "set-id");
  assert.ok(transactionUpdate.data.completedAt instanceof Date);
});

test("fails only pending or generating requests", async () => {
  await AiMcqGenerationService.markGenerationFailed(
    "generation-id",
    AI_MCQ_FAILURE_CODE.AI_PROVIDER_ERROR
  );

  assert.deepEqual(updatedWith.where, {
    id: "generation-id",
    status: {
      in: [
        AiMcqGenerationStatus.PENDING,
        AiMcqGenerationStatus.GENERATING,
      ],
    },
  });
  assert.equal(updatedWith.data.status, AiMcqGenerationStatus.FAILED);
  assert.equal(
    updatedWith.data.failureCode,
    AI_MCQ_FAILURE_CODE.AI_PROVIDER_ERROR
  );
  assert.ok(updatedWith.data.failedAt instanceof Date);
});

test("rejects a transition when the current state does not match", async () => {
  updateCount = 0;

  await assert.rejects(
    AiMcqGenerationService.markGenerationStarted("generation-id"),
    { statusCode: 409 }
  );
});
