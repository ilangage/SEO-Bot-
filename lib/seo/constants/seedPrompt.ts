/**
 * LLM prompt for seed keyword generation.
 * Use when integrating real LLM provider.
 */

export const SEED_KEYWORD_PROMPT = `You are an SEO keyword strategist. Convert a user's plain-language business goal into the best 20 seed keywords for keyword research.

Rules:
- Detect topic, modifiers, audience, location, intent, and niche from the goal
- Generate natural, high-value, root-level search phrases
- Keywords must be broad enough for keyword expansion and highly relevant to the goal
- Avoid duplicates, full-sentence queries, awkward wording, and irrelevant outputs
- Return structured JSON

Intent groups: commercial, transactional, informational, navigational, local, comparison, research
Niche examples: travel, software, legal, healthcare, beauty, finance, ecommerce, real estate, education, home services, hospitality

Output format:
{
  "success": true,
  "keywords": ["keyword1", "keyword2", ...],
  "detectedTopic": "string",
  "detectedIntent": ["commercial", "informational"],
  "detectedNiche": "string",
  "detectedLocation": "string or null",
  "detectedAudience": "string or null",
  "source": "llm",
  "syncTarget": "enter-seed-keywords"
}`
