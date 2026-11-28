import { useEffect, useState } from "react";
import styles from "../styles/About.module.css";

export default function About() {
  useEffect(() => {

    document.title =
      "About | IEEE PES BMSIT&M";

  }, []);

  return (
    <main>
      {/* Hero Section */}
      <section className="hero small-hero">
        <h1>About IEEE PES Student Branch</h1>
        <p>
          Powering innovation and shaping the future of energy through
          technology, collaboration, and leadership.
        </p>
      </section>

      {/* About Content */}
      <section className={`${styles.section} ${styles["two-column"]}`}>
        <div className={styles["text-block"]}>
          <h2 className={styles["section-title"]}>Who We Are</h2>

          <p>
            The IEEE Power & Energy Society (PES) Student Branch Chapter at
            BMSIT&M is a vibrant community of students driven by a shared passion
            for advancing power and energy technologies.
          </p>

          <p>
            We focus on bridging the gap between academic learning and real-world
            applications by engaging students in innovative projects, technical
            events, and collaborative initiatives in domains such as smart grids,
            renewable energy, electric vehicles, and power electronics.
          </p>

          <p>
            Through continuous learning, industry interaction, and global IEEE
            connectivity, we empower students to become skilled engineers,
            responsible innovators, and future leaders in the energy sector.
          </p>
        </div>

        <div className={styles["image-block"]}>
          <img src="images\homepage-icon-join.png" alt="IEEE PES Students" />
        </div>
      </section>

      {/* NEW: What We Do Section (same styling, no UI change) */}
      <section className={styles.section}>
        <h2 className={styles["section-title"]}>What We Do</h2>

        <p className={styles["text-muted"]} style={{ textAlign: "center", maxWidth: "800px", margin: "auto" }}>
          Our chapter actively engages students through a wide range of
          technical, professional, and collaborative activities designed to
          enhance knowledge, skills, and innovation in the power and energy
          domain.
        </p>

        <div className={styles["card-grid"]}>
          <div className={styles["glass-card"]}>
            <h3>Technical Events</h3>
            <p className={styles["text-muted"]}>
              Organizing workshops, seminars, and expert talks on emerging
              technologies in power and energy systems.
            </p>
          </div>

          <div className={styles["glass-card"]}>
            <h3>Projects & Innovation</h3>
            <p className={styles["text-muted"]}>
              Encouraging students to work on real-world projects that address
              current challenges in sustainable energy.
            </p>
          </div>

          <div className={styles["glass-card"]}>
            <h3>Industry Interaction</h3>
            <p className={styles["text-muted"]}>
              Connecting students with industry professionals through sessions,
              collaborations, and networking opportunities.
            </p>
          </div>
        </div>
      </section>

      {/* Mission, Vision, Values */}
      <section className={styles.section}>
        <h2 className={styles["section-title"]}>Our Core Values</h2>

        <div className={styles["card-grid"]}>
          <div className={styles["glass-card"]}>
            <h3>Mission</h3>
            <p className={styles["text-muted"]}>
              To empower students with knowledge, skills, and opportunities in
              power and energy engineering, fostering innovation and technical
              excellence for the betterment of society.
            </p>
          </div>

          <div className={styles["glass-card"]}>
            <h3>Vision</h3>
            <p className={styles["text-muted"]}>
              To be a leading student community that drives technological
              advancement and contributes to sustainable and efficient energy
              solutions on a global scale.
            </p>
          </div>

          <div className={styles["glass-card"]}>
            <h3>Values</h3>
            <p className={styles["text-muted"]}>
              Innovation, Sustainability, Collaboration, Integrity, and
              Professional Excellence form the foundation of all our initiatives
              and activities.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}