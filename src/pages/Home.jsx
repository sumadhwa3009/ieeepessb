import React, { useEffect, useState } from "react";
import styles from "../styles/Home.module.css";
import { Link } from "react-router-dom";

export default function Home() {
  const [scrollUp, setScrollUp] = useState(false);
  let lastScroll = 0;

  useEffect(() => {

    document.title =
      "IEEE PES BMSIT&M";

  }, []);

  useEffect(() => {
    const handleScroll = () => {
      const currentScroll = window.scrollY;

      if (currentScroll < lastScroll) {
        setScrollUp(true);
      } else {
        setScrollUp(false);
      }

      lastScroll = currentScroll;
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div>
      {/* Hero Section */}
      <section
        className={`${styles.hero} ${scrollUp ? styles["scroll-up"] : ""}`}
      >
        <img src="../../images/ieee-pes-logo.png" alt="pes_logo" />

        <h1>
          IEEE POWER & ENERGY SOCIETY <br />
        </h1>

        <p>
          Powering innovation. Energizing the future. <br />
          A community where technology meets sustainability, enabling students
          to learn, lead, and build impactful energy solutions.
        </p>

        <a href="#highlights" className="btn btn-outline">
          Explore More
        </a>
      </section>

      {/* Highlights Section */}
      <section id="highlights" className={styles.highlights}>
        <div className={`card glass ${styles.card}`}>
          <h3>About the Chapter</h3>
          <p>
            A dynamic student community driving innovation in power systems,
            renewable energy, and sustainable technologies through learning and
            hands-on experience.
          </p>
          <Link to="/about" className="btn btn-outline">
            Explore More
          </Link>
        </div>

        <div className={`card glass ${styles.card}`}>
          <h3>Membership</h3>
          <p>
            Join a global network of engineers, researchers, and innovators
            working together to solve real-world energy challenges.
          </p>
          <Link to="/team" className="btn btn-outline">
            Meet the Team
          </Link>
        </div>

        <div className={`card glass ${styles.card}`}>
          <h3>Collaborate</h3>
          <p>
            Partner with us for workshops, projects, and technical events that
            create meaningful impact in the power and energy domain.
          </p>
          <Link to="/contact" className="btn btn-outline">
            Contact Now
          </Link>
        </div>
      </section>

      {/* NEW: Focus Areas Section (same card style, no UI break) */}
      <section className={styles.highlights}>
        <div className={`card glass ${styles.card}`}>
          <h3>Smart Grids</h3>
          <p>
            Exploring intelligent power systems that improve efficiency,
            reliability, and energy management.
          </p>
        </div>

        <div className={`card glass ${styles.card}`}>
          <h3>Renewable Energy</h3>
          <p>
            Promoting solar, wind, and sustainable energy solutions for a greener
            future.
          </p>
        </div>

        <div className={`card glass ${styles.card}`}>
          <h3>Electric Mobility</h3>
          <p>
            Driving innovation in EV technology, charging infrastructure, and
            energy optimization.
          </p>
        </div>
      </section>

      {/* Why Join Section */}
      <section className={styles.whyJoin}>
        <h2>Why Join IEEE PES?</h2>

        <p>
          Unlock opportunities to innovate, collaborate, and grow in one of the
          most impactful engineering domains shaping the future of the world.
        </p>

        <div className={styles.reasonsGrid}>
          <div className="card glass">
            <h4>Global Network</h4>
            <br />
            <p>
              Connect with professionals and students across 160+ countries and
              expand your global exposure.
            </p>
          </div>

          <div className="card glass">
            <h4>Technical Excellence</h4>
            <br />
            <p>
              Gain access to IEEE resources, conferences, and cutting-edge
              research in power and energy systems.
            </p>
          </div>

          <div className="card glass">
            <h4>Real-World Impact</h4>
            <br />
            <p>
              Work on innovative projects and initiatives that contribute to
              sustainable energy solutions.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}