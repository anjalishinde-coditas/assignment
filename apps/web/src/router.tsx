import { createBrowserRouter } from 'react-router';
import { AppShell } from './components/layout/app-shell';
import { IncidentsDashboardPage } from './features/incidents/pages/incidents-dashboard-page';
import { NotFoundPage } from './routes/not-found';

/** The dashboard loads with the app; other screens load on first visit to keep it light. */
export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <IncidentsDashboardPage /> },
      {
        path: 'incidents/new',
        lazy: () =>
          import('./features/incidents/pages/declare-incident-page').then((m) => ({
            Component: m.DeclareIncidentPage,
          })),
      },
      {
        path: 'incidents/:id',
        lazy: () =>
          import('./features/incidents/pages/incident-detail-page').then((m) => ({
            Component: m.IncidentDetailPage,
          })),
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
