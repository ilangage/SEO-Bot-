import type { ParsedGoalContext } from '@/types/seo'
import { extractTopic } from './extractTopic'
import { extractModifiers } from './extractModifiers'
import { extractLocation } from './extractLocation'
import { detectIntent } from './detectIntent'
import { detectAudience } from './detectAudience'
import { detectNiche } from './detectNiche'

function normalizeGoal(goal: string): string {
  return goal
    .replace(/\bpackges\b/gi, 'packages')
    .replace(/\bintend\b/gi, 'intent')
    .replace(/\bvisit\b/gi, 'visit')
    .trim()
}

export function parseGoalContext(goal: string): ParsedGoalContext {
  const cleaned = normalizeGoal(goal)
  const topic = extractTopic(cleaned)
  const location = extractLocation(cleaned)
  const intents = detectIntent(cleaned)
  const audience = detectAudience(cleaned)
  const niche = detectNiche(cleaned)
  const modifiers = extractModifiers(cleaned)

  let confidence = 0.5
  if (topic) confidence += 0.2
  if (location) confidence += 0.1
  if (intents.length > 0) confidence += 0.1
  if (niche) confidence += 0.1
  confidence = Math.min(1, confidence)

  return {
    topic: topic || undefined,
    subtopics: topic ? topic.split(/\s+/).filter((w) => w.length > 2) : undefined,
    location,
    audience,
    intents: intents.length > 0 ? intents : undefined,
    niche,
    modifiers: modifiers.length > 0 ? modifiers : undefined,
    confidence,
  }
}
