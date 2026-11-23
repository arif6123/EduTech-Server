CREATE TABLE "mcq_set_knowledge_chunks" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "set_id" TEXT NOT NULL,
  "chunk_id" TEXT NOT NULL,
  "context_order" INTEGER NOT NULL,
  "similarity" DOUBLE PRECISION NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "mcq_set_knowledge_chunks_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "mcq_set_knowledge_chunks_set_id_chunk_id_key"
ON "mcq_set_knowledge_chunks"("set_id", "chunk_id");

CREATE UNIQUE INDEX "mcq_set_knowledge_chunks_set_id_context_order_key"
ON "mcq_set_knowledge_chunks"("set_id", "context_order");

CREATE INDEX "mcq_set_knowledge_chunks_chunk_id_idx"
ON "mcq_set_knowledge_chunks"("chunk_id");

ALTER TABLE "mcq_set_knowledge_chunks"
ADD CONSTRAINT "mcq_set_knowledge_chunks_set_id_fkey"
FOREIGN KEY ("set_id") REFERENCES "mcq_sets"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "mcq_set_knowledge_chunks"
ADD CONSTRAINT "mcq_set_knowledge_chunks_chunk_id_fkey"
FOREIGN KEY ("chunk_id") REFERENCES "knowledge_chunks"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
