import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { Link, Outlet } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools'
import { DensitySwitch } from '@/components/density-switch'
import { LanguageSwitcher } from '@/components/language-switcher'
import { Toaster } from '@/components/toaster'
import { useRootLayout } from './useRootLayout'

export function RootLayout() {
  const { navLinks } = useRootLayout()

  return (
    <>
      <nav className="flex gap-4 border-b p-4">
        {navLinks.map((link) => (
          <Link key={link.to} to={link.to} className="[&.active]:font-bold">
            {link.label}
          </Link>
        ))}
        <div className="ml-auto flex gap-2">
          <DensitySwitch />
          <LanguageSwitcher />
        </div>
      </nav>
      <main className="p-4">
        <Outlet />
      </main>
      <Toaster />
      <ReactQueryDevtools buttonPosition="bottom-left" />
      <TanStackRouterDevtools position="bottom-right" />
    </>
  )
}
