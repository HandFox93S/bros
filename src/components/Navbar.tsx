import {
  Briefcase,
  LayoutGrid,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  UserCheck,
  Wrench,
} from 'lucide-react'
import type { AppTab, UserRole } from '../types'

interface NavbarProps {
  activeTab: AppTab
  onTabChange: (tab: AppTab) => void
  role: UserRole
  onRoleChange: (role: UserRole) => void
  onOpenPostModal: () => void
  myItemsCount: number
  onResetDemo: () => void
}

export function Navbar({
  activeTab,
  onTabChange,
  role,
  onRoleChange,
  onOpenPostModal,
  myItemsCount,
  onResetDemo,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E6DFD3] bg-[#FAF8F4]/92 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
        {/* Brand mark */}
        <button
          type="button"
          onClick={() => onTabChange('bacheca')}
          className="group flex shrink-0 cursor-pointer items-center gap-2 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E85D2A] rounded-xl sm:gap-2.5"
        >
          <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-[#E85D2A] shadow-sm transition-transform duration-200 group-hover:scale-[1.03] sm:h-10 sm:w-10">
            <svg viewBox="0 0 64 64" className="h-6 w-6 sm:h-7 sm:w-7" fill="none" aria-hidden="true">
              <path
                d="M18 19h15.5c5.8 0 9.5 3 9.5 7.4 0 3.1-1.9 5.3-4.8 6.2 3.8.9 6.3 3.6 6.3 7.5 0 5.3-4.3 8.9-10.8 8.9H18V19zm9 11.4h5.6c2.2 0 3.5-1.1 3.5-2.8 0-1.8-1.3-2.8-3.5-2.8H27v5.6zm0 12.8h6.4c2.6 0 4.1-1.2 4.1-3.2 0-2-1.5-3.2-4.1-3.2H27v6.4z"
                fill="#FAF8F4"
              />
              <circle cx="48" cy="18" r="5" fill="#FDE68A" />
            </svg>
          </span>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-display text-lg font-extrabold tracking-tight text-[#18181B] sm:text-xl">
                BROS
              </span>
              <span className="hidden rounded-full bg-[#18181B] px-2 py-0.5 font-mono-num text-[10px] font-semibold uppercase tracking-wider text-[#FAF8F4] sm:inline-block">
                50/50
              </span>
            </div>
            <p className="hidden text-[11px] font-medium text-[#52525B] sm:block">
              Lavoretti locali a prezzo fisso
            </p>
          </div>
        </button>

        {/* Primary nav (Desktop) */}
        <nav aria-label="Navigazione principale" className="hidden items-center gap-1 lg:flex">
          <button
            type="button"
            onClick={() => onTabChange('bacheca')}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${
              activeTab === 'bacheca'
                ? 'bg-[#18181B] text-[#FAF8F4]'
                : 'text-[#52525B] hover:bg-[#F3EFE7] hover:text-[#18181B]'
            }`}
          >
            <LayoutGrid className="h-4 w-4" aria-hidden="true" />
            Bacheca Lavori
          </button>

          <button
            type="button"
            onClick={() => onTabChange('miei_lavori')}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${
              activeTab === 'miei_lavori'
                ? 'bg-[#18181B] text-[#FAF8F4]'
                : 'text-[#52525B] hover:bg-[#F3EFE7] hover:text-[#18181B]'
            }`}
          >
            <Briefcase className="h-4 w-4" aria-hidden="true" />
            I Miei Lavori
            {myItemsCount > 0 && (
              <span
                className={`font-mono-num rounded-full px-1.5 py-0.5 text-[11px] leading-none ${
                  activeTab === 'miei_lavori'
                    ? 'bg-[#E85D2A] text-white'
                    : 'bg-[#E6DFD3] text-[#18181B]'
                }`}
              >
                {myItemsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onTabChange('modello')}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${
              activeTab === 'modello'
                ? 'bg-[#18181B] text-[#FAF8F4]'
                : 'text-[#52525B] hover:bg-[#F3EFE7] hover:text-[#18181B]'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            Modello & Fee 50/50
          </button>
        </nav>

        {/* Role Switcher + Post CTA */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div
            role="group"
            aria-label="Cambia modalità demo"
            className="flex items-center rounded-xl border border-[#E6DFD3] bg-white p-0.5 shadow-xs sm:p-1"
          >
            <button
              type="button"
              onClick={() => onRoleChange('client')}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-colors sm:gap-1.5 sm:px-2.5 sm:text-xs ${
                role === 'client'
                  ? 'bg-[#FFF1EB] text-[#C2410C]'
                  : 'text-[#52525B] hover:text-[#18181B]'
              }`}
            >
              <UserCheck className="hidden h-3.5 w-3.5 sm:inline-block" aria-hidden="true" />
              <span>Cliente</span>
            </button>
            <button
              type="button"
              onClick={() => onRoleChange('bro')}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-colors sm:gap-1.5 sm:px-2.5 sm:text-xs ${
                role === 'bro'
                  ? 'bg-[#ECFDF3] text-[#15803D]'
                  : 'text-[#52525B] hover:text-[#18181B]'
              }`}
            >
              <Wrench className="hidden h-3.5 w-3.5 sm:inline-block" aria-hidden="true" />
              <span>Bro</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenPostModal}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-[#E85D2A] px-2.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#CF4B1B] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E85D2A] focus-visible:ring-offset-2 sm:gap-1.5 sm:px-3.5 sm:py-2.5 sm:text-sm"
          >
            <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Pubblica annuncio</span>
            <span className="sm:hidden">Pubblica</span>
          </button>

          <button
            type="button"
            onClick={onResetDemo}
            title="Ripristina dati demo iniziali"
            aria-label="Ripristina dati demo iniziali"
            className="hidden cursor-pointer items-center justify-center rounded-xl border border-[#E6DFD3] bg-white p-2.5 text-[#52525B] transition-colors hover:border-[#D4C9B8] hover:text-[#18181B] md:inline-flex"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Mobile navigation strip */}
      <div className="flex items-center justify-around border-t border-[#E6DFD3] bg-white px-2 py-1.5 lg:hidden">
        <button
          type="button"
          onClick={() => onTabChange('bacheca')}
          className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold ${
            activeTab === 'bacheca' ? 'bg-[#18181B] text-white' : 'text-[#52525B]'
          }`}
        >
          <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
          Bacheca
        </button>
        <button
          type="button"
          onClick={() => onTabChange('miei_lavori')}
          className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold ${
            activeTab === 'miei_lavori' ? 'bg-[#18181B] text-white' : 'text-[#52525B]'
          }`}
        >
          <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
          Miei Lavori ({myItemsCount})
        </button>
        <button
          type="button"
          onClick={() => onTabChange('modello')}
          className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold ${
            activeTab === 'modello' ? 'bg-[#18181B] text-white' : 'text-[#52525B]'
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          Fee 50/50
        </button>
      </div>
    </header>
  )
}
