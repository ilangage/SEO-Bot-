import type { SeedContext, SeedKeywordResult } from '@/types/seo'
import { MockSeedKeywordProvider } from './providers/mockSeedKeywordProvider'
import { OpenAiSeedKeywordProvider } from './providers/openAiSeedKeywordProvider'

export { syncGeneratedSeedsToInput } from './syncGeneratedSeedsToInput'

// Prefer OpenAI provider when an API key is configured; otherwise fall back to mock provider.
const provider =
  process.env.OPENAI_API_KEY != null && process.env.OPENAI_API_KEY !== ''
    ? new OpenAiSeedKeywordProvider()
    : new MockSeedKeywordProvider()

const MIN_GOAL_LENGTH = 3

/**
 * Main function: convert user's plain-language goal into best 20 SEO seed keywords.
 */
export async function generateSeedKeywords(
  goalText: string,
  context?: SeedContext
): Promise<SeedKeywordResult> {
  const goal = goalText?.trim() ?? ''

  if (!goal) {
    return {
      success: false,
      keywords: [],
      source: 'fallback',
      error: 'Please describe your keyword goal.',
    }
  }

  if (goal.length < MIN_GOAL_LENGTH) {
    return {
      success: false,
      keywords: [],
      source: 'fallback',
      error: 'Please describe your keyword goal in a bit more detail.',
    }
  }

  const result = await provider.generate(goal, context)
  return result
}

