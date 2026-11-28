import { Outlet, Route } from "react-router-dom";
import { EventAuthProvider } from "./hooks/AuthContext.jsx";
import { lazy, Suspense } from "react";
import LoadingState from "./components/LoadingState.jsx";

// Route-level code splitting: the admin screens never load for public visitors.
const EventsListPage = lazy(() => import("./pages/EventsListPage.jsx"));
const EventDetailsPage = lazy(() => import("./pages/EventDetailsPage.jsx"));
const EventRegisterPage = lazy(() => import("./pages/EventRegisterPage.jsx"));
const RegistrationSuccessPage = lazy(() => import("./pages/RegistrationSuccessPage.jsx"));
const AdminEventsPage = lazy(() => import("./pages/AdminEventsPage.jsx"));
const AdminEventEditorPage = lazy(() => import("./pages/AdminEventEditorPage.jsx"));
const AdminRegistrationsPage = lazy(() => import("./pages/AdminRegistrationsPage.jsx"));
const AdminLoginPage = lazy(() => import("./pages/AdminLoginPage.jsx"));
const AdminDashboardPage = lazy(() => import("./pages/AdminDashboardPage.jsx"));

/** Wraps every module route with its own auth context + Suspense fallback. */
export function EventModuleLayout() {
  return (
    <EventAuthProvider>
      <Suspense fallback={<LoadingState label="Loading…" />}>
        <Outlet />
      </Suspense>
    </EventAuthProvider>
  );
}

/**
 * Drop this element inside your <Routes> (typically inside the site's Layout route):
 *
 *   <Route element={<Layout />}>
 *     ...existing routes...
 *     {eventRoutes}
 *   </Route>
 *
 * NOTE: it deliberately does NOT define "/events" itself — that path is the
 * site's existing static Events page. Static segments such as
 * /events/registrations outrank /events/:eventSlug in React Router.
 */
// eslint-disable-next-line react-refresh/only-export-components
export const eventRoutes = (
  <Route element={<EventModuleLayout />}>
    <Route path="/events/registrations" element={<EventsListPage />} />
    <Route path="/events/:eventSlug" element={<EventDetailsPage />} />
    <Route path="/events/:eventSlug/register" element={<EventRegisterPage />} />
    <Route path="/events/:eventSlug/registration-success" element={<RegistrationSuccessPage />} />
    <Route path="/admin-login" element={<AdminLoginPage />} />
    <Route path="/admin" element={<AdminDashboardPage />} />
    <Route path="/admin/events" element={<AdminEventsPage />} />
    <Route path="/admin/events/create" element={<AdminEventEditorPage />} />
    <Route path="/admin/events/:eventId/edit" element={<AdminEventEditorPage />} />
    <Route path="/admin/events/:eventId/registrations" element={<AdminRegistrationsPage />} />
    {/* Legacy integrated URLs remain protected and usable for existing bookmarks. */}
    <Route path="/admin/events/new" element={<AdminEventEditorPage />} />
    <Route path="/admin/events/:eventId" element={<AdminEventEditorPage />} />
  </Route>
);
