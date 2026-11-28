import {
    collection,
    getDocs,
} from "firebase/firestore";

import { db }
    from "../../firebase";
import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { LogOut }
    from "lucide-react";

import QuizPage from "./QuizPage";
import ParticipantResultSection
    from "../components/ParticipantResultSection";

import LeaderboardSection
    from "../components/LeaderboardSection";
import styles from "../styles/AdminPanel.module.css";
import styles2 from "../styles/ParticipantDashboard.module.css";
import {
    hasUserAttemptedQuiz,
    getActiveQuiz,
    getLatestQuiz,
} from "../services/dashboardService";
import {
    getUserByUSN,
} from "../services/userService";
import {
    getLeaderboard,
} from "../services/leaderboardService";

export default function ParticipantDashboard({
    user,
    onSubmitQuiz,
}) {
    if (!user) {
        return null;
    }

    const [loading, setLoading] =
        useState(false);

    const [activeSection, setActiveSection] =
        useState(null);

    const [quizAttempted, setQuizAttempted] =
        useState(false);

    const [activeQuiz, setActiveQuiz] =
        useState(null);
    const [latestQuiz, setLatestQuiz] =
        useState(null);

    const [showQuizModal, setShowQuizModal] =
        useState(false);

    const [liveUser, setLiveUser] =
        useState(user);

    const [quizzesAttempted, setQuizzesAttempted] = useState(0);
    const [leaderboardRank, setLeaderboardRank] = useState("N/A");
    const [leaderboard, setLeaderboard] = useState([]);

    useEffect(() => {

        document.title =
            "Power Pulse | IEEE PES BMSIT&M";

    }, []);

    useEffect(() => {

        const initialize = async () => {

            if (!user) return;

            try {

                setLoading(true);

                await loadDashboardData();

                await loadLiveUser();

            } finally {

                setLoading(false);
            }
        };

        initialize();

    }, [user]);

    useEffect(() => {

        if (showQuizModal) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "auto";
        }

        return () => {
            document.body.style.overflow = "auto";
        };

    }, [showQuizModal]);
    useEffect(() => {
        if (showQuizModal || activeSection === "results") {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "auto";
        }
        return () => {
            document.body.style.overflow = "auto";
        };
    }, [showQuizModal, activeSection]);

    const [tabWarnings, setTabWarnings] =
        useState(0);

    const [pendingLogout, setPendingLogout] =
        useState(false);

    useEffect(() => {

        if (!showQuizModal) return;

        const handleVisibilityChange = () => {

            // USER LEFT TAB
            if (document.hidden) {

                // FIRST WARNING
                if (tabWarnings === 0) {

                    setTabWarnings(1);

                }

                // SECOND VIOLATION
                else {

                    setPendingLogout(true);
                }
            }

            // USER RETURNED TO TAB
            else {

                // SHOW FIRST WARNING
                if (
                    tabWarnings === 1
                    &&
                    !pendingLogout
                ) {

                    alert(
                        "Warning..! \nTab switching during quiz is not allowed.\nNext violation will log you out."
                    );
                }

                // SECOND VIOLATION
                if (pendingLogout) {

                    alert(
                        "Second tab switch detected.\nYou are being logged out from the quiz."
                    );

                    // CLOSE QUIZ
                    setShowQuizModal(false);

                    // CLEAR SESSION
                    localStorage.removeItem(
                        "powerpulse_user"
                    );

                    // RESET STATES
                    setTabWarnings(0);
                    setPendingLogout(false);

                    // RELOAD
                    window.location.reload();
                }
            }
        };

        document.addEventListener(
            "visibilitychange",
            handleVisibilityChange
        );

        return () => {

            document.removeEventListener(
                "visibilitychange",
                handleVisibilityChange
            );
        };

    }, [
        showQuizModal,
        tabWarnings,
        pendingLogout
    ]);

    useEffect(() => {

        if (!liveUser) return;

        let inactivityTimer;

        const logoutUser = () => {

            alert(
                "Session expired due to inactivity."
            );

            // CLEAR SESSION
            localStorage.removeItem(
                "powerpulse_user"
            );

            // CLOSE QUIZ IF OPEN
            setShowQuizModal(false);

            // RESET STATES
            setLiveUser(null);
            setActiveSection(null);

            // RELOAD PAGE
            window.location.reload();
        };

        const resetTimer = () => {

            clearTimeout(inactivityTimer);

            inactivityTimer = setTimeout(
                logoutUser,
                10 * 60 * 1000 // 10 mins
            );
        };

        // EVENTS
        window.addEventListener(
            "mousemove",
            resetTimer
        );

        window.addEventListener(
            "keydown",
            resetTimer
        );

        window.addEventListener(
            "click",
            resetTimer
        );

        window.addEventListener(
            "scroll",
            resetTimer
        );

        window.addEventListener(
            "touchstart",
            resetTimer
        );

        // INITIAL TIMER
        resetTimer();

        return () => {

            clearTimeout(inactivityTimer);

            window.removeEventListener(
                "mousemove",
                resetTimer
            );

            window.removeEventListener(
                "keydown",
                resetTimer
            );

            window.removeEventListener(
                "click",
                resetTimer
            );

            window.removeEventListener(
                "scroll",
                resetTimer
            );

            window.removeEventListener(
                "touchstart",
                resetTimer
            );
        };

    }, [liveUser]);

    const loadLiveUser = async () => {

        const updatedUser =
            await getUserByUSN(
                user.usn
            );

        if (updatedUser) {

            setLiveUser(updatedUser);
        }
    };

    const refreshDashboard = async () => {
        await loadLiveUser();
        await loadDashboardData();
        const lb =
            await getLeaderboard(
                activeQuiz?.weekId
            );
        setLeaderboard(lb);
    };


    const loadDashboardData = async () => {

        const quiz =
            await getActiveQuiz();

        setActiveQuiz(quiz);

        const latest =
            await getLatestQuiz();

        setLatestQuiz(latest);

        if (quiz) {

            // CHECK ATTEMPT
            const attempted =
                await hasUserAttemptedQuiz(
                    quiz.weekId,
                    user.usn
                );

            setQuizAttempted(attempted);

            // LOAD LEADERBOARD
            const leaderboardData =
                await getLeaderboard(
                    quiz.weekId
                );

            // FIND USER RANK
            const rank =
                leaderboardData.findIndex(
                    (item) =>
                        item.usn?.toUpperCase() ===
                        user.usn?.toUpperCase()
                );

            setLeaderboardRank(
                rank >= 0
                    ? `#${rank + 1}`
                    : "N/A"
            );
        }

        // LOAD ATTEMPT COUNT
        const attemptsSnapshot =
            await getDocs(
                collection(db, "attempts")
            );

        let count = 0;

        attemptsSnapshot.forEach((doc) => {

            const data = doc.data();

            if (
                data.usn?.toUpperCase() ===
                user.usn?.toUpperCase()
            ) {
                count++;
            }
        });

        setQuizzesAttempted(count);
    };

    return (
        <section className={styles.container}>

            {/* USER WELCOME */}


            <div className={styles.dashboardHeader}>

                <div>

                    <h2 className={`${styles.title} ${styles2.title}`}>
                        Welcome back,
                        {" "}
                        {liveUser?.name}
                    </h2>

                    <p className={styles.dashboardSubtitle}>
                        Attempt pulse, track streaks
                        and climb the leaderboard.
                    </p>

                </div>

                {/* LOGOUT */}
                <button
                    className={styles.logoutButton}

                    onClick={() => {

                        localStorage.removeItem(
                            "powerpulse_user"
                        );

                        window.location.reload();
                    }}
                >
                    <LogOut size={18} />
                </button>

            </div>

            <h2 className={styles.sectionTitle}>
                Your Stats
            </h2>

            <div className={styles.statsGrid}>

                <div className={styles.statCard}>
                    <h3>Total Score</h3>
                    <p>{liveUser?.totalScore || 0}</p>
                </div>

                <div className={styles.statCard}>
                    <h3>Current Streak</h3>
                    <p>{liveUser?.streak || 0}</p>
                </div>

                <div className={styles.statCard}>
                    <h3>Pulses Attempted</h3>
                    <p>{quizzesAttempted}</p>
                </div>

                <div className={styles.statCard}>
                    <h3>Leaderboard Rank</h3>
                    <p>{leaderboardRank}</p>
                </div>

            </div>


            <h2 className={styles.sectionTitle}>
                Quick Actions
            </h2>

            <div className={styles.actionsGrid}>

                {/* ATTEMPT QUIZ */}
                <div
                    className={`
                        ${styles.actionCard}

                        ${(
                            quizAttempted
                            ||
                            activeQuiz?.isResultPublished
                        )
                            ? styles2.disabledCard
                            : ""
                        }
                    `}

                    onClick={() => {

                        // 🔒 LOCK AFTER RESULTS
                        if (
                            activeQuiz?.isResultPublished
                        ) {

                            return;
                        }

                        // ✅ ALLOW IF NOT ATTEMPTED
                        if (!quizAttempted) {

                            setLoading(true);

                            setTimeout(() => {

                                setActiveSection("quiz");
                                setShowQuizModal(true);

                                setLoading(false);

                            }, 300);
                        }
                    }}
                >

                    <h3>

                        {activeQuiz?.isResultPublished
                            ? "🔒 Pulse Closed"

                            : quizAttempted
                                ? "✅ Pulse Attempted"

                                : "🎯 Attempt Pulse"}

                    </h3>

                    <p>

                        {activeQuiz?.isResultPublished

                            ? "Results have been published for this week's pulse."

                            : quizAttempted

                                ? "You have already attempted this week's pulse."

                                : "Participate in this week's Power Pulse challenge."}

                    </p>

                </div>

                {/* VIEW RESULTS CARD */}
                <div
                    className={styles.actionCard}
                    onClick={async () => {

                        if (!latestQuiz?.isResultPublished) {

                            alert(
                                "Results are not published yet."
                            );

                            return;
                        }

                        try {

                            setLoading(true);

                            await refreshDashboard();

                            setActiveSection("results");

                            setTimeout(() => {

                                window.scrollTo({
                                    top: document.body.scrollHeight,
                                    behavior: "smooth"
                                });

                            }, 100);

                        } finally {

                            setLoading(false);
                        }
                    }}
                >
                    <h3>📊 View Results</h3>
                    <p>
                        {latestQuiz?.isResultPublished
                            ? "Check explanations and performance."
                            : "Results will be available after publishing."}
                    </p>
                </div>

                {/* LEADERBOARD */}
                {/*<div
                    className={styles.actionCard}
                    onClick={async () => {

                        await refreshDashboard();

                        setActiveSection(
                            "leaderboard"
                        );
                    }}
                >*/}
                <div
                    className={`${styles.actionCard} ${styles.disabledCard}`}
                    onClick={() =>
                        alert(`You are at position ${leaderboardRank} on the leaderboard.`)
                    }
                >
                    <h3>🏆 Leaderboard</h3>
                    <p>
                        See where you stand among
                        other participants.
                    </p>
                </div>

            </div>

            {/* QUIZ MODAL */}
            {showQuizModal &&
                createPortal(
                    <div className={styles2.quizModalOverlay}>

                        <div className={styles2.quizModalContainer}>

                            {/* HEADER */}
                            <div className={styles2.quizModalHeader}>

                                <div className={styles2.quizModalTitle}>
                                    <h3>Power Pulse</h3>
                                    <p>
                                        Focus carefully and answer all questions.
                                    </p>
                                </div>

                                <button
                                    className={styles2.closeModalBtn}
                                    onClick={() => {
                                        setShowQuizModal(false);
                                        setTabWarnings(0);
                                    }}
                                >
                                    ×
                                </button>

                            </div>

                            {/* QUIZ */}
                            <div
                                className={`${styles2.quizModalBody} ${styles2.quizProtected}`}
                                onContextMenu={(e) => e.preventDefault()}
                            >

                                <QuizPage
                                    user={user}
                                    onSubmitQuiz={onSubmitQuiz}
                                />

                            </div>

                        </div>

                    </div>,
                    document.body
                )}

            {/* RESULTS 
            {activeSection === "results" && latestQuiz && (
                <div className={styles.sectionCard}>
                    <ParticipantResultSection
                        user={user}
                        weekId={latestQuiz.weekId || latestQuiz.id}
                    />
                </div>
            )}*/}
            {/* RESULTS MODAL POPUP */}
            {activeSection === "results" && latestQuiz && createPortal(
                <div className={styles2.quizModalOverlay}>
                    <div className={styles2.quizModalContainer}>

                        {/* MODAL CLOSE HEADER */}
                        <div className={styles2.quizModalHeader}>
                            <div className={styles2.quizModalTitle}>
                                <h3>Performance Deep-Dive</h3>
                                <p>Review your answers and detailed metrics.</p>
                            </div>
                            <button
                                className={styles2.closeModalBtn}
                                onClick={() => setActiveSection(null)} // Closes modal cleanly
                            >
                                ×
                            </button>
                        </div>

                        {/* RESULTS CONTENT BODY */}
                        <div className={styles2.quizModalBody} style={{ overflowY: 'auto', padding: '20px' }}>
                            <ParticipantResultSection
                                user={user}
                                // Prioritize the direct Firestore Document ID string over the internal data field property
                                weekId={latestQuiz.id || latestQuiz.weekId}

                            />
                        </div>

                    </div>
                </div>,
                document.body
            )}

            {/* GLOBAL LOADER */}
            {
                loading && createPortal(
                    <div className={styles2.loaderOverlay}>
                        <div className={styles2.loaderCard}>
                            <div className={styles2.loaderSpinner}></div>
                            <p>
                                Loading Power Pulse...
                            </p>
                        </div>
                    </div>,
                    document.body
                )
            }

            {/* LEADERBOARD */}
            {activeSection === "leaderboard" && (
                <div className={styles.sectionCard}>
                    <LeaderboardSection />
                </div>
            )}
        </section>
    );
}