import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import styles
    from "../styles/PowerPulseLanding.module.css";


export default function PowerPulseLanding() {

    useEffect(() => {

        document.title =
            "Power Pulse | IEEE PES SBC BMSIT&M";

    }, []);
    
    return (
        <main>

            {/* HERO */}
            <section className="hero small-hero">

                <div className="hero-content">

                    <h1>Power Pulse</h1>

                    <p>
                        Weekly Technical Quiz Challenge
                    </p>

                    {/* <div className={styles.heroButtons}>

            <Link
              to="/powerpulse/play"
              className={styles.primaryBtn}
            >
              Start Playing
            </Link>

            <a
              href="#about-powerpulse"
              className={styles.secondaryBtn}
            >
              Learn More
            </a>

          </div>*/}

                </div>

            </section>

            {/* ABOUT */}
            <section
                id="about-powerpulse"
                className={styles.section}
            >

                <div className={styles.sectionHeader}>

                    <h2>What is Power Pulse?</h2>

                    <p>
                        A weekly technical engagement initiative by IEEE PES BMSIT&M
                        designed to promote consistent learning,
                        curiosity and healthy competition.
                    </p>

                </div>

                <div className={styles.infoCard}>

                    <div className={styles.infoCardText}>

                        <p>
                            Every week, participants attempt carefully curated
                            technical questions related to power systems,
                            sustainability, innovation, energy and engineering concepts.

                            Participants earn points, build streaks and climb
                            the leaderboard through consistent participation.
                        </p>

                    </div>

                    <div className={styles.infoCardImage}>

                        <img
                            src="/images/powerpulseintrowebpic.png"
                            alt="power_pulse_intro"
                        />

                    </div>

                </div>

            </section>

            {/* HOW IT WORKS */}
            <section className={styles.section}>

                <div className={styles.sectionHeader}>

                    <h2>How It Works</h2>

                </div>

                <div className={styles.stepsGrid}>

                    <div className={styles.stepCard}>
                        <span>1</span>
                        <h3>Quiz Releases</h3>
                        <p>
                            New technical quiz released every week.
                        </p>
                    </div>

                    <div className={styles.stepCard}>
                        <span>2</span>
                        <h3>Attempt Quiz</h3>
                        <p>
                            Answer all weekly questions carefully.
                        </p>
                    </div>

                    <div className={styles.stepCard}>
                        <span>3</span>
                        <h3>Results Published</h3>
                        <p>
                            Scores and explanations are released.
                        </p>
                    </div>

                    <div className={styles.stepCard}>
                        <span>4</span>
                        <h3>Climb Leaderboard</h3>
                        <p>
                            Build streaks and compete with peers.
                        </p>
                    </div>

                </div>

            </section>

            {/* SCORING */}
            <section className={styles.section}>

                <div className={styles.sectionHeader}>

                    <h2>Scoring System</h2>

                </div>

                <div className={styles.scoringGrid}>

                    <div className={styles.scoreCard}>
                        <h3>✅ Correct Answer</h3>
                        <p>+100 Points</p>
                    </div>

                    <div className={styles.scoreCard}>
                        <h3>⚡ Participation</h3>
                        <p>+30 Points</p>
                    </div>

                    <div className={styles.scoreCard}>
                        <h3>🔥 Streak Bonus</h3>
                        <p>Streak × 10</p>
                    </div>

                </div>

            </section>

            {/* FINAL CTA */}
            <section className={styles.ctaSection}>

                <h2>
                    Ready to test your knowledge?
                </h2>

                <p>
                    Participate in this week’s Power Pulse challenge.
                </p>

                <Link
                    to="/powerpulse/play"
                    className="btn btn-outline"
                >
                    Start This Week’s Quiz
                </Link>

            </section>

        </main>
    );
}