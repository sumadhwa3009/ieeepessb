import { useEffect, useState }
    from "react";

import {
    getLeaderboard,
} from "../services/leaderboardService";

import {
    getActiveQuiz,
} from "../services/dashboardService";

import LeaderboardCard
    from "./LeaderboardCard";

export default function
    LeaderboardSection() {

    const [leaderboard, setLeaderboard] =
        useState([]);

    useEffect(() => {

        loadLeaderboard();

    }, []);

    const loadLeaderboard = async () => {

        const quiz =
            await getActiveQuiz();

        if (!quiz) return;

        const data =
            await getLeaderboard();

        setLeaderboard(data);
    };

    return (
        <LeaderboardCard
            leaderboard={leaderboard}
        />
    );
}