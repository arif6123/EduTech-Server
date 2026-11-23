export const AI_PROVIDER_IDS = [
  "AUTO",
  "GEMINI",
  "GROQ",
  "OPENROUTER",
] as const;

export type AiProviderId = (typeof AI_PROVIDER_IDS)[number];
export type ConfiguredAiProviderId = Exclude<AiProviderId, "AUTO">;
export type AiModelStatus =
  | "RECOMMENDED"
  | "FAST"
  | "BALANCED"
  | "ADVANCED"
  | "FALLBACK"
  | "AUTO";

export interface IAiProviderModel {
  id: string;
  label: string;
  description: string;
  status: AiModelStatus;
}

export interface IAiProviderCatalogItem {
  id: ConfiguredAiProviderId;
  label: string;
  description: string;
  models: IAiProviderModel[];
}

export interface IAiProviderCandidate {
  provider: ConfiguredAiProviderId;
  model: string;
  apiKey: string;
}

// The catalog contains only text models suitable for structured MCQ generation.
const PROVIDER_CATALOG: Record<
  ConfiguredAiProviderId,
  Omit<IAiProviderCatalogItem, "id">
> = {
  GEMINI: {
    label: "Gemini",
    description: "Google Gemini free-tier models",
    models: [
      {
        id: "gemini-3.8-flash",
        label: "Gemini 3.8 Flash",
        description: "Best quality for grounded Bangla MCQ generation",
        status: "RECOMMENDED",
      },
      {
        id: "gemini-3.5-flash-lite",
        label: "Gemini 3.5 Flash-Lite",
        description: "High-volume generation with lower latency",
        status: "FAST",
      },
      {
        id: "gemini-3.6-flash",
        label: "Gemini 3.6 Flash",
        description: "Balanced previous-generation Flash model",
        status: "BALANCED",
      },
      {
        id: "gemini-3.1-flash-lite",
        label: "Gemini 3.1 Flash-Lite",
        description: "Legacy free-tier fallback",
        status: "FALLBACK",
      },
    ],
  },
  GROQ: {
    label: "Groq",
    description: "Fast inference with free-tier limits",
    models: [
      {
        id: "openai/gpt-oss-20b",
        label: "GPT-OSS 20B",
        description: "Fast open-weight model",
        status: "FAST",
      },
      {
        id: "openai/gpt-oss-120b",
        label: "GPT-OSS 120B",
        description: "Higher-quality open-weight model",
        status: "ADVANCED",
      },
    ],
  },
  OPENROUTER: {
    label: "OpenRouter",
    description: "Routes to currently available free models",
    models: [
      {
        id: "openrouter/free",
        label: "Free Models Router",
        description: "Automatically selects a compatible free model",
        status: "AUTO",
      },
    ],
  },
};

const PROVIDER_ENV_KEYS: Record<ConfiguredAiProviderId, string> = {
  GEMINI: "GEMINI_API_KEY",
  GROQ: "GROQ_API_KEY",
  OPENROUTER: "OPENROUTER_API_KEY",
};

const PROVIDER_FALLBACK_ORDER: ConfiguredAiProviderId[] = [
  "GEMINI",
  "GROQ",
  "OPENROUTER",
];

/** Return catalog entries only for providers configured on this server. */
export const getAvailableProviderCatalog = (): IAiProviderCatalogItem[] => {
  return PROVIDER_FALLBACK_ORDER.filter((provider) =>
    Boolean(process.env[PROVIDER_ENV_KEYS[provider]]?.trim())
  ).map((provider) => ({ id: provider, ...PROVIDER_CATALOG[provider] }));
};

/** Build a validated provider/model chain without accepting arbitrary model IDs. */
export const getProviderCandidates = (
  requestedProvider: AiProviderId,
  requestedModel?: string
): IAiProviderCandidate[] => {
  if (
    requestedProvider !== "AUTO" &&
    requestedModel &&
    !PROVIDER_CATALOG[requestedProvider].models.some(
      (model) => model.id === requestedModel
    )
  ) {
    return [];
  }

  const providerOrder =
    requestedProvider === "AUTO"
      ? PROVIDER_FALLBACK_ORDER
      : [
          requestedProvider,
          ...PROVIDER_FALLBACK_ORDER.filter(
            (provider) => provider !== requestedProvider
          ),
        ];

  const candidates: IAiProviderCandidate[] = [];

  for (const provider of providerOrder) {
    const apiKey = process.env[PROVIDER_ENV_KEYS[provider]]?.trim();
    if (!apiKey) continue;

    const catalogModels = PROVIDER_CATALOG[provider].models;
    const prioritizedModels =
      provider === requestedProvider && requestedModel
        ? [
            ...catalogModels.filter((model) => model.id === requestedModel),
            ...catalogModels
              .filter((model) => model.id !== requestedModel)
              .slice(0, 1),
          ]
        : catalogModels.slice(0, 1);

    candidates.push(
      ...prioritizedModels.map((model) => ({
        provider,
        model: model.id,
        apiKey,
      }))
    );
  }

  return candidates;
};
