import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const API = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";
const PAGE_SIZE = 10;

/* ─── Status badge ─── */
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
        <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-3 py-3.5 last:border-b-0 animate-pulse">
            <div className="flex items-center gap-2.5 flex-1 min-w-0">
                <div className="h-9 w-9 rounded-md bg-white/[0.05] shrink-0" />
                <div className="flex-1 min-w-0">
                    <div className="h-2.5 w-32 rounded bg-white/[0.06] mb-1.5" />
                    <div className="h-2 w-24 rounded bg-white/[0.04]" />
                </div>
            </div>
            <div className="flex gap-2 items-center">
                <div className="h-4 w-14 rounded bg-white/[0.05]" />
                <div className="h-4 w-10 rounded bg-white/[0.05]" />
            </div>
        </div>
    );
}

function InterviewHistory() {
    const [interviews, setInterviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [page, setPage] = useState(0);
    const navigate = useNavigate();

    async function fetchHistory() {
        setLoading(true);
        setError("");
        const token = localStorage.getItem("nexhire_token") || "";
        if (!token) {
            setLoading(false);
            setError("Not authenticated. Please log in.");
            return;
        }
        try {
            const res = await fetch(`${API}/api/interview/history?limit=50`, {
                headers: { Authorization: `Bearer ${token}` },
                cache: "no-store",
            });

            // Handle auth errors explicitly
            if (res.status === 401 || res.status === 403) {
                localStorage.removeItem("nexhire_token");
                localStorage.removeItem("nexhire_user");
                navigate("/login", {
                    replace: true,
                    state: { message: "Your session has expired. Please log in again." },
                });
                return;
            }

            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.detail || "Failed to load interview history.");
            setInterviews(data.history || []);
            setPage(0);
        } catch (err) {
            setError(err.message || "Could not load interview history.");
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
        navigate(`/interview/report?session_id=${encodeURIComponent(session.session_id)}`);
    }

    const totalPages = Math.ceil(interviews.length / PAGE_SIZE);
    const paged = interviews.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

    return (
        <main className="min-h-screen bg-[#080b12] text-[#f5f7fa]">
            {/* Simple top bar */}
            <header className="sticky top-0 z-50 w-full border-b border-white/[0.06] bg-[#0b1018]">
                <div className="mx-auto flex h-11 max-w-6xl items-center justify-between px-4 sm:px-6">
                    <div className="flex items-center gap-3">
                        <Link
                            to="/dashboard"
                            className="flex items-center gap-1.5 text-[9px] text-[#758194] hover:text-[#00b88a] transition-colors"
                        >
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3" aria-hidden="true">
                                <path d="M19 12H5" /><path d="m12 5-7 7 7 7" />
                            </svg>
                            Dashboard
                        </Link>
                        <span className="text-[#2a3645]">/</span>
                        <h1 className="text-[12px] font-semibold text-[#e7ebf1]">Interview History</h1>
                    </div>

                    <button
                        type="button"
                        onClick={fetchHistory}
                        className="inline-flex items-center gap-1 text-[9px] font-medium text-[#758194] hover:text-[#00b88a] transition-colors"
                        title="Refresh"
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
            </header>

            <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
                {/* Page heading */}
                <div className="mb-5">
                    <p className="mb-1 text-[8px] font-medium uppercase tracking-[0.12em] text-[#00b88a]">
                        History / All Sessions
                    </p>
                    <h2 className="text-[15px] font-semibold tracking-tight text-[#e7ebf1]">
                        All Interview Sessions
                    </h2>
                    {!loading && !error && (
                        <p className="mt-1 text-[9px] text-[#758194]">
                            {interviews.length === 0
                                ? "No sessions found."
                                : `${interviews.length} session${interviews.length !== 1 ? "s" : ""} — most recent first`}
                        </p>
                    )}
                </div>

                {/* Loading skeleton */}
                {loading && (
                    <div className="overflow-hidden rounded-lg border border-white/[0.08] bg-[#0b111a]">
                        {Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)}
                    </div>
                )}

                {/* Error state */}
                {!loading && error && (
                    <div className="flex min-h-[120px] flex-col items-center justify-center rounded-lg border border-red-900/30 bg-[#0e0a0a] px-4 py-6 text-center gap-3">
                        <svg viewBox="0 0 24 24" fill="none" stroke="#ff8299" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6" aria-hidden="true">
                            <circle cx="12" cy="12" r="9" /><path d="M12 8v4m0 4h.01" />
                        </svg>
                        <p className="text-[10px] text-red-400">{error}</p>
                        <button
                            type="button"
                            onClick={fetchHistory}
                            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#00b88a]/25 bg-[#00b88a]/[0.07] px-2.5 text-[9px] font-medium text-white transition-colors hover:bg-[#00b88a]/[0.13]"
                        >
                            Try again
                        </button>
                    </div>
                )}

                {/* Empty state */}
                {!loading && !error && interviews.length === 0 && (
                    <div className="flex min-h-[200px] flex-col items-center justify-center rounded-lg border border-dashed border-white/[0.09] bg-[#0b111a] px-4 py-8 text-center">
                        <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-md border border-[#00b88a]/15 bg-[#00b88a]/[0.06] text-[#00b88a]">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
                                <rect x="3" y="5" width="18" height="14" rx="2" /><path d="m10 9 5 3-5 3z" />
                            </svg>
                        </div>
                        <h3 className="text-[12px] font-medium text-[#dce2ea]">No interview sessions yet</h3>
                        <p className="mt-1.5 max-w-xs text-[10px] leading-5 text-[#758194]">
                            Start a mock interview to build your history and track your progress.
                        </p>
                        <Link
                            to="/interview/setup"
                            className="mt-4 inline-flex h-8 items-center gap-1.5 rounded-md border border-[#00b88a]/25 bg-[#00b88a]/[0.07] px-3 text-[10px] font-medium text-white transition-colors hover:bg-[#00b88a]/[0.13]"
                        >
                            Start your first interview
                        </Link>
                    </div>
                )}

                {/* Interview list */}
                {!loading && !error && paged.length > 0 && (
                    <div className="overflow-hidden rounded-lg border border-white/[0.08] bg-[#0b111a]">
                        {paged.map((interview) => {
                            const badge = statusBadge(interview.status);
                            const dateStr = formatDate(interview.completed_at || interview.created_at);
                            const canViewReport =
                                interview.status === "completed" ||
                                interview.status === "incomplete";

                            return (
                                <div
                                    key={interview.session_id}
                                    className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-3 py-3.5 last:border-b-0 hover:bg-white/[0.02] transition-colors"
                                >
                                    <div className="flex min-w-0 items-center gap-2.5 flex-1">
                                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#00b88a]/[0.08] text-[#00b88a]">
                                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-4 w-4" aria-hidden="true">
                                                <rect x="3" y="6" width="13" height="12" rx="2" /><path d="m16 10 5-3v10l-5-3" />
                                            </svg>
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-[11px] font-medium text-[#e7ebf1]">
                                                {interview.role}
                                            </p>
                                            <p className="mt-0.5 text-[9px] text-[#758194]">
                                                {interview.interview_type} · {interview.difficulty} · {dateStr}
                                            </p>
                                            {(interview.answered_questions != null && interview.total_questions != null) && (
                                                <p className="mt-0.5 text-[8px] text-[#5a6a7a]">
                                                    {interview.answered_questions}/{interview.total_questions} answered
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex shrink-0 items-center gap-2.5">
                                        <span
                                            style={{ color: badge.color, background: badge.bg }}
                                            className="hidden sm:inline-flex items-center rounded px-1.5 py-0.5 text-[8px] font-medium whitespace-nowrap"
                                        >
                                            {badge.label}
                                        </span>

                                        <ScorePill score={interview.overall_score} />

                                        {canViewReport ? (
                                            <button
                                                type="button"
                                                onClick={() => handleOpenReport(interview)}
                                                className="text-[9px] font-medium text-[#00b88a] hover:text-[#08c99a] transition-colors whitespace-nowrap"
                                            >
                                                Report →
                                            </button>
                                        ) : (
                                            <span className="text-[9px] text-[#4e6070] whitespace-nowrap">
                                                In progress
                                            </span>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* Pagination */}
                {!loading && !error && totalPages > 1 && (
                    <div className="mt-4 flex items-center justify-center gap-2">
                        <button
                            type="button"
                            onClick={() => setPage(p => Math.max(0, p - 1))}
                            disabled={page === 0}
                            className="flex h-7 items-center gap-1 rounded px-2 text-[9px] text-[#758194] border border-white/[0.08] hover:border-white/[0.15] hover:text-[#00b88a] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                        >
                            ← Prev
                        </button>

                        <span className="text-[9px] text-[#758194]">
                            Page {page + 1} of {totalPages}
                        </span>

                        <button
                            type="button"
                            onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                            disabled={page >= totalPages - 1}
                            className="flex h-7 items-center gap-1 rounded px-2 text-[9px] text-[#758194] border border-white/[0.08] hover:border-white/[0.15] hover:text-[#00b88a] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                        >
                            Next →
                        </button>
                    </div>
                )}

                {/* Start new interview CTA */}
                {!loading && !error && interviews.length > 0 && (
                    <div className="mt-5 flex justify-center">
                        <Link
                            to="/interview/setup"
                            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#00b88a]/25 bg-[#00b88a]/[0.07] px-3 text-[10px] font-medium text-white transition-colors hover:bg-[#00b88a]/[0.13]"
                        >
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="h-3 w-3" aria-hidden="true">
                                <path d="M12 5v14M5 12h14" />
                            </svg>
                            New Interview
                        </Link>
                    </div>
                )}
            </div>
        </main>
    );
}

export default InterviewHistory;
