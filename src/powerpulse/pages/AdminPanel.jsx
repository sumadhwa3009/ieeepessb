import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
    loginAdmin,
    logoutAdmin,
} from "../services/adminAuthService";
import styles from "../styles/AdminPanel.module.css";
import { LogOut, Users, CheckCircle, Trophy, Eye } from "lucide-react";

import {
    createQuiz,
    publishResults,
    activateQuiz,
    getAllQuizzes,
    unpublishResults,
    deleteQuiz,
} from "../services/adminService";

import { publishQuizResults } from "../services/resultService";
import { getLeaderboard } from "../services/leaderboardService.js";

// Firestore bindings to grab Users and Attempts directly
import { collection, getDocs } from "firebase/firestore";
import { db } from "../../firebase";

import LeaderboardCard from "../components/LeaderboardCard.jsx";
import ReactMarkdown from "react-markdown";

export default function AdminPanel() {
    // Admin Access States
    const [adminUser, setAdminUser] = useState(null);
    const [loading, setLoading] = useState(false);

    // Quiz & Analytics State Containers
    const [weekId, setWeekId] = useState("");
    const [title, setTitle] = useState("");
    const [quizList, setQuizList] = useState([]);
    const [leaderboard, setLeaderboard] = useState([]);
    const [registeredUsers, setRegisteredUsers] = useState([]);
    const [groupedAttempts, setGroupedAttempts] = useState({});

    // Modal Toggles
    const [selectedQuiz, setSelectedQuiz] = useState(null);
    const [showQuizPreview, setShowQuizPreview] = useState(false);
    const [showLeaderboardModal, setShowLeaderboardModal] = useState(false);
    const [activeAdminTab, setActiveAdminTab] = useState("quizzes"); // "quizzes" | "users" | "attempts"
    const [expandedWeek, setExpandedWeek] = useState(null);

    // Question Creator Initial Matrix
    const [questions, setQuestions] = useState([
        {
            question: "",
            options: ["", "", "", ""],
            correctAnswer: "",
            explanation: "",
        },
    ]);

    useEffect(() => {
        const savedAdmin = localStorage.getItem("powerpulse_admin");
        if (savedAdmin) {
            setAdminUser(JSON.parse(savedAdmin));
        }
    }, []);

    useEffect(() => {
        const initialize = async () => {
            if (!adminUser) return;
            try {
                setLoading(true);
                await loadQuizzes();
                await fetchSystemUsersAndAttempts();
            } catch (err) {
                console.error("Initialization error:", err);
            } finally {
                setLoading(false);
            }
        };
        initialize();
    }, [adminUser]);

    // Manage Body Scroll Traps Across Modals Uniformly
    useEffect(() => {
        if (showQuizPreview || showLeaderboardModal) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "unset";
        }
        return () => { document.body.style.overflow = "unset"; };
    }, [showQuizPreview, showLeaderboardModal]);

    const loadQuizzes = async () => {
        const data = await getAllQuizzes();
        data.sort((a, b) => b.weekId.localeCompare(a.weekId));
        setQuizList(data);

        const lb = await getLeaderboard();
        setLeaderboard(lb);
    };

    // Fetch and map raw database snapshot matrices
    const fetchSystemUsersAndAttempts = async () => {
        try {
            // 1. Fetch Registered Users
            const usersSnapshot = await getDocs(collection(db, "users"));
            const usersList = [];
            usersSnapshot.forEach((doc) => {
                usersList.push({ id: doc.id, ...doc.data() });
            });
            // Sort users alphabetically by name
            usersList.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
            setRegisteredUsers(usersList);

            // 2. Fetch Attempts and Group by Week ID
            const attemptsSnapshot = await getDocs(collection(db, "attempts"));
            const groups = {};
            attemptsSnapshot.forEach((doc) => {
                const data = doc.data();
                const wId = data.weekId || "Unknown Week";
                if (!groups[wId]) {
                    groups[wId] = [];
                }
                groups[wId].push({ id: doc.id, ...data });
            });
            setGroupedAttempts(groups);
        } catch (error) {
            console.error("Error fetching repository documents:", error);
        }
    };

    const withLoader = async (callback) => {
        try {
            setLoading(true);
            await callback();
        } finally {
            setLoading(false);
        }
    };

    const addQuestion = () => {
        setQuestions([
            ...questions,
            { question: "", options: ["", "", "", ""], correctAnswer: "", explanation: "" },
        ]);
    };

    const handleCreateQuiz = async () => {
        try {
            if (!weekId || !title) {
                alert("Enter Week ID and Title");
                return;
            }
            for (let q of questions) {
                if (!q.question || q.options.some((opt) => !opt) || !q.correctAnswer || !q.explanation) {
                    alert("Fill all question fields!");
                    return;
                }
            }

            // DUPLICATE CHECK
            const duplicateQuiz =
                quizList.find(
                    quiz =>
                        quiz.weekId?.toUpperCase() ===
                        weekId.toUpperCase()
                        ||
                        quiz.title?.trim().toLowerCase() ===
                        title.trim().toLowerCase()
                );

            if (duplicateQuiz) {
                alert(
                    "Quiz already exists with same Week ID or Title."
                );
                return;
            }

            //CONFIRMATION
            const confirmed =
                window.confirm(
                    `Create quiz "${title}" for ${weekId}?`
                );

            if (!confirmed) {
                return;
            }

            const formattedQuestions = questions.map((q, i) => ({ id: i + 1, ...q }));

            await withLoader(async () => {
                await createQuiz({ weekId, title, questions: formattedQuestions });
                await loadQuizzes();
            });

            alert(`Quiz ${weekId} created successfully`);
            setWeekId("");
            setTitle("");
            setQuestions([{ question: "", options: ["", "", "", ""], correctAnswer: "", explanation: "" }]);
        } catch (err) {
            console.error(err);
            alert("Failed to create quiz");
        }
    };

    if (!adminUser) {
        return (
            <main>
                <section className="hero small-hero">
                    <div className="hero-content">
                        <h1>Admin Panel</h1>
                        <p>Secure access for Power Pulse management</p>
                    </div>
                </section>
                <section className={styles.section}>
                    <div className={styles.loginCard}>
                        <h2>Admin Access</h2>
                        <button
                            className={`${styles.button} ${styles.primary} ${styles.googleLoginButton}`}
                            onClick={async () => {
                                try {
                                    setLoading(true);
                                    const user = await loginAdmin();
                                    setAdminUser(user);
                                } catch (error) {
                                    alert(error.message);
                                } finally {
                                    setLoading(false);
                                }
                            }}
                        >
                            Sign in with Google
                        </button>
                    </div>
                </section>
                {loading && (
                    <div className={styles.loaderOverlay}>
                        <div className={styles.loaderCard}>
                            <div className={styles.loaderSpinner}></div>
                            <p>Signing in...</p>
                        </div>
                    </div>
                )}
            </main>
        );
    }

    return (
        <main>
            <section className="hero small-hero">
                <div className="hero-content">
                    <h1>Admin Panel</h1>
                    <p>Manage weekly quizzes, results, and leaderboard</p>
                </div>
            </section>

            <section className={styles.container}>
                {/* ADMIN PROFILE CARD */}
                <div className={styles.adminProfileCard}>
                    <img src={adminUser?.photoURL} alt="Admin" className={styles.adminAvatar} />
                    <div className={styles.adminInfo}>
                        <h3 className={styles.adminName}>{adminUser?.displayName || "Admin"}</h3>
                        <p className={styles.adminEmail}>{adminUser?.email}</p>
                        <span className={styles.adminBadge}>Power Pulse Administrator</span>
                    </div>
                    <button
                        className={styles.logoutButton}
                        onClick={async () => {
                            await withLoader(async () => {
                                await logoutAdmin();
                                setAdminUser(null);
                            });
                        }}
                    >
                        <LogOut size={18} />
                        <span>Logout</span>
                    </button>
                </div>

                {/* MANAGEMENT NAV TABS */}
                <div className={styles.adminTabsContainer}>
                    <button
                        className={`${styles.tabBtn} ${activeAdminTab === "quizzes" ? styles.activeTab : ""}`}
                        onClick={() => setActiveAdminTab("quizzes")}
                    >
                        Quiz Master
                    </button>
                    <button
                        className={`${styles.tabBtn} ${activeAdminTab === "users" ? styles.activeTab : ""}`}
                        onClick={() => setActiveAdminTab("users")}
                    >
                        Users Directory ({registeredUsers.length})
                    </button>
                    <button
                        className={`${styles.tabBtn} ${activeAdminTab === "attempts" ? styles.activeTab : ""}`}
                        onClick={() => setActiveAdminTab("attempts")}
                    >
                        Submission Logs
                    </button>
                </div>

                {/* TAB 1: QUIZ MANAGEMENT MODULE */}
                {activeAdminTab === "quizzes" && (
                    <div className={styles.quizManagementGrid}>
                        <div className={styles.formCard}>
                            <div className={styles.dashboardHeader}>
                                <div>
                                    <h2 className={styles.sectionTitle}>Quiz Management</h2>
                                    <p className={styles.dashboardSubtitle}>Create quizzes and deploy challenges.</p>
                                </div>
                            </div>

                            <div className={styles.statsGrid}>
                                <div className={styles.statCard}>
                                    <h3>Total Quizzes</h3>
                                    <p>{quizList.length}</p>
                                </div>
                                <div className={styles.statCard}>
                                    <h3>Active Quiz</h3>
                                    <p>{quizList.find(q => q.isActive)?.weekId || "--"}</p>
                                </div>
                                <div className={styles.statCard}>
                                    <h3>Published</h3>
                                    <p>{quizList.filter(q => q.isResultPublished).length}</p>
                                </div>
                            </div>

                            <div className={styles.sectionHeader}>
                                <h3>Create Weekly Quiz</h3>
                            </div>

                            <input
                                placeholder="Week ID (e.g. 2026-W19)"
                                value={weekId}
                                className={styles.input}
                                onChange={(e) => setWeekId(e.target.value.toUpperCase())}
                            />

                            <input
                                placeholder="Quiz Title"
                                value={title}
                                className={styles.input}
                                onChange={(e) => setTitle(e.target.value)}
                            />

                            {questions.map((q, index) => (
                                <div key={index} className={styles.questionCard} style={{ padding: '16px', marginBottom: '14px' }}>
                                    <h3 style={{ marginTop: 0 }}>Question {index + 1}</h3>
                                    <input
                                        placeholder="Enter Question"
                                        value={q.question}
                                        className={styles.input}
                                        onChange={(e) => {
                                            const updated = [...questions];
                                            updated[index].question = e.target.value;
                                            setQuestions(updated);
                                        }}
                                    />
                                    {q.options.map((opt, i) => (
                                        <input
                                            key={i}
                                            placeholder={`Option ${i + 1}`}
                                            value={opt}
                                            className={styles.input}
                                            onChange={(e) => {
                                                const updated = [...questions];
                                                updated[index].options[i] = e.target.value;
                                                setQuestions(updated);
                                            }}
                                        />
                                    ))}
                                    <select
                                        className={styles.input}
                                        value={q.correctAnswer}
                                        onChange={(e) => {
                                            const updated = [...questions];
                                            updated[index].correctAnswer = e.target.value;
                                            setQuestions(updated);
                                        }}
                                    >
                                        <option value="">Select Correct Answer</option>
                                        {q.options.map((option, i) => (
                                            option.trim() !== "" && (
                                                <option key={i} value={option}>Option {i + 1} - {option}</option>
                                            )
                                        ))}
                                    </select>
                                    <input
                                        placeholder="Explanation"
                                        value={q.explanation}
                                        className={styles.input}
                                        onChange={(e) => {
                                            const updated = [...questions];
                                            updated[index].explanation = e.target.value;
                                            setQuestions(updated);
                                        }}
                                    />
                                </div>
                            ))}

                            <button onClick={addQuestion} className={`${styles.button} ${styles.primary}`}>
                                Add Question
                            </button>
                            <button onClick={handleCreateQuiz} className={`${styles.button} ${styles.primary}`}>
                                Create Quiz
                            </button>
                        </div>

                        {/* RIGHT HAND CONTENT CARDS */}
                        <div className={styles.quizList}>
                            <div className={styles.actionCard} onClick={() => setShowLeaderboardModal(true)}>
                                <h3>🏆 View Live Leaderboard</h3>
                                <p>Click to open current rankings and scoreboards globally across all tracks.</p>
                            </div>

                            <div className={styles.sectionHeader} style={{ marginTop: '2rem' }}>
                                <h2>Manage Quizzes</h2>
                                <p>Toggle quiz lifecycles or adjust live database payloads.</p>
                            </div>

                            {quizList.map((quiz) => (
                                <div key={quiz.weekId} className={styles.quizItem} onClick={() => { setSelectedQuiz(quiz); setShowQuizPreview(true); }}>
                                    <h3>{quiz.title}</h3>
                                    <p>Week: {quiz.weekId}</p>
                                    <p>Status: {quiz.isActive ? "🟢 Active" : "⚪ Inactive"}</p>
                                    <p>Results: {quiz.isResultPublished ? "📢 Published" : "⏳ Not Published"}</p>

                                    <div className={styles.controlButtons}>
                                        <button
                                            onClick={async (e) => {
                                                e.stopPropagation();
                                                await withLoader(async () => {
                                                    await activateQuiz(quiz.weekId);
                                                    await loadQuizzes();
                                                });
                                            }}
                                            className={`${styles.button} ${styles.success}`}
                                        >
                                            Activate
                                        </button>
                                        <button
                                            onClick={async (e) => {
                                                e.stopPropagation();
                                                await withLoader(async () => {
                                                    await publishQuizResults(quiz.weekId);
                                                    await loadQuizzes();
                                                });
                                            }}
                                            className={`${styles.button} ${styles.warning}`}
                                        >
                                            Publish
                                        </button>
                                        <button
                                            onClick={async (e) => {
                                                e.stopPropagation();
                                                await withLoader(async () => {
                                                    await unpublishResults(quiz.weekId);
                                                    await loadQuizzes();
                                                });
                                            }}
                                            className={`${styles.button} ${styles.danger}`}
                                        >
                                            Unpublish
                                        </button>
                                        <button
                                            onClick={async (e) => {
                                                e.stopPropagation();
                                                if (!window.confirm(`Delete ${quiz.weekId}?`)) return;
                                                await withLoader(async () => {
                                                    await deleteQuiz(quiz.weekId);
                                                    await loadQuizzes();
                                                });
                                            }}
                                            className={`${styles.button} ${styles.danger}`}
                                        >
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* TAB 2: SYSTEM REGISTERED USERS */}
                {activeAdminTab === "users" && (
                    <div className={styles.sectionCard}>
                        <h2>PowerPulse Registered Core Users</h2>
                        <p className={styles.dashboardSubtitle}>Master registry tracking individual engagement metrics.</p>

                        <div className={styles.adminDataGridTable}>
                            {registeredUsers.length === 0 ? (
                                <p className={styles.emptyGridText}>No users found in core document path.</p>
                            ) : (
                                registeredUsers.map((u, operationalIndex) => (
                                    <div key={u.id || operationalIndex} className={styles.dataLogStrip}>
                                        <div className={styles.dataLogMetaBlock}>
                                            <div className={styles.userIconBadge}><Users size={16} /></div>
                                            <div>
                                                <h4>{u.name || "Anonymous User"}</h4>
                                                <p>{u.email || "Missing Email Route"}</p>
                                            </div>
                                        </div>
                                        <div className={styles.dataLogMetricsBadgeRow}>
                                            <span>USN: <strong>{u.usn || "N/A"}</strong></span>
                                            <span>🔥 Streak: <strong>{u.streak ?? 0}</strong></span>
                                            <span>🏆 Total Points: <strong style={{ color: '#fbbf24' }}>{u.totalScore ?? 0}</strong></span>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                )}

                {/* TAB 3: PARTICIPANT LOGS BY WEEK */}
                {activeAdminTab === "attempts" && (
                    <div className={styles.sectionCard}>
                        <h2>Weekly Quiz Submission Records</h2>
                        <p className={styles.dashboardSubtitle}>Review exam sheets sorted by challenge milestones.</p>

                        <div className={styles.accordionContainer}>
                            {Object.keys(groupedAttempts).length === 0 ? (
                                <p className={styles.emptyGridText}>No quiz participation metrics identified.</p>
                            ) : (
                                Object.keys(groupedAttempts).sort((a, b) => b.localeCompare(a)).map((weekKey) => (
                                    <div key={weekKey} className={styles.accordionSegment}>
                                        <div
                                            className={styles.accordionTriggerHeader}
                                            onClick={() => setExpandedWeek(expandedWeek === weekKey ? null : weekKey)}
                                        >
                                            <h3>{weekKey} Module Records</h3>
                                            <span>{groupedAttempts[weekKey].length} Submissions ({expandedWeek === weekKey ? "Collapse" : "Expand"})</span>
                                        </div>

                                        {expandedWeek === weekKey && (
                                            <div className={styles.accordionContentWorkspace}>
                                                {groupedAttempts[weekKey].map((attempt, indexRef) => (
                                                    <div key={attempt.id || indexRef} className={styles.submissionInnerLogCard}>
                                                        <div className={styles.submissionTitleRow}>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                                <CheckCircle size={16} color="#10b981" />
                                                                <strong>USN Candidate: {attempt.usn || "Unknown USN"}</strong>
                                                            </div>
                                                            <span className={styles.timestampNode}>
                                                                Logged: {attempt.submittedAt?.seconds
                                                                    ? new Date(attempt.submittedAt.seconds * 1000).toLocaleString()
                                                                    : String(attempt.submittedAt || "N/A")}
                                                            </span>
                                                        </div>
                                                        <div className={styles.nestedAnswersReviewGrid}>
                                                            <h5>Selected Answers Vector Map:</h5>
                                                            <div className={styles.answersFlexContainer}>
                                                                {/* 🛠 SAFE CHECK: Ensure answers exists and is a valid map before converting to keys */}
                                                                {attempt.answers && typeof attempt.answers === 'object' && !Array.isArray(attempt.answers) ? (
                                                                    Object.keys(attempt.answers).sort((a, b) => Number(a) - Number(b)).map((qNum) => (
                                                                        <div key={qNum} className={styles.answerDataNode}>
                                                                            <span>Q{qNum}:</span> <strong>{String(attempt.answers[qNum] || "Skipped")}</strong>
                                                                        </div>
                                                                    ))
                                                                ) : (
                                                                    <p className={styles.emptyGridText} style={{ padding: 0, margin: 0, textAlign: 'left' }}>
                                                                        ⚠️ No readable options submitted or empty sheet.
                                                                    </p>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                )}

                {/* GLOBAL PROCESSING DISPATCH CARD SPILL OVER */}
                {loading && (
                    <div className={styles.loaderOverlay}>
                        <div className={styles.loaderCard}>
                            <div className={styles.loaderSpinner}></div>
                            <p>Processing request...</p>
                        </div>
                    </div>
                )}

                {/* MODAL WINDOW 1: LIVE LEADERBOARD COMPONENT POPUP */}
                {showLeaderboardModal && createPortal(
                    <div className={styles.quizModalOverlay}>
                        <div className={styles.quizModalContainer}>
                            <div className={styles.quizModalHeader}>
                                <div className={styles.quizModalTitle}>
                                    <h3>Global Leaderboard Standings</h3>
                                    <p>Live rankings aggregating participant evaluation points.</p>
                                </div>
                                <button className={styles.closeModalBtn} onClick={() => setShowLeaderboardModal(false)}>×</button>
                            </div>
                            <div className={styles.quizModalBody}>
                                <LeaderboardCard leaderboard={leaderboard} />
                            </div>
                        </div>
                    </div>,
                    document.body
                )}

                {/* MODAL WINDOW 2: QUIZ DETAIL PREVIEW ENTRY POINT */}
                {showQuizPreview && selectedQuiz && createPortal(
                    <div className={styles.quizModalOverlay}>
                        <div className={styles.quizModalContainer}>
                            <div className={styles.quizModalHeader}>
                                <div className={styles.quizModalTitle}>
                                    <h3>{selectedQuiz.title}</h3>
                                    <p>
                                        Week ID: {selectedQuiz.weekId} &nbsp;|&nbsp;
                                        Status: {selectedQuiz.isActive ? "🟢 Active" : "⚪ Inactive"} &nbsp;|&nbsp;
                                        Results: {selectedQuiz.isResultPublished ? "📢 Published" : "⏳ Not Published"}
                                    </p>
                                </div>
                                <button className={styles.closeModalBtn} onClick={() => setShowQuizPreview(false)}>×</button>
                            </div>

                            <div className={styles.quizModalBody}>
                                {selectedQuiz.questions?.map((question, index) => (
                                    <div key={index} className={styles.adminResultCard}>
                                        <div className={styles.questionText}>
                                            <ReactMarkdown>
                                                {`Q${index + 1}. ${question.question}`}
                                            </ReactMarkdown>
                                        </div>

                                        <div className={styles.optionsGrid}>
                                            {question.options.map((option, i) => (
                                                <p key={i} className={styles.optionItem}>{option}</p>
                                            ))}
                                        </div>

                                        <div className={styles.correctResultCard}>
                                            <h4>Correct Answer</h4>
                                            <p>{question.correctAnswer}</p>
                                        </div>

                                        <div className={styles.explanationBox}>
                                            <h4>Explanation</h4>
                                            <ReactMarkdown>{question.explanation}</ReactMarkdown>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>,
                    document.body
                )}
            </section>
        </main>
    );
}