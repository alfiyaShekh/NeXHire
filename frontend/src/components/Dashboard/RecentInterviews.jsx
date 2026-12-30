
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const API = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";
const PREVIEW_LIMIT = 5;

/* ─── Status badge definitions ─── */
function statusBadge(status) {
    switch (status) {
        case "completed":
            return { label: "Completed", color: "#00b88a", bg: "#00b88a14" };
        case "in_progress":
            return { label: "In Progress", color: "#f5bf68", bg: "#f5bf6814" };
        case "incomplete":
            return { label: "Incomplete", color: "#ff8299", bg: "#ff829914" };
        default:
            return { label: status || "Unknown", color: "#758194", bg: "#75819414" };
    }
}

function ScorePill({ score }) {
    if (score == null) return <span className="text-[9px] text-[#758194]">—</span>;
    const pct = Math.round(score * 10);
    const color = pct >= 80 ? "#00b88a" : pct >= 50 ? "#f5bf68" : "#ff8299";
    return (
        <span
            style={{ color, background: `${color}18`, border: `1px solid ${color}30` }}
            className="inline-flex items-center rounded px-1.5 py-0.5 text-[9px] font-semibold"
        >
            {score.toFixed(1)}/10
        </span>
    );
}

function SkeletonRow() {
    return (
        <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-3 py-3 last:border-b-0 animate-pulse">
            <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-md bg-white/[0.05]" />
                <div>
                    <div className="h-2.5 w-28 rounded bg-white/[0.06] mb-1.5" />
                    <div className="h-2 w-20 rounded bg-white/[0.04]" />
                </div>
            </div>
            <div className="h-5 w-10 rounded bg-white/[0.05]" />
        </div>
    );
}

