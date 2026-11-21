-- CreateEnum
CREATE TYPE "CurriculumSourceType" AS ENUM ('OFFICIAL_NCTB', 'SYNTHETIC_PROTOTYPE');

-- CreateTable
CREATE TABLE "curriculum_chapters" (
    "id" TEXT NOT NULL,
    "class_level" INTEGER NOT NULL,
    "subject" VARCHAR(100) NOT NULL,
    "subject_bn" VARCHAR(100),
    "chapter_code" VARCHAR(100) NOT NULL,
    "chapter_title" VARCHAR(200) NOT NULL,
    "chapter_title_bn" VARCHAR(200),
    "chapter_aliases" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "curriculum_year" INTEGER NOT NULL,
    "source_type" "CurriculumSourceType" NOT NULL,
    "source_document" VARCHAR(255) NOT NULL,
    "source_file_name" VARCHAR(255) NOT NULL,
    "language" VARCHAR(10) NOT NULL DEFAULT 'bn',
    "is_published" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "curriculum_chapters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "knowledge_chunks" (
    "id" TEXT NOT NULL,
    "chapter_id" TEXT NOT NULL,
    "page_number" INTEGER NOT NULL,
    "chunk_index" INTEGER NOT NULL,
    "heading" VARCHAR(300),
    "content" TEXT NOT NULL,
    "embedding" vector(768),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "knowledge_chunks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "curriculum_chapters_chapter_code_key" ON "curriculum_chapters"("chapter_code");

-- CreateIndex
CREATE INDEX "curriculum_chapters_class_level_subject_curriculum_year_idx" ON "curriculum_chapters"("class_level", "subject", "curriculum_year");

-- CreateIndex
CREATE INDEX "curriculum_chapters_class_level_subject_is_published_idx" ON "curriculum_chapters"("class_level", "subject", "is_published");

-- CreateIndex
CREATE UNIQUE INDEX "knowledge_chunks_chapter_id_page_number_chunk_index_key" ON "knowledge_chunks"("chapter_id", "page_number", "chunk_index");

-- CreateIndex
CREATE INDEX "knowledge_chunks_chapter_id_page_number_idx" ON "knowledge_chunks"("chapter_id", "page_number");

-- AddForeignKey
ALTER TABLE "knowledge_chunks" ADD CONSTRAINT "knowledge_chunks_chapter_id_fkey" FOREIGN KEY ("chapter_id") REFERENCES "curriculum_chapters"("id") ON DELETE CASCADE ON UPDATE CASCADE;
