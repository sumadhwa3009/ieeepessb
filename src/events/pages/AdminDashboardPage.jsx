import { Link } from "react-router-dom";
import { CalendarCog } from "lucide-react";
import AdminGuard from "../components/AdminGuard.jsx";
import AdminHero from "../components/AdminHero.jsx";
import commonStyles from "../styles/Common.module.css";
import styles from "../styles/Admin.module.css";

function Dashboard() {
  return <div className={styles.dashboardContent}>
      <section className={`${commonStyles.card} ${styles.dashboardCard}`} aria-labelledby="event-management-title">
        <CalendarCog size={28} color="var(--primary-color)" aria-hidden="true" />
        <h2 id="event-management-title" className={`${commonStyles.cardTitle} ${styles.dashboardTitle}`}>Event Management</h2>
        <p className={`${commonStyles.cardSubtle} ${styles.dashboardDescription}`}>Create events, configure registration forms, and manage participant registrations.</p>
        <Link to="/admin/events" className={commonStyles.btn}>Manage events</Link>
      </section>
    </div>;
}

export default function AdminDashboardPage() {
  return <><AdminHero title="Administration Dashboard" subtitle="Manage PES website services from one place." /><AdminGuard><Dashboard /></AdminGuard></>;
}
