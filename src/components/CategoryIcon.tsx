import {
  Droplets,
  Hammer,
  KeyRound,
  PaintRoller,
  Sparkles,
  Trees,
  Truck,
  Zap,
} from 'lucide-react'
import type { TaskCategory } from '../types'

interface CategoryIconProps {
  category: TaskCategory
  className?: string
}

export function CategoryIcon({ category, className = 'w-4 h-4' }: CategoryIconProps) {
  switch (category) {
    case 'montaggio':
      return <Hammer className={className} aria-hidden="true" />
    case 'idraulica':
      return <Droplets className={className} aria-hidden="true" />
    case 'giardinaggio':
      return <Trees className={className} aria-hidden="true" />
    case 'casa_vacanza':
      return <KeyRound className={className} aria-hidden="true" />
    case 'pulizie_casa':
      return <Sparkles className={className} aria-hidden="true" />
    case 'elettricita':
      return <Zap className={className} aria-hidden="true" />
    case 'traslochi':
      return <Truck className={className} aria-hidden="true" />
    case 'imbiancatura':
      return <PaintRoller className={className} aria-hidden="true" />
  }
}

export function getCategoryAccent(category: TaskCategory): string {
  switch (category) {
    case 'montaggio':
      return 'bg-[#FFF1EB] text-[#C2410C] border-[#FDBA74]/60'
    case 'idraulica':
      return 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]'
    case 'giardinaggio':
      return 'bg-[#ECFDF3] text-[#15803D] border-[#BBF7D0]'
    case 'casa_vacanza':
      return 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]'
    case 'pulizie_casa':
      return 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]'
    case 'elettricita':
      return 'bg-[#FEF9C3] text-[#854D0E] border-[#FEF08A]'
    case 'traslochi':
      return 'bg-[#F3EFE7] text-[#3F3F46] border-[#D4C9B8]'
    case 'imbiancatura':
      return 'bg-[#FDF2F8] text-[#9D174D] border-[#FBCFE8]'
  }
}
