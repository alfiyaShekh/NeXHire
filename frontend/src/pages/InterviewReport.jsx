import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

/* ─── self-contained styles (same pattern as InterviewRoom.jsx) ─── */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
.rp-root,.rp-root *{box-sizing:border-box}
.rp-root{min-height:100vh;background:#080b12;color:#dce5ee;font:12px/1.5 Inter,system-ui,sans-serif}

/* top bar */
.rp-top{min-height:42px;padding:6px 16px;display:flex;align-items:center;justify-content:space-between;gap:10px;background:#0a1018;border-bottom:1px solid #1e2a38}
.rp-brand{font-size:14px;font-weight:800;letter-spacing:-.3px}.rp-brand span{color:#00c99a}
.rp-topright{display:flex;align-items:center;gap:6px;flex-wrap:wrap}

/* shell */
.rp-shell{width:100%;max-width:960px;margin:0 auto;padding:20px 16px 40px}

/* hero */
.rp-hero{padding:18px 18px;border-radius:8px;border:1px solid #1f2e3e;background:linear-gradient(135deg,#0d1b2a 0%,#0a1118 60%,#091610 100%);margin-bottom:16px}
.rp-eyebrow{font-size:9px;letter-spacing:1px;text-transform:uppercase;color:#00c99a;margin-bottom:6px}
.rp-hero-title{font-size:20px;font-weight:800;margin:0 0 3px;line-height:1.2}
.rp-hero-sub{font-size:11px;color:#7f90a3;margin:0}
.rp-hero-meta{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.rp-chip{display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border:1px solid #293846;border-radius:20px;font-size:9px;color:#9eafbf;background:#0b1520}

/* warning banner */
.rp-banner{padding:8px 12px;border:1px solid #5c4a1e;border-radius:6px;background:#1a1200;margin-bottom:14px;display:flex;gap:8px;align-items:flex-start}
.rp-banner-icon{font-size:14px;flex-shrink:0;margin-top:1px}
.rp-banner-text{font-size:10px;line-height:1.55;color:#d4bc7a}
.rp-banner-text strong{display:block;color:#f5c842;margin-bottom:2px;font-size:11px}

/* score ring */
.rp-score-section{display:grid;grid-template-columns:auto 1fr;gap:16px;align-items:center;padding:14px 18px;border:1px solid #1f2e3e;border-radius:8px;background:#0c1420;margin-bottom:14px}
.rp-ring-wrap{position:relative;width:72px;height:72px;flex-shrink:0}
.rp-ring-wrap svg{position:absolute;inset:0;transform:rotate(-90deg)}
.rp-ring-center{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1}
.rp-ring-val{font-size:18px;font-weight:800;color:#00c99a}
.rp-ring-max{font-size:8px;color:#7f90a3;margin-top:1px}
.rp-dims{display:grid;grid-template-columns:repeat(2,1fr);gap:6px}
.rp-dim{padding:7px 10px;border:1px solid #1d2c3a;border-radius:6px;background:#09111c}
.rp-dim-label{font-size:9px;color:#7f90a3;margin-bottom:3px;text-transform:capitalize}
.rp-dim-bar{height:3px;border-radius:3px;background:#1a2635;overflow:hidden}
.rp-dim-fill{height:100%;border-radius:3px;background:#00c99a;transition:width .4s ease}
.rp-dim-val{font-size:10px;font-weight:600;margin-top:3px}

/* cards */
.rp-card{border:1px solid #1e2c3a;border-radius:7px;background:#0c1420;overflow:hidden;margin-bottom:10px}
.rp-cardhead{padding:8px 12px;border-bottom:1px solid #1a2534;display:flex;align-items:center;gap:6px;background:#0a111d}
.rp-cardhead-icon{width:20px;height:20px;border-radius:4px;display:grid;place-items:center;font-size:11px;flex-shrink:0}
.rp-cardhead-title{font-size:11px;font-weight:700}
.rp-cardbody{padding:10px}

/* feedback lists */
.rp-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:5px}
.rp-list li{display:flex;gap:7px;align-items:flex-start;font-size:11px;line-height:1.5;color:#c4d2de}
.rp-list li::before{content:"";width:4px;height:4px;border-radius:50%;margin-top:5px;flex-shrink:0}
.rp-list-green li::before{background:#00c99a}
.rp-list-amber li::before{background:#f5bf68}
.rp-list-red li::before{background:#ff8299}

/* answer accordion */
.rp-answer{border:1px solid #1a2838;border-radius:6px;margin-bottom:8px;overflow:hidden}
.rp-answer-head{width:100%;padding:8px 12px;background:#0b121e;border:none;color:inherit;text-align:left;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:8px;font:inherit}
.rp-answer-head:hover{background:#0d1625}
.rp-answer-qlabel{font-size:9px;font-weight:600;color:#00c99a;margin-bottom:2px}
.rp-answer-q{font-size:10px;font-weight:600;line-height:1.4;color:#d0dce8}
.rp-answer-right{display:flex;align-items:center;gap:6px;flex-shrink:0}
.rp-score-badge{padding:2px 6px;border-radius:4px;font-size:9px;font-weight:700}
.rp-answer-chevron{font-size:10px;color:#7f90a3;transition:transform .2s}
.rp-answer-body{padding:10px 12px;border-top:1px solid #1a2838;background:#080e19;display:flex;flex-direction:column;gap:8px}
.rp-transcript-box{padding:7px 10px;border:1px solid #1e2c3a;border-radius:5px;background:#06090f;font-size:10px;line-height:1.6;color:#8fa2b5;max-height:110px;overflow-y:auto;white-space:pre-wrap}
.rp-sub{font-size:9px;font-weight:700;color:#9eafbf;text-transform:uppercase;letter-spacing:.5px;margin-bottom:4px}
.rp-summary-text{font-size:10px;line-height:1.6;color:#b8c8d8;margin:0}
.rp-suggested-box{padding:7px 10px;border:1px solid #1d3529;border-radius:5px;background:#08150f;font-size:10px;line-height:1.6;color:#8dbfa3;white-space:pre-wrap}
.rp-mini-dims{display:flex;flex-wrap:wrap;gap:5px}
.rp-mini-dim{padding:2px 7px;border:1px solid #1d2c3a;border-radius:4px;font-size:9px;color:#9eafbf;background:#0b111e}
.rp-mini-dim span{color:#00c99a;font-weight:600;margin-left:3px}

/* camera, voice and delivery metrics */
.rp-metric-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-bottom:14px}
.rp-metric-card{border:1px solid #1e2c3a;border-radius:7px;background:#0c1420;padding:12px;min-width:0}
.rp-metric-top{display:flex;align-items:center;gap:7px;margin-bottom:8px}
.rp-metric-icon{width:25px;height:25px;display:grid;place-items:center;border-radius:5px;background:#10251f;font-size:13px;flex-shrink:0}
.rp-metric-title{font-size:11px;font-weight:700;color:#dce5ee}
.rp-metric-value{font-size:23px;font-weight:800;letter-spacing:-.5px;color:#00c99a;line-height:1.2}
.rp-metric-unit{font-size:10px;font-weight:500;color:#7f90a3;margin-left:3px}
.rp-metric-note{font-size:9px;color:#7f90a3;line-height:1.5;margin-top:6px}
.rp-metric-bar{height:4px;background:#1a2635;border-radius:4px;overflow:hidden;margin-top:8px}
.rp-metric-fill{height:100%;background:#00c99a;border-radius:4px}
.rp-metric-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-top:9px}
.rp-metric-stat{padding:6px 7px;background:#09111c;border:1px solid #1d2c3a;border-radius:5px}
.rp-metric-stat-label{font-size:9px;color:#7f90a3}
.rp-metric-stat-value{font-size:11px;font-weight:700;color:#dce5ee;margin-top:2px;overflow-wrap:anywhere}
.rp-metric-empty{font-size:10px;color:#7f90a3;line-height:1.6}
@media(max-width:620px){.rp-metric-grid{grid-template-columns:1fr}}
/* empty state */
.rp-empty{text-align:center;padding:40px 16px}
.rp-empty-icon{font-size:32px;margin-bottom:10px}
.rp-empty-title{font-size:15px;font-weight:700;margin-bottom:6px}
.rp-empty-sub{font-size:11px;color:#7f90a3;margin-bottom:18px;max-width:340px;margin-left:auto;margin-right:auto}

/* buttons */
.rp-btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;padding:6px 12px;border-radius:6px;border:1px solid #273442;background:#111a25;color:#d6e0ea;font:inherit;font-size:11px;cursor:pointer;transition:border-color .15s,background .15s,opacity .15s}
.rp-btn:hover{border-color:#00a982}
.rp-btn-primary{background:#00b889;color:#06130f;border-color:#00b889;font-weight:700}
.rp-btn-primary:hover{background:#00cfa0;border-color:#00cfa0}
.rp-btn-pdf{background:#10223a;color:#7ec8f7;border-color:#1e3d5c;font-weight:600}
.rp-btn-pdf:hover:not(:disabled){background:#152d4e;border-color:#3a8cbf;color:#aadcff}
.rp-btn-pdf:disabled{opacity:.45;cursor:not-allowed}
.rp-actions{display:flex;flex-wrap:wrap;gap:6px;margin-top:16px}

/* footer */
.rp-footer{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:9px;color:#4e6070;margin-top:20px;padding-top:12px;border-top:1px solid #161f2a}

/* responsive */
@media(max-width:620px){
  .rp-score-section{grid-template-columns:1fr}
  .rp-ring-wrap{margin:0 auto}
  .rp-hero-title{font-size:17px}
}
@media(max-width:440px){
  .rp-dims{grid-template-columns:1fr}
  .rp-btn{padding:6px 10px;font-size:10px}
}
`;

/* ─── helpers ─── */
function scoreColor(s) {
    if (s >= 8) return "#00c99a";
    if (s >= 5) return "#f5bf68";
    return "#ff8299";
}
function scoreBg(s) {
    if (s >= 8) return "#08221a";
    if (s >= 5) return "#221b00";
    return "#210d12";
}

function Ring({ score, max = 10 }) {
    const r = 28;
    const circ = 2 * Math.PI * r;
    const filled = (Math.max(0, Math.min(score, max)) / max) * circ;
    const color = scoreColor(score);
    return (
        <div className="rp-ring-wrap">
            <svg viewBox="0 0 72 72" width="72" height="72">
                <circle cx="36" cy="36" r={r} stroke="#1a2838" strokeWidth="7" fill="none" />
                <circle
                    cx="36" cy="36" r={r}
                    stroke={color} strokeWidth="7" fill="none"
                    strokeDasharray={`${filled} ${circ}`}
                    strokeLinecap="round"
                />
            </svg>
            <div className="rp-ring-center">
                <span className="rp-ring-val" style={{ color }}>
                    {typeof score === "number" ? score.toFixed(1) : "\u2014"}
                </span>
                <span className="rp-ring-max">/ {max}</span>
            </div>
        </div>
    );
}

function DimBar({ label, value }) {
    const color = scoreColor(value);
    const pct = Math.round(Math.max(0, Math.min(value, 10)) * 10);
    return (
        <div className="rp-dim">
            <div className="rp-dim-label">{label}</div>
            <div className="rp-dim-bar">
                <div className="rp-dim-fill" style={{ width: `${pct}%`, background: color }} />
            </div>
            <div className="rp-dim-val" style={{ color }}>
                {typeof value === "number" ? value.toFixed(1) : "\u2014"}
            </div>
        </div>
    );
}

function FeedbackList({ items, variant }) {
    if (!Array.isArray(items) || items.length === 0)
        return <p style={{ fontSize: 11, color: "#5e7080", margin: 0 }}>None recorded.</p>;
    return (
        <ul className={`rp-list rp-list-${variant}`}>
            {items.map((item, i) => <li key={i}>{item}</li>)}
        </ul>
    );
}

const EVAL_DIMS = ["relevance", "correctness", "completeness", "clarity"];

function AnswerCard({ detail }) {
    const [open, setOpen] = useState(false);
    const ev = detail.evaluation || {};
    const score = typeof ev.score === "number" ? ev.score : null;

    return (
        <div className="rp-answer">
            <button
                className="rp-answer-head"
                onClick={() => setOpen(o => !o)}
                aria-expanded={open}
                id={`ans-btn-${detail.question_number}`}
            >
                <div style={{ minWidth: 0 }}>
                    <div className="rp-answer-qlabel">Question {detail.question_number}</div>
                    <div className="rp-answer-q">{detail.question || "Question unavailable"}</div>
                </div>
                <div className="rp-answer-right">
                    {score !== null && (
                        <span
                            className="rp-score-badge"
                            style={{
                                color: scoreColor(score),
                                background: scoreBg(score),
                                border: `1px solid ${scoreColor(score)}33`,
                            }}
                        >
                            {score.toFixed(1)}/10
                        </span>
                    )}
                    <span
                        className="rp-answer-chevron"
                        aria-hidden="true"
                        style={{ transform: open ? "rotate(180deg)" : "none" }}
                    >▾</span>
                </div>
            </button>

            {open && (
                <div className="rp-answer-body" role="region" aria-labelledby={`ans-btn-${detail.question_number}`}>
                    {detail.transcript && (
                        <div>
                            <div className="rp-sub">Your Answer</div>
                            <div className="rp-transcript-box">{detail.transcript}</div>
                        </div>
                    )}

                    {ev.summary && (
                        <div>
                            <div className="rp-sub">AI Feedback</div>
                            <p className="rp-summary-text">{ev.summary}</p>
                        </div>
                    )}

                    {EVAL_DIMS.some(d => typeof ev[d] === "number") && (
                        <div>
                            <div className="rp-sub">Sub-scores</div>
                            <div className="rp-mini-dims">
                                {EVAL_DIMS.filter(d => typeof ev[d] === "number").map(d => (
                                    <span key={d} className="rp-mini-dim">
                                        {d.charAt(0).toUpperCase() + d.slice(1)}
                                        <span>{ev[d].toFixed(1)}</span>
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}

                    {Array.isArray(ev.strengths) && ev.strengths.length > 0 && (
                        <div>
                            <div className="rp-sub">Strengths</div>
                            <FeedbackList items={ev.strengths} variant="green" />
                        </div>
                    )}

                    {Array.isArray(ev.improvements) && ev.improvements.length > 0 && (
                        <div>
                            <div className="rp-sub">Improvements</div>
                            <FeedbackList items={ev.improvements} variant="amber" />
                        </div>
                    )}

                    {Array.isArray(ev.missing_points) && ev.missing_points.length > 0 && (
                        <div>
                            <div className="rp-sub">Missing Points</div>
                            <FeedbackList items={ev.missing_points} variant="red" />
                        </div>
                    )}

                    {ev.suggested_answer && (
                        <div>
                            <div className="rp-sub">Suggested Answer</div>
                            <div className="rp-suggested-box">{ev.suggested_answer}</div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

function finiteMetric(value) {
    return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function formatMetric(value, digits = 1) {
    const number = finiteMetric(value);
    return number === null ? "—" : number.toFixed(digits);
}

function calculateDeliveryConfidence(camera, voice) {
    /*
      This is a transparent, heuristic delivery indicator—not a psychological
      measurement of a person's actual confidence. It is only shown when both
      camera and voice data contain usable signals.
    */
    const eye = finiteMetric(camera?.eye_contact_percentage);
    const facing = finiteMetric(camera?.facing_camera_percentage);
    const wpm = finiteMetric(voice?.words_per_minute);
    const words = finiteMetric(voice?.total_words);
    const fillers = finiteMetric(voice?.filler_word_count);

    const cameraSignals = [eye, facing].filter(v => v !== null);
    const hasVoiceSignal = wpm !== null && words !== null && words > 0 && fillers !== null;
    if (cameraSignals.length === 0 || !hasVoiceSignal) return null;

    const cameraScore = cameraSignals.reduce((sum, value) => sum + Math.max(0, Math.min(100, value)), 0) / cameraSignals.length;
    // A simple pace score: full credit for 110–160 WPM, declining outside that range.
    const paceScore = wpm < 110
        ? Math.max(0, (wpm / 110) * 100)
        : wpm <= 160
            ? 100
            : Math.max(0, 100 - ((wpm - 160) * 1.25));
    const fillerRate = (fillers / words) * 100;
    const fillerScore = Math.max(0, 100 - fillerRate * 10);
    return Math.round((cameraScore * 0.5) + (paceScore * 0.3) + (fillerScore * 0.2));
}

/* ─── main page component ─── */
function InterviewReport() {
    const navigate = useNavigate();
    const [pdfLoading, setPdfLoading] = useState(false);

    const [report] = useState(() => {
        try { return JSON.parse(sessionStorage.getItem("nexhire_interview_report") || "null"); }
        catch { return null; }
    });

    const [localSummary] = useState(() => {
        try { return JSON.parse(sessionStorage.getItem("nexhire_interview_local_summary") || "null"); }
        catch { return null; }
    });

    const isBackendReport = !!report;
    const hasAnyData = isBackendReport || !!localSummary;

    /* ── no data at all ── */
    if (!hasAnyData) {
        return (
            <div className="rp-root">
                <style>{CSS}</style>
                <header className="rp-top">
                    <div className="rp-brand">Nex<span>Hire</span></div>
                </header>
                <div className="rp-shell">
                    <div className="rp-empty">
                        <div className="rp-empty-icon">📋</div>
                        <div className="rp-empty-title">No Report Found</div>
                        <p className="rp-empty-sub">
                            Complete an interview first to generate your evaluation report.
                        </p>
                        <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
                            <button
                                id="btn-start-interview-empty"
                                className="rp-btn rp-btn-primary"
                                onClick={() => navigate("/interview/setup")}
                            >
                                Start an Interview
                            </button>
                            <button
                                id="btn-dashboard-empty"
                                className="rp-btn"
                                onClick={() => navigate("/dashboard")}
                            >
                                Dashboard
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    /* ── derive display values ── */
    const data = isBackendReport ? report : localSummary;
    const scoring = isBackendReport ? (report.scoring || {}) : null;
    const overallScore = scoring ? scoring.overall_score : null;
    const dimScores = scoring ? (scoring.dimension_scores || {}) : null;
    const DIMS = ["relevance", "correctness", "completeness", "clarity"];
    const performanceMetrics = isBackendReport && report.performance_metrics
        ? report.performance_metrics
        : (data.performance_metrics || {});
    const cameraMetrics = performanceMetrics.camera && typeof performanceMetrics.camera === "object"
        ? performanceMetrics.camera
        : null;
    const voiceMetrics = performanceMetrics.voice && typeof performanceMetrics.voice === "object"
        ? performanceMetrics.voice
        : null;
    const confidenceIndicator = calculateDeliveryConfidence(cameraMetrics, voiceMetrics);
    const hasPerformanceMetrics = !!(
        cameraMetrics || voiceMetrics
    );

    const strengths = isBackendReport ? (report.strengths || []) : [];
    const improvements = isBackendReport ? (report.improvements || []) : [];
    const missingPoints = isBackendReport ? (report.missing_points || []) : [];
    const answerDetails = isBackendReport ? (report.answer_details || []) : [];

    const role = data.role || "\u2014";
    const difficulty = data.difficulty || "\u2014";
    const interviewType = isBackendReport ? (data.interview_type || "\u2014") : (data.interviewType || "\u2014");
    const totalQ = isBackendReport ? (data.total_questions ?? "\u2014") : (data.totalQuestions ?? "\u2014");
    const answeredQ = isBackendReport ? (data.answered_questions ?? "\u2014") : (data.completedQuestions ?? "\u2014");

    const finishedAt = isBackendReport
        ? (data.completed_at || data.generated_at)
        : (data.finishedAt || null);
    const formattedDate = finishedAt
        ? new Date(finishedAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })
        : null;

    function fmtDuration(seconds) {
        if (!seconds && seconds !== 0) return null;
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m}m ${s}s`;
    }
    const duration = fmtDuration(data.durationSeconds);

    /* ─── PDF generator ─── */
    async function handleDownloadPDF() {
        setPdfLoading(true);
        try {
            const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
            const pageW = doc.internal.pageSize.getWidth();
            const pageH = doc.internal.pageSize.getHeight();
            const margin = 40;
            const contentW = pageW - margin * 2;

            /* ── colour palette ── */
            const C = {
                bg: [8, 11, 18],
                accent: [0, 201, 154],
                header: [10, 16, 24],
                text: [220, 229, 238],
                muted: [127, 144, 163],
                border: [30, 42, 56],
                amber: [245, 191, 104],
                red: [255, 130, 153],
                white: [255, 255, 255],
                rowEven: [12, 20, 32],
                rowOdd: [9, 15, 25],
            };

            /* ── helpers ── */
            const setFill = (rgb) => doc.setFillColor(...rgb);
            const setStroke = (rgb) => doc.setDrawColor(...rgb);
            const setTxt = (rgb) => doc.setTextColor(...rgb);

            function filledRect(x, y, w, h, rgb) {
                setFill(rgb);
                doc.rect(x, y, w, h, "F");
            }

            /* ── page background ── */
            filledRect(0, 0, pageW, pageH, C.bg);

            /* ── page header band ── */
            filledRect(0, 0, pageW, 60, C.header);
            setStroke(C.accent);
            doc.setLineWidth(2);
            doc.line(0, 60, pageW, 60);

            /* brand */
            doc.setFont("helvetica", "bold");
            doc.setFontSize(18);
            setTxt(C.white);
            doc.text("Nex", margin, 38);
            const nexW = doc.getTextWidth("Nex");
            setTxt(C.accent);
            doc.text("Hire", margin + nexW, 38);

            /* report label */
            doc.setFontSize(9);
            doc.setFont("helvetica", "normal");
            setTxt(C.muted);
            doc.text("INTERVIEW PERFORMANCE REPORT", pageW - margin, 30, { align: "right" });
            const genDate = new Date().toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
            doc.text(`Generated: ${genDate}`, pageW - margin, 44, { align: "right" });

            let y = 80; /* cursor after header */

            /* ── section title helper ── */
            function sectionTitle(label, emoji = "") {
                if (y > pageH - 100) { doc.addPage(); filledRect(0, 0, pageW, pageH, C.bg); y = margin; }
                doc.setFontSize(11);
                doc.setFont("helvetica", "bold");
                setTxt(C.accent);
                doc.text(`${emoji}  ${label}`.trim(), margin, y);
                y += 4;
                setStroke(C.border);
                doc.setLineWidth(0.5);
                doc.line(margin, y, pageW - margin, y);
                y += 12;
            }

            /* ── small text block helper (auto-wrap) ── */
            function textBlock(text, color = C.text, size = 9) {
                if (!text) return;
                doc.setFontSize(size);
                doc.setFont("helvetica", "normal");
                setTxt(color);
                const lines = doc.splitTextToSize(String(text), contentW);
                lines.forEach(line => {
                    if (y > pageH - margin) { doc.addPage(); filledRect(0, 0, pageW, pageH, C.bg); y = margin; }
                    doc.text(line, margin, y);
                    y += size * 1.55;
                });
                y += 4;
            }

            /* ── bullet list helper ── */
            function bulletList(items, color = C.text) {
                if (!Array.isArray(items) || items.length === 0) {
                    textBlock("None recorded.", C.muted);
                    return;
                }
                items.forEach(item => {
                    if (y > pageH - margin) { doc.addPage(); filledRect(0, 0, pageW, pageH, C.bg); y = margin; }
                    doc.setFontSize(9);
                    doc.setFont("helvetica", "normal");
                    setTxt(color);
                    const lines = doc.splitTextToSize(String(item), contentW - 14);
                    /* bullet dot */
                    setFill(color);
                    doc.circle(margin + 3, y - 2.5, 2, "F");
                    doc.text(lines, margin + 10, y);
                    y += lines.length * (9 * 1.55) + 3;
                });
                y += 4;
            }

            /* ════════════════════════════════════════════
               SECTION 1 — Candidate & Interview Details
            ════════════════════════════════════════════ */
            sectionTitle("Candidate & Interview Details");

            const detailRows = [
                ["Role / Position", role],
                ["Interview Type", interviewType !== "\u2014" ? interviewType : "—"],
                ["Difficulty", difficulty !== "\u2014" ? difficulty : "—"],
                ["Questions", `${answeredQ} answered / ${totalQ} total`],
                ["Duration", duration || "—"],
                ["Completed", formattedDate || "—"],
                ...(isBackendReport && report.session_id ? [["Session ID", report.session_id]] : []),
                ["Report Type", isBackendReport ? "AI-Evaluated" : "Local Summary (not AI-evaluated)"],
            ];

            autoTable(doc, {
                startY: y,
                head: [],
                body: detailRows,
                theme: "plain",
                margin: { left: margin, right: margin },
                columnStyles: {
                    0: { fontStyle: "bold", textColor: C.muted, cellWidth: 130, fontSize: 8.5 },
                    1: { fontStyle: "normal", textColor: C.text, fontSize: 8.5 },
                },
                styles: {
                    fillColor: C.rowEven,
                    lineColor: C.border,
                    lineWidth: 0.4,
                    cellPadding: 5,
                },
                alternateRowStyles: { fillColor: C.rowOdd },
            });
            y = doc.lastAutoTable.finalY + 20;

            /* ════════════════════════════════════════════
               SECTION 2 — Performance Summary
            ════════════════════════════════════════════ */
            if (isBackendReport && overallScore !== null) {
                sectionTitle("Performance Summary");

                /* score pill */
                const pct = scoring.percentage ?? Math.round((overallScore / 10) * 100);
                const rating = pct >= 80 ? "Excellent" : pct >= 60 ? "Good" : pct >= 40 ? "Average" : "Needs Improvement";
                const pillColor = overallScore >= 8 ? C.accent : overallScore >= 5 ? C.amber : C.red;

                filledRect(margin, y - 11, 160, 28, C.rowEven);
                doc.setFontSize(10);
                doc.setFont("helvetica", "bold");
                setTxt(pillColor);
                doc.text(`Overall Score: ${overallScore.toFixed(1)} / 10`, margin + 8, y + 4);

                doc.setFontSize(9);
                doc.setFont("helvetica", "normal");
                setTxt(pillColor);
                doc.text(`${pct}%  —  ${rating}`, margin + 170, y + 4);
                y += 26;

                if (scoring.message) textBlock(scoring.message, C.muted);

                /* dimension scores table */
                if (dimScores) {
                    const dimRows = DIMS
                        .filter(d => typeof dimScores[d] === "number")
                        .map(d => [
                            d.charAt(0).toUpperCase() + d.slice(1),
                            `${dimScores[d].toFixed(1)} / 10`,
                            `${Math.round(dimScores[d] * 10)}%`,
                        ]);

                    if (dimRows.length) {
                        autoTable(doc, {
                            startY: y,
                            head: [["Dimension", "Score", "Percentage"]],
                            body: dimRows,
                            theme: "plain",
                            margin: { left: margin, right: margin },
                            headStyles: { fillColor: C.header, textColor: C.accent, fontSize: 8.5, fontStyle: "bold", lineColor: C.border, lineWidth: 0.4 },
                            styles: { fillColor: C.rowEven, textColor: C.text, fontSize: 8.5, lineColor: C.border, lineWidth: 0.4, cellPadding: 5 },
                            alternateRowStyles: { fillColor: C.rowOdd },
                        });
                        y = doc.lastAutoTable.finalY + 20;
                    }
                }
            }

            /* ════════════════════════════════════════════
               SECTION 3 — Camera & Voice Performance
            ════════════════════════════════════════════ */
            if (cameraMetrics || voiceMetrics) {
                sectionTitle("Camera & Voice Performance");
                const metricRows = [
                    ["Eye Contact", cameraMetrics && typeof cameraMetrics.eye_contact_percentage === "number" ? `${cameraMetrics.eye_contact_percentage.toFixed(1)}%` : "Not available"],
                    ["Facing Camera", cameraMetrics && typeof cameraMetrics.facing_camera_percentage === "number" ? `${cameraMetrics.facing_camera_percentage.toFixed(1)}%` : "Not available"],
                    ["Valid Camera Samples", cameraMetrics?.valid_samples ?? "Not available"],
                    ["Speaking Pace", voiceMetrics && typeof voiceMetrics.words_per_minute === "number" ? `${voiceMetrics.words_per_minute.toFixed(1)} words/min` : "Not available"],
                    ["Words Analysed", voiceMetrics?.total_words ?? "Not available"],
                    ["Filler Words", voiceMetrics?.filler_word_count ?? "Not available"],
                    ["Delivery Confidence Indicator", confidenceIndicator === null ? "Not enough data" : `${confidenceIndicator}/100`],
                ];
                autoTable(doc, {
                    startY: y,
                    head: [["Metric", "Result"]],
                    body: metricRows,
                    theme: "plain",
                    margin: { left: margin, right: margin },
                    headStyles: { fillColor: C.header, textColor: C.accent, fontSize: 8.5, fontStyle: "bold", lineColor: C.border, lineWidth: 0.4 },
                    styles: { fillColor: C.rowEven, textColor: C.text, fontSize: 8.5, lineColor: C.border, lineWidth: 0.4, cellPadding: 5 },
                    alternateRowStyles: { fillColor: C.rowOdd },
                });
                y = doc.lastAutoTable.finalY + 20;
                textBlock("The delivery confidence indicator is a heuristic based on available camera and transcript-derived voice metrics; it is not a psychological assessment.", C.muted, 8);
            }

            /* ════════════════════════════════════════════
               SECTION 4 — Strengths
            ════════════════════════════════════════════ */
            if (isBackendReport && strengths.length > 0) {
                sectionTitle("Strengths");
                bulletList(strengths, C.accent);
            }

            /* ════════════════════════════════════════════
               SECTION 4 — Areas for Improvement
            ════════════════════════════════════════════ */
            if (isBackendReport && improvements.length > 0) {
                sectionTitle("Areas for Improvement");
                bulletList(improvements, C.amber);
            }

            /* ════════════════════════════════════════════
               SECTION 5 — Topics to Study / Missing Points
            ════════════════════════════════════════════ */
            if (isBackendReport && missingPoints.length > 0) {
                sectionTitle("Topics to Study");
                bulletList(missingPoints, C.red);
            }

            /* ════════════════════════════════════════════
               SECTION 6 — Question-by-Question Evaluation
            ════════════════════════════════════════════ */
            const qList = isBackendReport ? answerDetails : (Array.isArray(data.answers) ? data.answers : []);

            if (qList.length > 0) {
                sectionTitle(isBackendReport ? "Question-by-Question Evaluation" : "Submitted Answers");

                const tableBody = qList.map((detail, i) => {
                    const ev = detail.evaluation || {};
                    const qNum = detail.question_number ?? detail.questionNumber ?? (i + 1);
                    const qText = detail.question || "Question unavailable";
                    const ans = detail.transcript || "No answer recorded";
                    const score = typeof ev.score === "number" ? `${ev.score.toFixed(1)}/10` : (isBackendReport ? "—" : "N/A");
                    const feedback = isBackendReport
                        ? (ev.summary || [ev.strengths?.join("; "), ev.improvements?.join("; ")].filter(Boolean).join(" | ") || "—")
                        : "";
                    return [String(qNum), qText, ans, score, feedback].slice(0, isBackendReport ? 5 : 3);
                });

                const tableHead = isBackendReport
                    ? [["#", "Question", "Your Answer", "Score", "AI Feedback"]]
                    : [["#", "Question", "Your Answer"]];

                autoTable(doc, {
                    startY: y,
                    head: tableHead,
                    body: tableBody,
                    theme: "plain",
                    margin: { left: margin, right: margin },
                    headStyles: {
                        fillColor: C.header,
                        textColor: C.accent,
                        fontSize: 8.5,
                        fontStyle: "bold",
                        lineColor: C.border,
                        lineWidth: 0.4,
                    },
                    styles: {
                        fillColor: C.rowEven,
                        textColor: C.text,
                        fontSize: 8,
                        lineColor: C.border,
                        lineWidth: 0.4,
                        cellPadding: 5,
                        overflow: "linebreak",
                    },
                    alternateRowStyles: { fillColor: C.rowOdd },
                    columnStyles: {
                        0: { cellWidth: 22, halign: "center" },
                        1: { cellWidth: isBackendReport ? 130 : 200 },
                        2: { cellWidth: isBackendReport ? 130 : 240 },
                        ...(isBackendReport ? {
                            3: { cellWidth: 45, halign: "center", textColor: C.accent },
                            4: { cellWidth: "auto" },
                        } : {}),
                    },
                    didParseCell(data) {
                        /* colour the score cell by value */
                        if (isBackendReport && data.section === "body" && data.column.index === 3) {
                            const raw = qList[data.row.index];
                            const sc = raw?.evaluation?.score;
                            if (typeof sc === "number") {
                                data.cell.styles.textColor = sc >= 8 ? C.accent : sc >= 5 ? C.amber : C.red;
                            }
                        }
                    },
                });
                y = doc.lastAutoTable.finalY + 20;
            }

            /* ── footer on every page ── */
            const totalPages = doc.internal.getNumberOfPages();
            for (let p = 1; p <= totalPages; p++) {
                doc.setPage(p);
                filledRect(0, pageH - 30, pageW, 30, C.header);
                doc.setFontSize(8);
                doc.setFont("helvetica", "normal");
                setTxt(C.muted);
                doc.text("NexHire — AI-Powered Mock Interview Coach", margin, pageH - 12);
                doc.text(`Page ${p} of ${totalPages}`, pageW - margin, pageH - 12, { align: "right" });
            }

            /* ── save ── */
            const safeName = (role || "interview").replace(/[^a-z0-9]/gi, "_").toLowerCase();
            const dateStr = new Date().toISOString().slice(0, 10);
            doc.save(`nexhire_report_${safeName}_${dateStr}.pdf`);
        } catch (err) {
            console.error("PDF generation failed:", err);
            alert("Failed to generate PDF. Please try again.");
        } finally {
            setPdfLoading(false);
        }
    }

    return (
        <div className="rp-root">
            <style>{CSS}</style>

            {/* top bar */}
            <header className="rp-top">
                <div className="rp-brand">Nex<span>Hire</span></div>
                <div className="rp-topright">
                    <button
                        id="btn-dashboard-top"
                        className="rp-btn"
                        onClick={() => navigate("/dashboard")}
                    >
                        ← Dashboard
                    </button>
                    <button
                        id="btn-download-pdf-top"
                        className="rp-btn rp-btn-pdf"
                        onClick={handleDownloadPDF}
                        disabled={pdfLoading}
                        title="Download interview report as PDF"
                    >
                        {pdfLoading ? "\u23f3 Generating..." : "\u2b07\ufe0f Download PDF"}
                    </button>
                    <button
                        id="btn-new-interview-top"
                        className="rp-btn rp-btn-primary"
                        onClick={() => navigate("/interview/setup")}
                    >
                        New Interview
                    </button>
                </div>
            </header>

            <main className="rp-shell">

                {/* local-summary warning banner */}
                {!isBackendReport && (
                    <div className="rp-banner" role="status">
                        <span className="rp-banner-icon">⚠️</span>
                        <div className="rp-banner-text">
                            <strong>Local Summary — Not AI-Evaluated</strong>
                            This data was saved locally when the interview ended early or the
                            backend evaluation was unavailable. Scores and AI feedback have{" "}
                            <strong>not</strong> been generated. Complete a full interview to
                            receive an official AI-evaluated report.
                        </div>
                    </div>
                )}

                {/* hero */}
                <div className="rp-hero">
                    <div className="rp-eyebrow">
                        {isBackendReport ? "AI-Evaluated Interview Report" : "Interview Summary"}
                    </div>
                    <h1 className="rp-hero-title">{role} Interview</h1>
                    <p className="rp-hero-sub">
                        {isBackendReport
                            ? "Your personalised evaluation generated by NexHire AI"
                            : "Local session data recorded at the end of your interview"}
                    </p>
                    <div className="rp-hero-meta">
                        {interviewType !== "\u2014" && <span className="rp-chip">🎯 {interviewType}</span>}
                        {difficulty !== "\u2014" && <span className="rp-chip">⚡ {difficulty}</span>}
                        {totalQ !== "\u2014" && (
                            <span className="rp-chip">📝 {answeredQ} / {totalQ} Questions</span>
                        )}
                        {duration && <span className="rp-chip">⏱️ {duration}</span>}
                        {formattedDate && <span className="rp-chip">📅 {formattedDate}</span>}
                    </div>
                </div>

                {/* overall score + dimension bars */}
                {isBackendReport && overallScore !== null && (
                    <div className="rp-score-section">
                        <Ring score={overallScore} />
                        <div>
                            <div style={{ fontSize: 11, color: "#7f90a3", marginBottom: 10, textTransform: "uppercase", letterSpacing: ".8px" }}>
                                Overall Score — {scoring.percentage ?? "\u2014"}%
                            </div>
                            {dimScores && (
                                <div className="rp-dims">
                                    {DIMS.filter(d => typeof dimScores[d] === "number").map(d => (
                                        <DimBar key={d} label={d} value={dimScores[d]} />
                                    ))}
                                </div>
                            )}
                            {scoring.message && (
                                <p style={{ fontSize: 10, color: "#5e7080", margin: "10px 0 0" }}>
                                    {scoring.message}
                                </p>
                            )}
                        </div>
                    </div>
                )}



                {/* local summary stats — no fabricated scores */}
                {!isBackendReport && (
                    <div className="rp-card">
                        <div className="rp-cardhead">
                            <span className="rp-cardhead-icon" style={{ background: "#0f1e2e" }}>📊</span>
                            <span className="rp-cardhead-title">Session Overview</span>
                        </div>
                        <div className="rp-cardbody">
                            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(140px,1fr))", gap: 10 }}>
                                {[
                                    ["Questions Answered", `${answeredQ} / ${totalQ}`],
                                    ["Duration", duration || "\u2014"],
                                    ["Difficulty", difficulty],
                                    ["Type", interviewType],
                                    ["Warnings", data.warnings ?? "\u2014"],
                                    ["Status", data.endReason || "Ended by candidate"],
                                ].map(([label, val]) => (
                                    <div key={label} style={{ padding: "8px 10px", border: "1px solid #1d2c3a", borderRadius: 6, background: "#09111c" }}>
                                        <div style={{ fontSize: 10, color: "#7f90a3", marginBottom: 3 }}>{label}</div>
                                        <div style={{ fontSize: 12, fontWeight: 600 }}>{val}</div>
                                    </div>
                                ))}
                            </div>
                            {data.note && (
                                <p style={{ fontSize: 10, color: "#5e7080", marginTop: 12, lineHeight: 1.6 }}>
                                    {data.note}
                                </p>
                            )}
                        </div>
                    </div>
                )}

                {/* strengths */}
                {isBackendReport && strengths.length > 0 && (
                    <div className="rp-card">
                        <div className="rp-cardhead">
                            <span className="rp-cardhead-icon" style={{ background: "#0a1f17" }}>✅</span>
                            <span className="rp-cardhead-title">Strengths</span>
                        </div>
                        <div className="rp-cardbody">
                            <FeedbackList items={strengths} variant="green" />
                        </div>
                    </div>
                )}

                {/* improvements */}
                {isBackendReport && improvements.length > 0 && (
                    <div className="rp-card">
                        <div className="rp-cardhead">
                            <span className="rp-cardhead-icon" style={{ background: "#1a1500" }}>💡</span>
                            <span className="rp-cardhead-title">Areas for Improvement</span>
                        </div>
                        <div className="rp-cardbody">
                            <FeedbackList items={improvements} variant="amber" />
                        </div>
                    </div>
                )}

                {/* topics to study (missing_points) */}
                {isBackendReport && missingPoints.length > 0 && (
                    <div className="rp-card">
                        <div className="rp-cardhead">
                            <span className="rp-cardhead-icon" style={{ background: "#1e0d12" }}>🔍</span>
                            <span className="rp-cardhead-title">Topics to Study</span>
                        </div>
                        <div className="rp-cardbody">
                            <FeedbackList items={missingPoints} variant="red" />
                        </div>
                    </div>
                )}

                {/* answer-by-answer accordion */}
                {isBackendReport && answerDetails.length > 0 && (
                    <div className="rp-card">
                        <div className="rp-cardhead">
                            <span className="rp-cardhead-icon" style={{ background: "#101828" }}>📋</span>
                            <span className="rp-cardhead-title">Answer-by-Answer Evaluation</span>
                        </div>
                        <div className="rp-cardbody">
                            {answerDetails.map((detail, i) => (
                                <AnswerCard key={i} detail={detail} />
                            ))}
                        </div>
                    </div>
                )}

                {/* local: show raw answers without scores */}
                {!isBackendReport && Array.isArray(data.answers) && data.answers.length > 0 && (
                    <div className="rp-card">
                        <div className="rp-cardhead">
                            <span className="rp-cardhead-icon" style={{ background: "#101828" }}>📋</span>
                            <span className="rp-cardhead-title">Submitted Answers (No AI Evaluation)</span>
                        </div>
                        <div className="rp-cardbody">
                            {data.answers.map((ans, i) => (
                                <div key={i} className="rp-answer" style={{ marginBottom: 10 }}>
                                    <div style={{ padding: "10px 14px", background: "#0b121e" }}>
                                        <div className="rp-answer-qlabel">Question {ans.questionNumber || i + 1}</div>
                                        <div className="rp-answer-q">{ans.question || "Question unavailable"}</div>
                                    </div>
                                    {ans.transcript && (
                                        <div style={{ padding: "10px 14px", background: "#080e19", borderTop: "1px solid #1a2838" }}>
                                            <div className="rp-sub">Your Answer</div>
                                            <div className="rp-transcript-box">{ans.transcript}</div>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* action buttons */}
                <div className="rp-actions">
                    <button
                        id="btn-new-interview-bottom"
                        className="rp-btn rp-btn-primary"
                        onClick={() => navigate("/interview/setup")}
                    >
                        Start Another Interview
                    </button>
                    <button
                        id="btn-download-pdf-bottom"
                        className="rp-btn rp-btn-pdf"
                        onClick={handleDownloadPDF}
                        disabled={pdfLoading}
                        title="Download interview report as PDF"
                    >
                        {pdfLoading ? "\u23f3 Generating PDF..." : "\u2b07\ufe0f Download PDF"}
                    </button>
                    <button
                        id="btn-dashboard-bottom"
                        className="rp-btn"
                        onClick={() => navigate("/dashboard")}
                    >
                        ← Back to Dashboard
                    </button>
                </div>

                {/* footer */}
                <footer className="rp-footer">
                    <span>NexHire Interview Platform</span>
                    {isBackendReport && report.session_id && (
                        <span>Session: {report.session_id}</span>
                    )}
                    {formattedDate && <span>Completed {formattedDate}</span>}
                </footer>
            </main>
        </div>
    );
}

export default InterviewReport;