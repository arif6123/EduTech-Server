/* eslint-disable @typescript-eslint/no-require-imports, no-undef */
const { execFileSync } = require("node:child_process");
const { mkdirSync, readFileSync, writeFileSync } = require("node:fs");
const { basename, join, resolve } = require("node:path");

const projectRoot = resolve(__dirname, "..");
const sourceDirectory = join(projectRoot, "data", "nctb", "class-9", "physics");
const outputDirectory = join(projectRoot, "data", "nctb", "processed");
const metadataPath = join(sourceDirectory, "curriculum-metadata.json");

const TARGET_CHUNK_CHARACTERS = 1_600;
const MAX_CHUNK_CHARACTERS = 2_200;
const OVERLAP_CHARACTERS = 350;

// These corrections repair known PDF glyph-spacing artifacts without joining valid Bangla words.
const knownBanglaCorrections = new Map([
  ["নির্দি ষ্ট", "নির্দিষ্ট"],
  ["নির্দে শ", "নির্দেশ"],
  ["তু লনায়", "তুলনায়"],
  ["তু লনা", "তুলনা"],
  ["পরিবর্ত ন", "পরিবর্তন"],
  ["পরিবর্তি ত", "পরিবর্তিত"],
  ["প্রকৃ ত", "প্রকৃত"],
  ["নির্ভ র", "নির্ভর"],
  ["সমাধানকৃ ত", "সমাধানকৃত"],
  ["তৃ তীয়", "তৃতীয়"],
  ["কার্তে সীয়", "কার্তেসীয়"],
  ["অনুভূ মিক", "অনুভূমিক"],
  ["ত্রিভু জ", "ত্রিভুজ"],
  ["ভু ল", "ভুল"],
  ["নির্ধারি ত", "নির্ধারিত"],
  ["মুহূর্তে র", "মুহূর্তের"],
  ["অন্তর্ভু ক্ত", "অন্তর্ভুক্ত"],
  ["একদুই", "এক-দুই"],
]);

const headerPattern = /^নবম শ্রেণি\s*\|\s*পদার্থবিজ্ঞাননবম শ্রেণির পদার্থবিজ্ঞান:.*$/u;
const footerPattern = /^উৎস শিরোনাম:.*পৃষ্ঠা\s*[০-৯0-9]+\s*\/\s*[০-৯0-9]+$/u;
const lessonCounterPattern = /\s*পাঠ\s+[০-৯0-9]+\s*\/\s*[০-৯0-9]+\s*·\s*ব্যাখ্যা,\s*সূত্র,\s*উদাহরণ\s*ও\s*অনুশীলন\s*/gu;

// Poppler preserves page boundaries as form-feed characters and keeps formulas more accurately than raw mode.
const extractPdfPages = (pdfPath) => {
  let extractedText;

  try {
    extractedText = execFileSync(
      "pdftotext",
      ["-enc", "UTF-8", pdfPath, "-"],
      { encoding: "utf8", maxBuffer: 20 * 1024 * 1024 }
    );
  } catch (error) {
    throw new Error(`Could not extract ${basename(pdfPath)}. Ensure pdftotext is installed.`, {
      cause: error,
    });
  }

  return extractedText
    .split("\f")
    .map((page) => page.trim())
    .filter(Boolean);
};

// Known corrections are deliberately explicit so cleaning never merges legitimate word boundaries.
const applyKnownCorrections = (text) => {
  let corrected = text;

  for (const [incorrect, replacement] of knownBanglaCorrections) {
    corrected = corrected.replaceAll(incorrect, replacement);
  }

  return corrected;
};

// Lines inside the same PDF paragraph are joined while blank lines remain paragraph boundaries.
const joinWrappedLines = (lines) => {
  const paragraphs = [];
  let paragraph = "";

  const flushParagraph = () => {
    if (paragraph.trim()) paragraphs.push(paragraph.trim());
    paragraph = "";
  };

  for (const line of lines) {
    if (!line) {
      flushParagraph();
      continue;
    }

    if (!paragraph) {
      paragraph = line;
    } else if (/[-‐‑]$/u.test(paragraph)) {
      paragraph += line;
    } else {
      paragraph += ` ${line}`;
    }
  }

  flushParagraph();
  return paragraphs;
};

