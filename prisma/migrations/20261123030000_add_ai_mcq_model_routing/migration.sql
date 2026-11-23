ALTER TABLE "ai_mcq_generation_requests"
ADD COLUMN "requested_model_mode" VARCHAR(20) NOT NULL DEFAULT 'AUTO',
ADD COLUMN "actual_model" VARCHAR(100),
ADD COLUMN "fallback_used" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "provider_attempt_count" INTEGER NOT NULL DEFAULT 0;
