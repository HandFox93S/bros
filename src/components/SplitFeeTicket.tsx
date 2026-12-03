import { Scale, ShieldCheck } from 'lucide-react'
import type { FeeConfig, UserRole } from '../types'
import { calculateSplitFee, formatEur } from '../utils/fees'

interface SplitFeeTicketProps {
  basePrice: number
  feeConfig: FeeConfig
  activeRole?: UserRole
  compact?: boolean
  showPlatformTake?: boolean
}

export function SplitFeeTicket({
  basePrice,
  feeConfig,
  activeRole,
  compact = false,
  showPlatformTake = true,
}: SplitFeeTicketProps) {
  const split = calculateSplitFee(basePrice, feeConfig)

  const ruleLabel =
    feeConfig.mode === 'fixed'
      ? `Fee fissa ${formatEur(feeConfig.fixedTotalEur)} divisa 50/50`
      : feeConfig.mode === 'percentage'
        ? `Fee ${feeConfig.totalPercent}% divisa 50/50 (${feeConfig.totalPercent / 2}% + ${feeConfig.totalPercent / 2}%)`
        : split.appliedMinimum
          ? `Minimo equo ${formatEur(feeConfig.fixedTotalEur)} diviso 50/50`
          : `Fee ${feeConfig.totalPercent}% divisa 50/50 (${feeConfig.totalPercent / 2}% + ${feeConfig.totalPercent / 2}%)`

  return (
    <div
      className={`rounded-2xl border border-[#E6DFD3] bg-[#FAF8F4] ${
        compact ? 'p-3.5' : 'p-5'
      }`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#18181B] text-[#FAF8F4]">
            <Scale className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#18181B]">
              Trasparenza 50/50 BROS
            </p>
            <p className="text-[11px] text-[#52525B]">{ruleLabel}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-[11px] font-medium text-[#52525B]">Prezzo fisso annuncio</p>
          <p className="font-mono-num text-lg font-bold text-[#18181B]">
            {formatEur(split.basePrice)}
          </p>
        </div>
      </div>

      {/* Tactile 50/50 visual split bar */}
      <div className="mt-3.5">
        <div className="flex items-center justify-between text-[11px] font-semibold text-[#52525B] mb-1.5">
          <span>50% a carico Cliente</span>
          <span>50% a carico Bro</span>
        </div>
        <div className="flex h-2 w-full overflow-hidden rounded-full bg-[#E6DFD3]">
          <div className="w-1/2 bg-[#E85D2A] transition-all duration-200" />
          <div className="w-px bg-[#FAF8F4]" />
          <div className="w-1/2 bg-[#15803D] transition-all duration-200" />
        </div>
      </div>

      <div className="receipt-divider my-3.5" aria-hidden="true" />

      {/* Symmetrical two-column breakdown */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <div
          className={`rounded-xl border p-3 transition-colors ${
            activeRole === 'client'
              ? 'border-[#E85D2A]/50 bg-[#FFF1EB]/70'
              : 'border-[#E6DFD3] bg-white'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#52525B]">Chi pubblica (Cliente)</span>
            <span className="font-mono-num rounded-full bg-[#FFF1EB] px-2 py-0.5 text-[11px] font-semibold text-[#C2410C]">
              + {formatEur(split.clientFee)}
            </span>
          </div>
          <p className="mt-1.5 font-mono-num text-lg font-bold text-[#18181B]">
            {formatEur(split.clientTotal)}
          </p>
          <p className="text-[11px] text-[#52525B]">
            Totale bloccato in Escrow ({split.effectiveHalfPercent.toFixed(1).replace('.', ',')}%)
          </p>
        </div>

        <div
          className={`rounded-xl border p-3 transition-colors ${
            activeRole === 'bro'
              ? 'border-[#15803D]/50 bg-[#ECFDF3]/70'
              : 'border-[#E6DFD3] bg-white'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#52525B]">Chi lavora (Bro)</span>
            <span className="font-mono-num rounded-full bg-[#ECFDF3] px-2 py-0.5 text-[11px] font-semibold text-[#15803D]">
              − {formatEur(split.broFee)}
            </span>
          </div>
          <p className="mt-1.5 font-mono-num text-lg font-bold text-[#15803D]">
            {formatEur(split.broNetPayout)}
          </p>
          <p className="text-[11px] text-[#52525B]">
            Incasso netto garantito ({split.effectiveHalfPercent.toFixed(1).replace('.', ',')}%)
          </p>
        </div>
      </div>

      {/* Footer escrow & platform mediation take */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#52525B]">
        <span className="inline-flex items-center gap-1.5 text-[#15803D] font-medium">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Pagamento rilasciato solo a lavoro approvato
        </span>
        {showPlatformTake && (
          <span className="font-mono-num text-[11px] font-semibold text-[#18181B]">
            Mediazione BROS: {formatEur(split.platformRevenue)}
          </span>
        )}
      </div>
    </div>
  )
}
