import { Routes, Route, BrowserRouter } from "react-router-dom";
import ScrollToTop from "./components/ScrollToTop.js";
import Layout from "./components/Layout.jsx";
import Home from "./pages/Home.jsx";
import About from "./pages/About.jsx";
import Events from "./pages/Events.jsx";
import Team from "./pages/Team.jsx";
import Contact from "./pages/Contact.jsx";
import NotFound from "./pages/NotFound.jsx";
import MemberRegistration from "./pages/MemberRegistration.jsx";
import Gallery from "./pages/Gallery";
import PowerPulseHome from "./powerpulse/pages/PowerPulseHome.jsx";
import ResultsDashboard from "./powerpulse/pages/ResultsDashboard.jsx";
import AdminPanel from "./powerpulse/pages/AdminPanel.jsx";
import PowerPulseLanding
  from "./powerpulse/pages/PowerPulseLanding.jsx";
import { eventRoutes } from "./events";

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/events" element={<Events />} />
          <Route path="/gallery" element={<Gallery />} />
          <Route path="/team" element={<Team />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/member-registration" element={<MemberRegistration />} />
          {eventRoutes}
          <Route path="/powerpulse" element={<PowerPulseLanding />} />

          <Route
            path="/powerpulse/play"
            element={<PowerPulseHome />}
          />

          <Route
            path="/powerpulse-results"
            element={<ResultsDashboard />}
          />
          <Route path="/powerpulse-admin" element={<AdminPanel />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </>
  );
}
