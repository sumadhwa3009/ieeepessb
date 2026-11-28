import {
    collection,
    getDocs,
} from "firebase/firestore";

import { db } from "../../firebase";

export const getLeaderboard = async () => {

    // USERS
    const usersSnapshot =
        await getDocs(
            collection(db, "users")
        );

    // ATTEMPTS
    const attemptsSnapshot =
        await getDocs(
            collection(db, "attempts")
        );

    // STORE EARLIEST ATTEMPT
    const responseTimes = {};

    attemptsSnapshot.forEach((doc) => {

        const data = doc.data();

        // FIREBASE TIMESTAMP
        const currentTimestamp =
            data.submittedAt;

        // SKIP INVALID
        if (!currentTimestamp) return;

        /*
        KEEP THE EARLIEST FULL TIMESTAMP
        (DATE + TIME)
        */

        if (
            !responseTimes[data.usn] ||
            currentTimestamp.toMillis() <
            responseTimes[data.usn].toMillis()
        ) {

            responseTimes[data.usn] =
                currentTimestamp;
        }
    });

    const leaderboard = [];

    usersSnapshot.forEach((doc) => {

        const data = doc.data();

        leaderboard.push({

            usn: data.usn,

            name: data.name,

            totalScore:
                data.totalScore || 0,

            streak:
                data.streak || 0,

            submittedAt:
                responseTimes[data.usn] || null,
        });
    });

    // SORT LEADERBOARD
    leaderboard.sort((a, b) => {

        // 1️⃣ HIGHER SCORE FIRST
        if (
            b.totalScore !==
            a.totalScore
        ) {

            return (
                b.totalScore -
                a.totalScore
            );
        }

        // 2️⃣ EARLIER ATTEMPT FIRST
        if (
            a.submittedAt &&
            b.submittedAt
        ) {

            return (
                a.submittedAt.toMillis() -
                b.submittedAt.toMillis()
            );
        }

        return 0;
    });

    // ASSIGN RANKS
    return leaderboard.map(
        (user, index) => ({

            ...user,

            rank: index + 1,
        })
    );
};