function RecentInterviews({ onDataLoaded }) {
    const [interviews, setInterviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [totalCount, setTotalCount] = useState(0);
    const navigate = useNavigate();

    async function fetchHistory() {
        setLoading(true);
        setError("");
        const token = localStorage.getItem("nexhire_token") || "";
        if (!token) {
            setLoading(false);
            setError("Not authenticated.");
            return;
        }
        try {
            // Fetch slightly more than PREVIEW_LIMIT to know if there are more
            const res = await fetch(`${API}/api/interview/history?limit=50`, {
                headers: { Authorization: `Bearer ${token}` },
                cache: "no-store",
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.detail || "Failed to load interviews.");

            const all = data.history || [];
            setTotalCount(all.length);
            // Show at most 5 most recent
            setInterviews(all.slice(0, PREVIEW_LIMIT));

            // Notify parent so StatsCards can refresh too
            if (onDataLoaded) onDataLoaded();
        } catch (err) {
            setError(err.message || "Could not load interviews.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        fetchHistory();
    }, []);

    function formatDate(iso) {
        if (!iso) return "—";
        return new Date(iso).toLocaleDateString(undefined, {
            day: "numeric",
            month: "short",
            year: "numeric",
        });
    }

    function handleOpenReport(session) {
        // Navigate to the report page with session_id; the report page
        // will fetch from the backend API using this ID.
        navigate(`/interview/report?session_id=${encodeURIComponent(session.session_id)}`);
    }

    const hasMore = totalCount > PREVIEW_LIMIT;

    return (
        <section className="mb-5">
            <div className="mb-3 flex items-center justify-between">
                <div>
                    <h2 className="text-[12px] font-semibold text-[#e7ebf1]">Recent Interviews</h2>
                    <p className="mt-1 text-[9px] text-[#758194]">
                        Your {PREVIEW_LIMIT} most recent sessions
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    {/* View All link — only if there are sessions */}
                    {!loading && interviews.length > 0 && (
                        <Link
                            to="/interview/history"
                            className="text-[9px] font-medium text-[#00b88a] hover:text-[#08c99a] transition-colors"
                        >
                            {hasMore ? `View All (${totalCount})` : "View All"}
                        </Link>
                    )}

                    <button
                        type="button"
                        onClick={fetchHistory}
                        title="Refresh"
                        className="inline-flex items-center gap-1 text-[9px] font-medium text-[#758194] hover:text-[#00b88a] transition-colors"
                    >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3" aria-hidden="true">
                            <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
                            <path d="M21 3v5h-5" />
                            <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
                            <path d="M3 21v-5h5" />
                        </svg>
                        Refresh
                    </button>
                </div>
            </div>

            {loading && (
                <div className="overflow-hidden rounded-lg border border-white/[0.08] bg-[#0b111a]">
                    {[0, 1, 2].map(i => <SkeletonRow key={i} />)}
                </div>
            )}

            {!loading && error && (
                <div className="flex min-h-[80px] flex-col items-center justify-center rounded-lg border border-red-900/30 bg-[#0e0a0a] px-4 py-4 text-center gap-2">
                    <p className="text-[10px] text-red-400">{error}</p>
                    <button type="button" onClick={fetchHistory} className="text-[9px] text-[#00b88a] hover:text-[#08c99a]">Try again</button>
                </div>
            )}

            {!loading && !error && interviews.length === 0 && (
                <div className="flex min-h-[145px] flex-col items-center justify-center rounded-lg border border-dashed border-white/[0.09] bg-[#0b111a] px-4 py-5 text-center">
                    <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-md border border-[#00b88a]/15 bg-[#00b88a]/[0.06] text-[#00b88a]">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
                            <rect x="3" y="5" width="18" height="14" rx="2" /><path d="m10 9 5 3-5 3z" />
                        </svg>
                    </div>
                    <h3 className="text-[11px] font-medium text-[#dce2ea]">No interviews yet</h3>
                    <p className="mt-1 max-w-xs text-[9px] leading-4 text-[#758194]">
                        Your completed interviews and performance reports will appear here.
                    </p>
                    <Link to="/interview/setup" className="mt-3 inline-flex h-7 items-center gap-1.5 rounded-md border border-[#00b88a]/25 bg-[#00b88a]/[0.07] px-2.5 text-[9px] font-medium text-white transition-colors hover:bg-[#00b88a]/[0.13]">
                        Start your first interview
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3" aria-hidden="true">
                            <path d="M5 12h14" /><path d="m12 5 7 7-7 7" />
                        </svg>
                    </Link>
                </div>
            )}

            {!loading && !error && interviews.length > 0 && (
                <div className="overflow-hidden rounded-lg border border-white/[0.08] bg-[#0b111a]">
                    {interviews.map((interview) => {
                        const badge = statusBadge(interview.status);
                        const dateStr = formatDate(interview.completed_at || interview.created_at);
                        const canViewReport =
                            interview.status === "completed" ||
                            interview.status === "incomplete";

                        return (
                            <div
                                key={interview.session_id}
                                className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-3 py-3 last:border-b-0 hover:bg-white/[0.02] transition-colors"
                            >
                                <div className="flex min-w-0 items-center gap-2.5">
                                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#00b88a]/[0.08] text-[#00b88a]">
                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-4 w-4" aria-hidden="true">
                                            <rect x="3" y="6" width="13" height="12" rx="2" /><path d="m16 10 5-3v10l-5-3" />
                                        </svg>
                                    </div>
                                    <div className="min-w-0">
                                        <p className="truncate text-[10px] font-medium text-[#e7ebf1]">{interview.role}</p>
                                        <p className="mt-0.5 text-[9px] text-[#758194]">
                                            {interview.interview_type} · {interview.difficulty} · {dateStr}
                                        </p>
                                        {(interview.answered_questions != null && interview.total_questions != null) && (
                                            <p className="mt-0.5 text-[8px] text-[#5a6a7a]">
                                                {interview.answered_questions}/{interview.total_questions} questions answered
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <div className="flex shrink-0 items-center gap-2.5">
                                    <span
                                        style={{ color: badge.color, background: badge.bg }}
                                        className="hidden sm:inline-flex items-center rounded px-1.5 py-0.5 text-[8px] font-medium"
                                    >
                                        {badge.label}
                                    </span>

                                    <ScorePill score={interview.overall_score} />

                                    {canViewReport ? (
                                        <button
                                            type="button"
                                            onClick={() => handleOpenReport(interview)}
                                            className="text-[9px] text-[#00b88a] hover:text-[#08c99a] transition-colors whitespace-nowrap"
                                        >
                                            Report →
                                        </button>
                                    ) : (
                                        <span className="text-[9px] text-[#4e6070]">In progress</span>
                                    )}
                                </div>
                            </div>
                        );
                    })}

                    {/* "View All" footer row when there are more sessions */}
                    {hasMore && (
                        <Link
                            to="/interview/history"
                            className="flex items-center justify-center gap-1.5 py-2.5 text-[9px] font-medium text-[#758194] hover:text-[#00b88a] hover:bg-white/[0.02] transition-colors border-t border-white/[0.06]"
                        >
                            See all {totalCount} interviews
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3" aria-hidden="true">
                                <path d="M5 12h14" /><path d="m12 5 7 7-7 7" />
                            </svg>
                        </Link>
                    )}
                </div>
            )}
        </section>
    );
}

export default RecentInterviews;
