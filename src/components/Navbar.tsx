import { useEffect, useRef, useState } from 'react'
import {
  Bell,
  Briefcase,
  HelpCircle,
  LayoutGrid,
  LogIn,
  Plus,
  Shield,
  Users,
} from 'lucide-react'
import { api } from '../lib/api'
import type { AppTab, AuthUser, NotificationItem } from '../types'

interface NavbarProps {
  activeTab: AppTab
  onTabChange: (tab: AppTab) => void
  user: AuthUser | null
  unreadCount: number
  onUnreadChange: (count: number) => void
  onOpenAuth: () => void
  onOpenPostModal: () => void
  onOpenTaskFromNotification: (taskId: string) => void
  myItemsCount: number
}

export function Navbar({
  activeTab,
  onTabChange,
  user,
  unreadCount,
  onUnreadChange,
  onOpenAuth,
  onOpenPostModal,
  onOpenTaskFromNotification,
  myItemsCount,
}: NavbarProps) {
  const [notifOpen, setNotifOpen] = useState(false)
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [loadingNotif, setLoadingNotif] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setNotifOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const toggleNotifications = async () => {
    const next = !notifOpen
    setNotifOpen(next)
    if (next && user) {
      setLoadingNotif(true)
      try {
        const res = await api.listNotifications()
        setNotifications(res.notifications)
        if (res.unreadCount > 0) {
          await api.markNotificationsRead()
          onUnreadChange(0)
        }
      } finally {
        setLoadingNotif(false)
      }
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-[#E6DFD3] bg-[#FAF8F4]/95 backdrop-blur-md">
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
                SIRACUSA
              </span>
            </div>
            <p className="hidden text-[11px] font-medium text-[#52525B] md:block">
              Servizi locali a prezzo fisso
            </p>
          </div>
        </button>

        {/* Desktop Consumer Navigation */}
        <nav aria-label="Navigazione principale" className="hidden items-center gap-1 lg:flex">
          <button
            type="button"
            onClick={() => onTabChange('bacheca')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${
              activeTab === 'bacheca'
                ? 'bg-[#18181B] text-[#FAF8F4]'
                : 'text-[#52525B] hover:bg-[#F3EFE7] hover:text-[#18181B]'
            }`}
          >
            <LayoutGrid className="h-4 w-4" aria-hidden="true" />
            Bacheca
          </button>

          <button
            type="button"
            onClick={() => onTabChange('bros')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${
              activeTab === 'bros'
                ? 'bg-[#18181B] text-[#FAF8F4]'
                : 'text-[#52525B] hover:bg-[#F3EFE7] hover:text-[#18181B]'
            }`}
          >
            <Users className="h-4 w-4" aria-hidden="true" />
            Trova un Bro
          </button>

          <button
            type="button"
            onClick={() => onTabChange('come_funziona')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${
              activeTab === 'come_funziona'
                ? 'bg-[#18181B] text-[#FAF8F4]'
                : 'text-[#52525B] hover:bg-[#F3EFE7] hover:text-[#18181B]'
            }`}
          >
            <HelpCircle className="h-4 w-4" aria-hidden="true" />
            Come funziona
          </button>

          {user && (
            <button
              type="button"
              onClick={() => onTabChange('miei_lavori')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${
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
          )}

          {user?.isAdmin && (
            <button
              type="button"
              onClick={() => onTabChange('admin')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${
                activeTab === 'admin'
                  ? 'bg-[#E85D2A] text-white'
                  : 'text-[#C2410C] hover:bg-[#FFF1EB]'
              }`}
            >
              <Shield className="h-4 w-4" aria-hidden="true" />
              Admin
            </button>
          )}
        </nav>

        {/* Right controls */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {user && (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={toggleNotifications}
                aria-label="Notifiche"
                className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[#E6DFD3] bg-white text-[#52525B] transition-colors hover:border-[#18181B] hover:text-[#18181B] sm:h-10 sm:w-10"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#E85D2A] px-1 font-mono-num text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-24px)] overflow-hidden rounded-2xl border border-[#E6DFD3] bg-white shadow-xl">
                  <div className="border-b border-[#F0EAE0] bg-[#FAF8F4] px-4 py-2.5">
                    <p className="text-xs font-bold text-[#18181B]">Notifiche</p>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-[#F0EAE0]">
                    {loadingNotif ? (
                      <p className="p-4 text-center text-xs text-[#71717A]">Caricamento...</p>
                    ) : notifications.length === 0 ? (
                      <p className="p-5 text-center text-xs text-[#71717A]">
                        Nessuna notifica ancora. Ti avviseremo qui per nuove candidature e messaggi.
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            setNotifOpen(false)
                            if (n.taskId) onOpenTaskFromNotification(n.taskId)
                          }}
                          className={`block w-full cursor-pointer px-4 py-3 text-left transition-colors hover:bg-[#FAF8F4] ${
                            !n.isRead ? 'bg-[#FFF1EB]/40' : ''
                          }`}
                        >
                          <p className="text-xs font-bold text-[#18181B]">{n.title}</p>
                          <p className="mt-0.5 text-xs text-[#52525B] line-clamp-2">{n.body}</p>
                          <p className="mt-1 text-[10px] text-[#71717A]">{n.createdAt}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {user ? (
            <button
              type="button"
              onClick={() => onTabChange('profilo')}
              className={`flex cursor-pointer items-center gap-1.5 rounded-xl border px-2 py-1 shadow-xs transition-colors sm:px-2.5 sm:py-1.5 ${
                activeTab === 'profilo'
                  ? 'border-[#18181B] bg-[#18181B] text-white'
                  : 'border-[#E6DFD3] bg-white text-[#18181B] hover:border-[#18181B]'
              }`}
            >
              <span
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold text-white sm:h-7 sm:w-7 sm:text-xs"
                style={{ backgroundColor: user.avatarBg }}
              >
                {user.initials}
              </span>
              <span className="hidden max-w-[96px] truncate text-xs font-bold sm:inline">
                {user.name.split(' ')[0]}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[#D4C9B8] bg-white px-2.5 py-2 text-xs font-bold text-[#18181B] shadow-xs transition-colors hover:border-[#18181B] sm:px-3.5 sm:py-2.5"
            >
              <LogIn className="h-3.5 w-3.5 text-[#E85D2A]" aria-hidden="true" />
              <span>Accedi</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenPostModal}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-[#E85D2A] px-2.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#CF4B1B] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E85D2A] focus-visible:ring-offset-2 sm:gap-1.5 sm:px-3.5 sm:py-2.5 sm:text-sm"
          >
            <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Pubblica lavoro</span>
            <span className="sm:hidden">Pubblica</span>
          </button>
        </div>
      </div>

      {/* Mobile navigation strip */}
      <div className="flex items-center justify-around gap-1 border-t border-[#E6DFD3] bg-white px-2 py-1.5 lg:hidden">
        <button
          type="button"
          onClick={() => onTabChange('bacheca')}
          className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg py-2 text-[11px] font-semibold ${
            activeTab === 'bacheca' ? 'bg-[#18181B] text-white' : 'text-[#52525B]'
          }`}
        >
          <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
          Bacheca
        </button>
        <button
          type="button"
          onClick={() => onTabChange('bros')}
          className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg py-2 text-[11px] font-semibold ${
            activeTab === 'bros' ? 'bg-[#18181B] text-white' : 'text-[#52525B]'
          }`}
        >
          <Users className="h-3.5 w-3.5" aria-hidden="true" />
          Bro
        </button>
        <button
          type="button"
          onClick={() => onTabChange(user ? 'miei_lavori' : 'come_funziona')}
          className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg py-2 text-[11px] font-semibold ${
            activeTab === 'miei_lavori' || activeTab === 'come_funziona'
              ? 'bg-[#18181B] text-white'
              : 'text-[#52525B]'
          }`}
        >
          {user ? (
            <>
              <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
              Lavori{myItemsCount > 0 ? ` (${myItemsCount})` : ''}
            </>
          ) : (
            <>
              <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
              Come va
            </>
          )}
        </button>
        {user?.isAdmin && (
          <button
            type="button"
            onClick={() => onTabChange('admin')}
            className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg py-2 text-[11px] font-semibold ${
              activeTab === 'admin' ? 'bg-[#E85D2A] text-white' : 'text-[#C2410C]'
            }`}
          >
            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            Admin
          </button>
        )}
      </div>
    </header>
  )
}
