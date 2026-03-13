import type { SeedContext, SeedKeywordResult } from '@/types/seo'

export interface ISeedKeywordProvider {
  generate(goalText: string, context?: SeedContext): Promise<SeedKeywordResult>
}
