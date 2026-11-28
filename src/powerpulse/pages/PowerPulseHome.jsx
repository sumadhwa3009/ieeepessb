import { useState, useEffect } from "react";
import styles from "../styles/AdminPanel.module.css"; // reuse same theme
import ParticipantDashboard
    from "./ParticipantDashboard";
import USNEntryForm from "../components/USNEntryForm";
import NewUserForm from "../components/NewUserForm";

import QuizPage from "./QuizPage";
import SubmissionSuccess from "./SubmissionSuccess";

import {
    findUserByUSN,
    createUser,
} from "../services/userService";

import { submitQuizAttempt } from "../services/attemptService";

export default function PowerPulseHome() {

    const [step, setStep] = useState("enter-usn");
    const [currentUSN, setCurrentUSN] = useState("");
    const [currentUser, setCurrentUser] = useState(null);
    useEffect(() => {

        const savedUser =
            localStorage.getItem(
                "powerpulse_user"
            );

        if (savedUser) {

            const parsedUser =
                JSON.parse(savedUser);

            setCurrentUser(parsedUser);

            setStep("dashboard");
        }

    }, []);

    const handleUSNContinue = async (usn) => {
        const normalizedUSN =
            usn.trim().toUpperCase();

        const existingUser =
            await findUserByUSN(
                normalizedUSN
            );

        setCurrentUSN(
            normalizedUSN
        );

        if (existingUser) {
            setCurrentUser(
                existingUser
            );

            localStorage.setItem(
                "powerpulse_user",
                JSON.stringify(existingUser)
            );
            setStep("dashboard");
        } else {
            setStep("new-user");
        }
    };

    const handleRegister = async (userData) => {
        const normalizedUser = {

            ...userData,

            usn:
                userData.usn
                    .trim()
                    .toUpperCase(),
        };

        const newUser =
            await createUser(
                normalizedUser
            );

        setCurrentUser(newUser);
        localStorage.setItem(
            "powerpulse_user",
            JSON.stringify(newUser)
        );
        setStep("dashboard");
    };

    const handleQuizSubmit = async (submissionData) => {
        try {
            await submitQuizAttempt(
                submissionData.weekId,
                submissionData.user.usn,
                submissionData.answers
            );

            const updatedUser =
                await findUserByUSN(
                    submissionData.user.usn
                );

            setCurrentUser(updatedUser);

            localStorage.setItem(
                "powerpulse_user",
                JSON.stringify(updatedUser)
            );

            setStep("success");

        } catch (error) {
            alert(error.message);
        }
    };

    return (
        <main>
            {/* ✅ SAME HERO AS ADMIN & EVENTS */}
            <section className="hero small-hero">
                <div className="hero-content">
                    <h1>Power Pulse</h1>
                    <p>Test your knowledge. Build your streak. Climb the leaderboard.</p>
                </div>
            </section>

            {/* ✅ MAIN SECTION */}
            <section className={styles.container}>
                <div className={styles.formCard}>

                    {step === "enter-usn" && (
                        <USNEntryForm onContinue={handleUSNContinue} />
                    )}

                    {step === "new-user" && (
                        <NewUserForm
                            usn={currentUSN}
                            onRegister={handleRegister}
                        />
                    )}

                    {step === "dashboard" && (
                        <ParticipantDashboard
                            user={currentUser}
                            onSubmitQuiz={handleQuizSubmit}
                        />
                    )}

                    {step === "success" && (
                        <SubmissionSuccess />
                    )}

                </div>
            </section>
        </main>
    );
}