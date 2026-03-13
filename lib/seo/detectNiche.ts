const NICHE_SIGNALS: Record<string, string[]> = {
  travel: ['tour', 'travel', 'holiday', 'vacation', 'trip', 'tourism', 'sightseeing', 'itinerary', 'destination', 'tours', 'traveler'],
  software: ['software', 'saas', 'app', 'crm', 'tool', 'platform', 'api', 'plugin', 'erp'],
  legal: ['lawyer', 'attorney', 'legal', 'law firm', 'solicitor', 'divorce', 'immigration'],
  healthcare: ['health', 'medical', 'doctor', 'clinic', 'hospital', 'pharmacy', 'therapy', 'dental', 'dermatologist'],
  beauty: ['beauty', 'skincare', 'cosmetics', 'salon', 'spa', 'makeup', 'hair'],
  finance: ['loan', 'investment', 'insurance', 'mortgage', 'finance', 'banking', 'credit'],
  ecommerce: ['shop', 'store', 'product', 'ecommerce', 'shipping'],
  'real estate': ['property', 'real estate', 'house', 'apartment', 'rent', 'realtor'],
  education: ['course', 'learn', 'training', 'university', 'education', 'tutorial', 'online course'],
  'home services': ['plumber', 'electrician', 'cleaning', 'repair', 'handyman', 'pest control'],
  hospitality: ['hotel', 'resort', 'restaurant', 'cafe', 'dining', 'accommodation'],
  marketing: ['seo', 'marketing', 'agency', 'digital marketing', 'social media'],
}

export function detectNiche(goal: string): string | undefined {
  const lower = goal.toLowerCase()
  for (const [niche, signals] of Object.entries(NICHE_SIGNALS)) {
    if (signals.some((s) => lower.includes(s))) return niche
  }
  return undefined
}
