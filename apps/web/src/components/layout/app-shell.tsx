import { cn } from '@incident/ui';
import { NavLink, Outlet } from 'react-router';
import { ApiStatus } from '@/features/health/api-status';

/** Add a link here as each screen is built (Search in M8, Services and Admin in M1). */
const NAV_ITEMS = [{ to: '/', label: 'Dashboard', end: true }];

export function AppShell() {
  return (
    <div className="flex min-h-dvh flex-col bg-muted/30">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-background focus:px-3 focus:py-2"
      >
        Skip to content
      </a>

      <header className="border-b bg-card">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-6 px-4 md:px-8">
          <span className="flex items-center gap-2 font-bold">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="size-5 stroke-primary"
              fill="none"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 3 2 20h20L12 3z" />
              <path d="M12 10v4M12 17h.01" />
            </svg>
            Incidents
          </span>
          <nav aria-label="Main" className="flex-1">
            <ul className="flex gap-1">
              {NAV_ITEMS.map(({ to, label, end }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    end={end}
                    className={({ isActive }) =>
                      cn(
                        'rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-accent',
                        isActive && 'bg-primary/10 text-primary',
                      )
                    }
                  >
                    {label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <ApiStatus />
        </div>
      </header>

      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 md:px-8 md:py-8">
        <Outlet />
      </main>
    </div>
  );
}
