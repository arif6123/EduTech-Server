ALTER TABLE "ai_mcq_generation_requests"
ADD COLUMN "retrieval_top_similarity" DOUBLE PRECISION,
ADD COLUMN "retrieved_chunk_count" INTEGER,
ADD COLUMN "retrieval_duration_ms" INTEGER,
ADD COLUMN "generation_duration_ms" INTEGER,
ADD COLUMN "candidate_question_count" INTEGER,
ADD COLUMN "new_question_count" INTEGER,
ADD COLUMN "reused_question_count" INTEGER,
ADD COLUMN "saved_question_count" INTEGER;
