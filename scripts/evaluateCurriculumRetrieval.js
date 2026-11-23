/* eslint-disable @typescript-eslint/no-require-imports, no-undef */

require("dotenv/config");

const {
  CurriculumService,
} = require("../dist/app/modules/curriculum/curriculum.service");
const { prisma } = require("../dist/app/config/prisma");

const evaluationCases = [
  {
    name: "Exact Bangla Motion topic",
    classLevel: 9,
    subject: "Physics",
    chapterCode: "PHY09_MOTION",
    topic: "গতি, বেগ ও ত্বরণ",
    expected: "ACCEPT",
  },
  {
    name: "Exact English Motion alias",
    classLevel: 9,
    subject: "Physics",
    chapterCode: "PHY09_MOTION",
    topic: "velocity and acceleration",
    expected: "ACCEPT",
  },
  {
    name: "Exact Bangla Reflection topic",
    classLevel: 9,
    subject: "Physics",
    chapterCode: "PHY09_REFLECTION_OF_LIGHT",
    topic: "আলোর প্রতিফলন",
    expected: "ACCEPT",
  },
  {
    name: "Exact English Reflection alias",
    classLevel: 9,
    subject: "Physics",
    chapterCode: "PHY09_REFLECTION_OF_LIGHT",
    topic: "reflection of light in mirrors",
    expected: "ACCEPT",
  },
  {
    name: "Reflection topic forced into Motion",
    classLevel: 9,
    subject: "Physics",
    chapterCode: "PHY09_MOTION",
    topic: "আলোর প্রতিফলন",
    expected: "REJECT",
  },
  {
    name: "Motion topic forced into Reflection",
    classLevel: 9,
    subject: "Physics",
    chapterCode: "PHY09_REFLECTION_OF_LIGHT",
    topic: "বেগ ও ত্বরণ",
    expected: "REJECT",
  },
  {
    name: "Topic from another subject",
    classLevel: 9,
    subject: "Physics",
    chapterCode: "PHY09_MOTION",
    topic: "chemical reactions and periodic table",
    expected: "REJECT",
  },
  {
    name: "Completely unrelated topic",
    classLevel: 9,
    subject: "Physics",
    chapterCode: "PHY09_MOTION",
    topic: "Shakespeare English grammar",
    expected: "REJECT",
  },
  {
    name: "Invalid chapter code",
    classLevel: 9,
    subject: "Physics",
    chapterCode: "PHY09_UNKNOWN",
    topic: "গতি",
    expected: "REJECT",
  },
  {
    name: "Incorrect subject relationship",
    classLevel: 9,
    subject: "Chemistry",
    chapterCode: "PHY09_MOTION",
    topic: "গতি",
    expected: "REJECT",
  },
  {
    name: "Minor Bangla spelling variation",
    classLevel: 9,
    subject: "Physics",
    chapterCode: "PHY09_REFLECTION_OF_LIGHT",
    topic: "আলোর প্রতিফলোন",
    expected: "ACCEPT",
  },
  {
    name: "Chapter-title fallback for empty frontend topic",
    classLevel: 9,
    subject: "Physics",
    chapterCode: "PHY09_MOTION",
    topic: "Motion",
    expected: "ACCEPT",
  },
];

/** Execute one curriculum validation case without generating or saving an exam. */
const evaluateCase = async (testCase) => {
  try {
    const result = await CurriculumService.validateTopic({
      classLevel: testCase.classLevel,
      subject: testCase.subject,
      chapterCode: testCase.chapterCode,
      topic: testCase.topic,
    });

    return {
      name: testCase.name,
      expected: testCase.expected,
      actual: result.isValid ? "ACCEPT" : "REJECT",
      similarity: Number(result.topSimilarity.toFixed(4)),
      matchedHeadings: result.matchedHeadings,
    };
  } catch (error) {
    return {
      name: testCase.name,
      expected: testCase.expected,
      actual: "REJECT",
      similarity: null,
      matchedHeadings: [],
      error: error instanceof Error ? error.message : String(error),
    };
  }
};

/** Confirm that every persisted RAG source set remains inside one chapter. */
const evaluateStoredSourceTraceability = async () => {
  const mixedChapterSets = await prisma.$queryRaw`
    SELECT
      source.set_id AS "setId",
      COUNT(DISTINCT chapter.chapter_code)::int AS "chapterCount"
    FROM mcq_set_knowledge_chunks source
    INNER JOIN knowledge_chunks chunk
      ON chunk.id = source.chunk_id
    INNER JOIN curriculum_chapters chapter
      ON chapter.id = chunk.chapter_id
    GROUP BY source.set_id
    HAVING COUNT(DISTINCT chapter.chapter_code) > 1;
  `;

  return {
    passed: mixedChapterSets.length === 0,
    mixedChapterSets,
  };
};

/** Run the evaluation matrix and fail when an expectation or source boundary fails. */
const main = async () => {
  const results = [];

  for (const testCase of evaluationCases) {
    results.push(await evaluateCase(testCase));
  }

  const traceability = await evaluateStoredSourceTraceability();
  const passedCases = results.filter(
    (result) => result.actual === result.expected
  ).length;

  console.table(
    results.map(({ name, expected, actual, similarity }) => ({
      name,
      expected,
      actual,
      similarity,
      passed: expected === actual,
    }))
  );

  console.log(
    JSON.stringify(
      {
        summary: {
          total: results.length,
          passed: passedCases,
          failed: results.length - passedCases,
          traceabilityPassed: traceability.passed,
        },
        results,
        traceability,
      },
      null,
      2
    )
  );

  if (passedCases !== results.length || !traceability.passed) {
    process.exitCode = 1;
  }
};

main()
  .catch((error) => {
    console.error("Curriculum evaluation failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
