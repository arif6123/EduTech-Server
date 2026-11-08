-- CreateEnum
CREATE TYPE "McqType" AS ENUM ('SCHEDULED', 'AI_GENERATED');

-- CreateEnum
CREATE TYPE "QuestionSource" AS ENUM ('ADMIN', 'AI');

-- CreateEnum
CREATE TYPE "McqOption" AS ENUM ('A', 'B', 'C', 'D');

-- CreateTable
CREATE TABLE "mcq_sets" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "type" "McqType" NOT NULL,
    "created_by" TEXT NOT NULL,
    "class_level" INTEGER NOT NULL,
    "subject" TEXT NOT NULL,
    "start_time" TIMESTAMPTZ(3),
    "end_time" TIMESTAMPTZ(3),
    "duration_minutes" INTEGER,
    "is_published" BOOLEAN NOT NULL DEFAULT false,
    "credits_spent" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mcq_sets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "question_bank" (
    "id" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "option_a" TEXT NOT NULL,
    "option_b" TEXT NOT NULL,
    "option_c" TEXT NOT NULL,
    "option_d" TEXT NOT NULL,
    "correct_option" "McqOption" NOT NULL,
    "explanation" TEXT NOT NULL,
    "class_level" INTEGER NOT NULL,
    "subject" TEXT NOT NULL,
    "chapter" TEXT NOT NULL,
    "source" "QuestionSource" NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "question_bank_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "set_questions" (
    "id" TEXT NOT NULL,
    "set_id" TEXT NOT NULL,
    "question_id" TEXT NOT NULL,
    "question_order" INTEGER NOT NULL,

    CONSTRAINT "set_questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exam_registrations" (
    "id" TEXT NOT NULL,
    "set_id" TEXT NOT NULL,
    "student_id" TEXT NOT NULL,
    "registered_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "exam_registrations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exam_attempts" (
    "id" TEXT NOT NULL,
    "set_id" TEXT NOT NULL,
    "student_id" TEXT NOT NULL,
    "score" DECIMAL(10,2),
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deadline_at" TIMESTAMPTZ(3),
    "submitted_at" TIMESTAMP(3),

    CONSTRAINT "exam_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exam_answers" (
    "id" TEXT NOT NULL,
    "attempt_id" TEXT NOT NULL,
    "question_id" TEXT NOT NULL,
    "selected_option" "McqOption",
    "is_correct" BOOLEAN,

    CONSTRAINT "exam_answers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "mcq_sets_created_by_created_at_idx" ON "mcq_sets"("created_by", "created_at");

-- CreateIndex
CREATE INDEX "mcq_sets_type_is_published_start_time_idx" ON "mcq_sets"("type", "is_published", "start_time");

-- CreateIndex
CREATE INDEX "question_bank_class_level_subject_chapter_idx" ON "question_bank"("class_level", "subject", "chapter");

-- CreateIndex
CREATE INDEX "set_questions_question_id_idx" ON "set_questions"("question_id");

-- CreateIndex
CREATE UNIQUE INDEX "set_questions_set_id_question_id_key" ON "set_questions"("set_id", "question_id");

-- CreateIndex
CREATE UNIQUE INDEX "set_questions_set_id_question_order_key" ON "set_questions"("set_id", "question_order");

-- CreateIndex
CREATE INDEX "exam_registrations_student_id_idx" ON "exam_registrations"("student_id");

-- CreateIndex
CREATE UNIQUE INDEX "exam_registrations_set_id_student_id_key" ON "exam_registrations"("set_id", "student_id");

-- CreateIndex
CREATE INDEX "exam_attempts_student_id_idx" ON "exam_attempts"("student_id");

-- CreateIndex
CREATE UNIQUE INDEX "exam_attempts_set_id_student_id_key" ON "exam_attempts"("set_id", "student_id");

-- CreateIndex
CREATE INDEX "exam_answers_question_id_idx" ON "exam_answers"("question_id");

-- CreateIndex
CREATE UNIQUE INDEX "exam_answers_attempt_id_question_id_key" ON "exam_answers"("attempt_id", "question_id");

-- AddForeignKey
ALTER TABLE "mcq_sets" ADD CONSTRAINT "mcq_sets_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "set_questions" ADD CONSTRAINT "set_questions_set_id_fkey" FOREIGN KEY ("set_id") REFERENCES "mcq_sets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "set_questions" ADD CONSTRAINT "set_questions_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "question_bank"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_registrations" ADD CONSTRAINT "exam_registrations_set_id_fkey" FOREIGN KEY ("set_id") REFERENCES "mcq_sets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_registrations" ADD CONSTRAINT "exam_registrations_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_attempts" ADD CONSTRAINT "exam_attempts_set_id_fkey" FOREIGN KEY ("set_id") REFERENCES "mcq_sets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_attempts" ADD CONSTRAINT "exam_attempts_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_answers" ADD CONSTRAINT "exam_answers_attempt_id_fkey" FOREIGN KEY ("attempt_id") REFERENCES "exam_attempts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_answers" ADD CONSTRAINT "exam_answers_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "question_bank"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