// Cleaning removes document furniture but preserves headings, formulas, examples, and exercises.
const cleanPageText = (rawPage, pageNumber) => {
  const normalizedLines = rawPage
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.trim().replace(/[ \t]+/g, " "))
    .filter((line) => !headerPattern.test(line) && !footerPattern.test(line));

  const paragraphs = joinWrappedLines(normalizedLines)
    .map((paragraph) => paragraph.replace(lessonCounterPattern, " ").trim())
    .map(applyKnownCorrections)
    .filter(Boolean);
  const content = paragraphs.join("\n\n").trim();

  if (content.length < 100) {
    throw new Error(`Page ${pageNumber} produced too little clean text.`);
  }

  if (content.includes("�")) {
    throw new Error(`Page ${pageNumber} contains corrupted replacement characters.`);
  }

  return {
    pageNumber,
    heading: paragraphs[0] || `Page ${pageNumber}`,
    content,
    characterCount: content.length,
  };
};

// Short standalone paragraphs are treated as headings for chunk labels and retrieval inspection.
const isLikelyHeading = (paragraph) => {
  const wordCount = paragraph.split(/\s+/u).length;

  return (
    paragraph.length <= 100 &&
    wordCount <= 12 &&
    !/[।.!?]$/u.test(paragraph) &&
    !paragraph.includes("=")
  );
};

// The overlap uses the last complete paragraph so formulas and their explanations are never cut mid-line.
const getOverlapParagraphs = (paragraphs) => {
  const overlap = [];
  let characterCount = 0;

  for (let index = paragraphs.length - 1; index >= 0; index -= 1) {
    const paragraph = paragraphs[index];
    if (!paragraph || characterCount + paragraph.length > OVERLAP_CHARACTERS) break;

    overlap.unshift(paragraph);
    characterCount += paragraph.length;
  }

  return overlap;
};

// Chunking stays within one PDF page so every retrieved passage has an exact source page.
const chunkPage = (page, chapterCode) => {
  const paragraphs = page.content.split(/\n{2,}/u).filter(Boolean);
  const chunks = [];
  let currentParagraphs = [];
  let currentHeading = page.heading;
  let latestHeading = page.heading;

  const saveChunk = () => {
    if (currentParagraphs.length === 0) return;

    const content = currentParagraphs.join("\n\n").trim();
    chunks.push({
      chapterCode,
      pageNumber: page.pageNumber,
      chunkIndex: chunks.length,
      heading: currentHeading,
      content,
      characterCount: content.length,
      estimatedWordCount: content.split(/\s+/u).filter(Boolean).length,
    });
  };

  for (const paragraph of paragraphs) {
    if (isLikelyHeading(paragraph)) latestHeading = paragraph;

    const proposedContent = [...currentParagraphs, paragraph].join("\n\n");
    const shouldSplit =
      currentParagraphs.length > 0 &&
      proposedContent.length > MAX_CHUNK_CHARACTERS &&
      currentParagraphs.join("\n\n").length >= TARGET_CHUNK_CHARACTERS;

    if (shouldSplit) {
      const overlap = getOverlapParagraphs(currentParagraphs);
      saveChunk();
      currentParagraphs = overlap;
      currentHeading = latestHeading;
    }

    currentParagraphs.push(paragraph);
  }

  saveChunk();
  return chunks;
};

// Preview files make extraction and chunk boundaries reviewable before embeddings or database writes.
const processChapter = (chapter, expectedPageCount) => {
  const pdfPath = join(sourceDirectory, chapter.fileName);
  const rawPages = extractPdfPages(pdfPath);

  if (rawPages.length !== expectedPageCount) {
    throw new Error(
      `${chapter.fileName} expected ${expectedPageCount} pages but extracted ${rawPages.length}.`
    );
  }

  const pages = rawPages.map((page, index) => cleanPageText(page, index + 1));
  const chunks = pages.flatMap((page) => chunkPage(page, chapter.chapterCode));
  const fileStem = chapter.fileName.replace(/\.pdf$/iu, "");

  writeFileSync(
    join(outputDirectory, `${fileStem}.pages.json`),
    `${JSON.stringify({ chapter, pages }, null, 2)}\n`,
    "utf8"
  );
  writeFileSync(
    join(outputDirectory, `${fileStem}.chunks.json`),
    `${JSON.stringify({ chapter, chunks }, null, 2)}\n`,
    "utf8"
  );

  return {
    chapterCode: chapter.chapterCode,
    pages: pages.length,
    chunks: chunks.length,
    characters: pages.reduce((total, page) => total + page.characterCount, 0),
  };
};

// The manifest is the source of truth for PDF names and stable chapter identifiers.
const main = () => {
  const metadata = JSON.parse(readFileSync(metadataPath, "utf8"));
  mkdirSync(outputDirectory, { recursive: true });

  const summaries = metadata.chapters.map((chapter) =>
    processChapter(chapter, chapter.pageCount)
  );

  console.table(summaries);
  console.log(`Preview files written to ${outputDirectory}`);
};

main();
