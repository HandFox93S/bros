import type { FeeBreakdown, FeeConfig } from '../types'

export const DEFAULT_FEE_CONFIG: FeeConfig = {
  mode: 'hybrid',
  totalPercent: 12, // 6% Cliente + 6% Bro
  fixedTotalEur: 4, // Minimo € 2,00 Cliente + € 2,00 Bro
}

function roundCents(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

/**
 * Calcola la ripartizione esatta 50/50 tra Cliente e Bro.
 * Garantisce che clientFee === broFee e platformRevenue === clientFee + broFee.
 */
export function calculateSplitFee(
  basePrice: number,
  config: FeeConfig = DEFAULT_FEE_CONFIG,
): FeeBreakdown {
  const safePrice = Math.max(0, roundCents(basePrice))
  let totalFeeRaw = 0
  let appliedMinimum = false

  if (config.mode === 'fixed') {
    totalFeeRaw = config.fixedTotalEur
  } else if (config.mode === 'percentage') {
    totalFeeRaw = safePrice * (config.totalPercent / 100)
  } else {
    const pctFee = safePrice * (config.totalPercent / 100)
    if (pctFee < config.fixedTotalEur) {
      totalFeeRaw = config.fixedTotalEur
      appliedMinimum = true
    } else {
      totalFeeRaw = pctFee
    }
  }

  // Cap safety: bro fee never exceeds 45% of base price
  const maxSafeHalfFee = roundCents(safePrice * 0.45)
  const halfFee = Math.min(roundCents(totalFeeRaw / 2), maxSafeHalfFee)
  const platformRevenue = roundCents(halfFee * 2)
  const clientTotal = roundCents(safePrice + halfFee)
  const broNetPayout = roundCents(Math.max(0, safePrice - halfFee))
  const effectiveHalfPercent =
    safePrice > 0 ? roundCents((halfFee / safePrice) * 100) : 0

  return {
    basePrice: safePrice,
    clientFee: halfFee,
    broFee: halfFee,
    platformRevenue,
    clientTotal,
    broNetPayout,
    effectiveHalfPercent,
    appliedMinimum,
  }
}

export function formatEur(amount: number): string {
  return new Intl.NumberFormat('it-IT', {
    style: 'currency',
    currency: 'EUR',
    useGrouping: 'always',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

export function formatEurCompact(amount: number): string {
  const isWhole = Math.abs(amount - Math.round(amount)) < 0.005
  return new Intl.NumberFormat('it-IT', {
    style: 'currency',
    currency: 'EUR',
    useGrouping: 'always',
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount)
}
