export type FeeMode = 'hybrid' | 'percentage' | 'fixed'

export interface FeeConfig {
  mode: FeeMode
  totalPercent: number
  fixedTotalEur: number
}

export interface FeeBreakdown {
  basePrice: number
  clientFee: number
  broFee: number
  platformRevenue: number
  clientTotal: number
  broNetPayout: number
}

export const DEFAULT_FEE_CONFIG: FeeConfig = {
  mode: 'hybrid',
  totalPercent: 12,
  fixedTotalEur: 4,
}

function roundCents(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export function calculateSplitFee(
  basePrice: number,
  config: FeeConfig = DEFAULT_FEE_CONFIG,
): FeeBreakdown {
  const safePrice = Math.max(0, roundCents(basePrice))
  let totalFeeRaw = 0

  if (config.mode === 'fixed') {
    totalFeeRaw = config.fixedTotalEur
  } else if (config.mode === 'percentage') {
    totalFeeRaw = safePrice * (config.totalPercent / 100)
  } else {
    const pctFee = safePrice * (config.totalPercent / 100)
    totalFeeRaw = Math.max(pctFee, config.fixedTotalEur)
  }

  const maxSafeHalfFee = roundCents(safePrice * 0.45)
  const halfFee = Math.min(roundCents(totalFeeRaw / 2), maxSafeHalfFee)
  const platformRevenue = roundCents(halfFee * 2)

  return {
    basePrice: safePrice,
    clientFee: halfFee,
    broFee: halfFee,
    platformRevenue,
    clientTotal: roundCents(safePrice + halfFee),
    broNetPayout: roundCents(Math.max(0, safePrice - halfFee)),
  }
}

export function parseFeeConfig(raw: string | null | undefined): FeeConfig {
  if (!raw) return DEFAULT_FEE_CONFIG
  try {
    const parsed = JSON.parse(raw) as Partial<FeeConfig>
    const mode: FeeMode =
      parsed.mode === 'fixed' || parsed.mode === 'percentage' || parsed.mode === 'hybrid'
        ? parsed.mode
        : 'hybrid'
    const totalPercent =
      typeof parsed.totalPercent === 'number' && parsed.totalPercent >= 2 && parsed.totalPercent <= 30
        ? parsed.totalPercent
        : 12
    const fixedTotalEur =
      typeof parsed.fixedTotalEur === 'number' &&
      parsed.fixedTotalEur >= 2 &&
      parsed.fixedTotalEur <= 30
        ? parsed.fixedTotalEur
        : 4
    return { mode, totalPercent, fixedTotalEur }
  } catch {
    return DEFAULT_FEE_CONFIG
  }
}
