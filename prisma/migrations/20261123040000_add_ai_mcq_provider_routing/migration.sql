ALTER TABLE "ai_mcq_generation_requests"
ADD COLUMN "requested_provider" VARCHAR(20) NOT NULL DEFAULT 'AUTO',
ADD COLUMN "requested_model" VARCHAR(120),
ADD COLUMN "actual_provider" VARCHAR(20);
