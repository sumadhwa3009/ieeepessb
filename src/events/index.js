/** Public surface of the Event Registration module. */
export { eventRoutes, EventModuleLayout } from "./routes.jsx";
export { EventAuthProvider, useEventAuth } from "./hooks/AuthContext.jsx";
export { setMemberProfileProvider, directoryProvider } from "./services/memberProfileService.js";
export { default as EventCard } from "./components/EventCard.jsx";
export { listPublicEvents } from "./services/eventService.js";
export { paths as eventPaths } from "./config.js";
