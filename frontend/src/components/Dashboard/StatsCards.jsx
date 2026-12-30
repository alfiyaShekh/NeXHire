
import { useEffect, useState } from "react";

const API = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

function ProgressRing({ progress, color }) {
    const radius = 17;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference * (1 - Math.max(0, Math.min(100, progress)) / 100);

    return (
        <svg
            viewBox="0 0 44 44"
            className="h-10 w-10 shrink-0"
            aria-hidden="true"
        >
            <circle
                cx="22"
                cy="22"
                r={radius}
                fill="none"
                stroke="#202b38"
                strokeWidth="3.5"
            />

            <circle
                cx="22"
                cy="22"
                r={radius}
                fill="none"
                stroke={color}
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
                transform="rotate(-90 22 22)"
                className="transition-all duration-500"
            />

            <circle
                cx="22"
                cy="22"
                r="2"
                fill={color}
                opacity={progress > 0 ? 1 : 0.35}
            />
        </svg>
    );
}

function StatCard({ label, value, detail, progress, color, icon, loading }) {
    return (
        <div
            className="group flex min-h-[116px] max-w-[300px] items-center justify-between gap-3 rounded-lg border border-white/[0.08] bg-[#0b121b] px-3 py-3.5 transition-colors duration-200 hover:border-white/[0.15] hover:bg-[#101923]"
        >
            <div className="min-w-0 flex-1">
                <div className="mb-2 flex items-center gap-2">
                    <span
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
                        style={{
                            color: color,
                            backgroundColor: `${color}18`,
                        }}
                    >
                        {icon}
                    </span>

                    <span className="text-[10px] font-medium text-[#a3afbf]">
                        {label}
                    </span>
                </div>

                <p className="text-[19px] font-semibold leading-tight tracking-tight text-[#f0f3f8]">
                    {loading ? (
                        <span className="inline-block h-5 w-16 animate-pulse rounded bg-white/[0.08]" />
                    ) : (
                        value
                    )}
                </p>

                <p className="mt-1.5 text-[9px] leading-4 text-[#788699]">
                    {detail}
                </p>
            </div>

            <ProgressRing
                progress={loading ? 0 : progress}
                color={color}
            />
        </div>
    );
}

/**
 * Compute dashboard performance statistics from the history array returned
 * by GET /api/interview/history.
 *
 * The backend scoring scale is 0–10 (confirmed in scoring_service.py).
 * overall_score is null when a session has no valid evaluated answers.
 */
function computeStats(history) {
    const total = history.length;

    // Only completed/incomplete sessions with a valid numeric overall_score
    const scored = history.filter(
        (s) =>
            (s.status === "completed" || s.status === "incomplete") &&
            typeof s.overall_score === "number" &&
            !isNaN(s.overall_score) &&
            s.overall_score >= 0 &&
            s.overall_score <= 10
    );

    const bestScore =
        scored.length > 0
            ? Math.max(...scored.map((s) => s.overall_score))
            : null;

    const avgScore =
        scored.length > 0
            ? scored.reduce((acc, s) => acc + s.overall_score, 0) / scored.length
            : null;

    return { total, bestScore, avgScore };
}

const ICONS = {
    total: (
        <svg viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="1.6"
            strokeLinecap="round" strokeLinejoin="round"
            className="h-4 w-4" aria-hidden="true">
            <rect x="3" y="6" width="13" height="12" rx="2" />
            <path d="m16 10 5-3v10l-5-3" />
        </svg>
    ),
    avg: (
        <svg viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="1.6"
            strokeLinecap="round" strokeLinejoin="round"
            className="h-4 w-4" aria-hidden="true">
            <path d="M3 3v18h18" />
            <path d="m7 14 4-4 4 3 6-7" />
        </svg>
    ),
    best: (
        <svg viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="1.6"
            strokeLinecap="round" strokeLinejoin="round"
            className="h-4 w-4" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <circle cx="12" cy="12" r="5" />
            <circle cx="12" cy="12" r="1.5" />
        </svg>
    ),
};

function StatsCards({ refreshKey }) {
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({ total: 0, bestScore: null, avgScore: null });

    useEffect(() => {
        let cancelled = false;
        setLoading(true);

        async function fetchStats() {
            const token = localStorage.getItem("nexhire_token") || "";
            if (!token) {
                if (!cancelled) setLoading(false);
                return;
            }
            try {
                // Fetch up to 50 sessions to compute accurate statistics
                const res = await fetch(`${API}/api/interview/history?limit=50`, {
                    headers: { Authorization: `Bearer ${token}` },
                    cache: "no-store",
                });
                if (!res.ok) throw new Error("Failed to fetch history.");
                const data = await res.json().catch(() => ({}));
                const history = data.history || [];
                if (!cancelled) setStats(computeStats(history));
            } catch {
                // Silently fail — stats will remain at defaults
            } finally {
                if (!cancelled) setLoading(false);
            }
        }

        fetchStats();
        return () => { cancelled = true; };
    }, [refreshKey]);

    const { total, bestScore, avgScore } = stats;

    // Format a 0–10 score for display
    function fmtScore(s) {
        if (s === null) return "—";
        return `${s.toFixed(1)}/10`;
    }

    // Convert 0–10 score to a 0–100 progress ring percentage
    function scoreToProgress(s) {
        if (s === null) return 0;
        return Math.round((s / 10) * 100);
    }

    const cards = [
        {
            label: "Total Interviews",
            value: loading ? "—" : String(total),
            detail: "All interview sessions",
            progress: loading ? 0 : Math.min(100, total * 10),
            color: "#00c99a",
            icon: ICONS.total,
        },
        {
            label: "Average Score",
            value: loading ? "—" : fmtScore(avgScore),
            detail: avgScore !== null
                ? "Avg across completed interviews"
                : "No scored interviews yet",
            progress: loading ? 0 : scoreToProgress(avgScore),
            color: "#42a5ff",
            icon: ICONS.avg,
        },
        {
            label: "Best Score",
            value: loading ? "—" : fmtScore(bestScore),
            detail: bestScore !== null
                ? "Your highest interview score"
                : "No scored interviews yet",
            progress: loading ? 0 : scoreToProgress(bestScore),
            color: "#b783ff",
            icon: ICONS.best,
        },
    ];

    return (
        <section className="mb-5">
            <div className="mb-3">
                <h2 className="text-[12px] font-semibold text-[#e7ebf1]">
                    Your Performance
                </h2>
                <p className="mt-1 text-[9px] text-[#758194]">
                    An overview of your interview progress
                </p>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {cards.map((card) => (
                    <StatCard
                        key={card.label}
                        {...card}
                        loading={loading}
                    />
                ))}
            </div>
        </section>
    );
}

export default StatsCards;
