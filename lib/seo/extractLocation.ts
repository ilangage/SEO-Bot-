const LOCATION_PATTERN = /\b(sri lanka|srilanka|australia|uk|usa|america|europe|india|japan|thailand|vietnam|bali|dubai|singapore|france|italy|spain|germany|greece|maldives|malaysia|indonesia|cambodia|new zealand|canada|brazil|mexico|south africa|egypt|turkey|china|korea|london|paris|tokyo|new york|sydney|melbourne|colombo|kandy|galle|barcelona|amsterdam|rome|berlin|mumbai|delhi|bangkok|hong kong|philippines|taiwan|portugal|netherlands|ireland|switzerland|austria|sweden|norway|denmark|finland|russia|argentina|chile|peru|colombia|uae|saudi|qatar|oman|kenya|nigeria|ghana)\b/gi

export function extractLocation(goal: string): string | undefined {
  const match = goal.match(LOCATION_PATTERN)
  if (!match) return undefined
  return match[0].toLowerCase().replace(/\s+/g, ' ')
}
