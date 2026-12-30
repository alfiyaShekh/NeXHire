
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

const API = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";
const MAX_WARNINGS = 3;
const GRACE_MS = 4000;

const CSS = `
.ir-root,.ir-root *{box-sizing:border-box}
.ir-root{min-height:100vh;background:#080b12;color:#dce5ee;font:10px/1.45 Inter,system-ui,sans-serif}
.ir-muted{color:#78899c}.ir-green{color:#00c99a}
.ir-top{min-height:42px;padding:8px 13px;display:flex;align-items:center;justify-content:space-between;gap:10px;background:#0a1018;border-bottom:1px solid #202a36}
.ir-brand{font-size:13px;font-weight:750}.ir-brand span{color:#00c99a}
.ir-topright{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
.ir-btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;border:1px solid #273442;border-radius:4px;background:#111a25;color:#d6e0ea;padding:5px 8px;font:inherit;cursor:pointer;transition:border-color .15s,background .15s}
.ir-btn:hover{border-color:#00a982}.ir-btn:disabled{opacity:.4;cursor:not-allowed}
.ir-primary{background:#00b889;color:#06130f;border-color:#00b889}
.ir-danger{background:#211219;color:#ff9eaa;border-color:#63303a}
.ir-pill{display:inline-flex;align-items:center;gap:4px;padding:3px 6px;border:1px solid #293541;border-radius:20px;font-size:8px;color:#9eafbf}
.ir-warnpill{border-color:#6b4a1e;color:#f5bf68}.ir-critical{border-color:#63303a!important;color:#ff9eaa!important}
.ir-dot{width:5px;height:5px;border-radius:50%;background:#00c99a;display:inline-block}
.ir-shell{width:100%;max-width:1420px;margin:auto;padding:9px 13px 14px}
.ir-alert{padding:6px 8px;border:1px solid #25352f;border-radius:5px;background:#0c1715;display:flex;align-items:center;justify-content:space-between;gap:7px;margin-bottom:8px;color:#a5b8b2}
.ir-alert strong{color:#00c99a}
.ir-heading{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:8px}
.ir-eyebrow{font-size:8px;letter-spacing:.8px;text-transform:uppercase;color:#00c99a}
.ir-title{font-size:14px;font-weight:700;margin:3px 0}.ir-subtitle{font-size:9px;color:#7f90a3}
.ir-progress-wrap{width:155px;flex-shrink:0}.ir-progress-label{display:flex;justify-content:space-between;color:#8392a3;font-size:8px;margin-bottom:3px}
.ir-progress{height:3px;border-radius:5px;background:#202b37;overflow:hidden}.ir-progress>div{height:100%;background:#00c99a}
.ir-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px}
.ir-card{min-width:0;background:#0b121a;border:1px solid #202b37;border-radius:6px;overflow:hidden}
.ir-cardhead{min-height:31px;padding:6px 8px;display:flex;align-items:center;justify-content:space-between;gap:6px;border-bottom:1px solid #1e2934}
.ir-cardtitle{font-size:9px;font-weight:650}.ir-body{padding:8px}
.ir-question{min-height:82px;padding:9px;border:1px solid #203b35;border-radius:5px;background:linear-gradient(130deg,#10211e,#0b131c 75%)}
.ir-qmeta{font-size:8px;color:#00c99a;text-transform:uppercase;margin-bottom:5px}
.ir-question h2{font-size:12px;line-height:1.5;font-weight:650;margin:0 0 5px}
.ir-question p{font-size:9px;color:#8b9bac;margin:0}
.ir-sectionhead{display:flex;align-items:center;justify-content:space-between;gap:6px;margin:9px 0 5px}
.ir-recorder{min-height:42px;padding:7px;display:flex;align-items:center;gap:8px;border:1px solid #202b36;background:#080e15;border-radius:5px}
.ir-recicon{width:25px;height:25px;display:grid;place-items:center;background:#10271f;border-radius:5px;color:#00c99a}
.ir-time{font-size:13px;font-weight:700}.ir-recstatus{font-size:9px;color:#7d8da0}
.ir-controls{display:flex;gap:5px;margin-top:6px}.ir-controls .ir-btn{flex:1}

/* ── Question navigator ── */
.ir-qnav{display:flex;flex-wrap:wrap;gap:4px;margin:7px 0 5px}
.ir-qnav-btn{width:24px;height:24px;border-radius:4px;border:1px solid #273442;background:#111a25;color:#9eafbf;font:inherit;font-size:9px;font-weight:600;cursor:pointer;display:grid;place-items:center;transition:border-color .12s,background .12s}
.ir-qnav-btn:hover{border-color:#00a982;background:#0e1e16}
.ir-qnav-answered{background:#08221a;border-color:#00c99a44;color:#00c99a}
.ir-qnav-current{background:#00b889;border-color:#00b889;color:#06130f}
.ir-qnav-skipped{background:#1a1300;border-color:#f5bf6844;color:#f5bf68}
.ir-qnav-legend{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:6px}
.ir-qnav-legend-item{display:flex;align-items:center;gap:4px;font-size:8px;color:#8392a3}
.ir-qnav-dot{width:8px;height:8px;border-radius:2px}

/* ── Nav row ── */
.ir-nav{display:flex;align-items:center;justify-content:space-between;gap:5px;margin-top:8px}
.ir-nav-center{display:flex;align-items:center;gap:5px}
.ir-counter{font-size:8px;color:#8291a3}
.ir-camera{aspect-ratio:16/9;max-height:260px;position:relative;display:grid;place-items:center;background:#05090e;border:1px solid #1d2833;border-radius:5px;overflow:hidden}
.ir-camera video{width:100%;height:100%;object-fit:cover;transform:scaleX(-1)}
.ir-placeholder{text-align:center;padding:12px;color:#8090a2}
.ir-placeholder strong{display:block;color:#d6e0e9;margin:5px 0}
.ir-overlay{position:absolute;bottom:6px;left:6px;right:6px;display:flex;justify-content:space-between;gap:5px}
.ir-overlaygroup{display:flex;gap:4px}
.ir-camera-warning{position:absolute;left:8px;top:7px;z-index:4;color:#ff3b3b;font-size:11px;font-weight:600;text-shadow:0 1px 2px #000;pointer-events:none}
.ir-meter-label{display:flex;justify-content:space-between;margin-top:8px;font-size:9px;color:#8595a7}
.ir-meter{height:3px;margin-top:4px;background:#1b2833;overflow:hidden}.ir-meter>div{height:100%;background:#00c99a}
.ir-device-row{display:flex;gap:5px;margin-top:7px}.ir-device-row .ir-btn{flex:1}
.ir-note{font-size:9px;line-height:1.5;color:#708196;margin:7px 0 0}
.ir-panel{margin-top:7px;padding:7px;border:1px solid #202b37;border-radius:5px;background:#0a1118}
.ir-panel-head{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:5px}
.ir-panel-title{font-size:9px;font-weight:650}.ir-panel audio{display:block;width:100%;height:28px}
.ir-transcript-body{min-height:24px;max-height:90px;overflow-y:auto;white-space:pre-wrap;font-size:9px;line-height:1.5}
.ir-empty{font-size:9px;color:#738498}.ir-panel-error{margin-top:5px;color:#ff9eaa;font-size:9px}
.ir-panel-foot{margin-top:4px;font-size:8px;color:#65768a}
.ir-bottom{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:8px}
.ir-metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}
.ir-metric{padding:7px;border:1px solid #1d2934;background:#0a1118;border-radius:5px}
.ir-metric-label{font-size:9px;color:#8293a5;margin-bottom:3px}.ir-metric-value{font-size:10px;font-weight:600}
.ir-loglist{display:flex;flex-direction:column;gap:6px;max-height:105px;overflow:auto}
.ir-log{display:flex;gap:6px;font-size:9px;color:#a4b2c1}.ir-logtime{color:#687c90;white-space:nowrap}
.ir-tips{padding-left:14px;margin:0;color:#9cabb9;font-size:9px;line-height:1.85}
.ir-footer{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:8px;color:#65768a;margin-top:10px}
.ir-backdrop{position:fixed;inset:0;z-index:50;display:grid;place-items:center;padding:15px;background:#02060bdc}
.ir-modal{width:min(420px,100%);padding:18px;border:1px solid #2a3745;border-radius:8px;background:#0b121a}
.ir-modal h3{font-size:13px;margin:0 0 7px}.ir-modal p{font-size:10px;line-height:1.6;color:#94a4b5;margin:0 0 12px}
.ir-modal-stat{display:flex;gap:10px;margin-bottom:12px;flex-wrap:wrap}
.ir-modal-stat-item{padding:6px 10px;border:1px solid #1e2c3a;border-radius:5px;background:#0a111c;font-size:10px}
.ir-modal-stat-item span{display:block;font-size:8px;color:#6f8097;margin-bottom:2px}
.ir-modal-stat-item strong{font-size:13px;font-weight:700}
.ir-modalactions{display:flex;justify-content:flex-end;gap:6px;flex-wrap:wrap}

/* Unanswered review panel inside modal */
.ir-review-list{display:flex;flex-wrap:wrap;gap:5px;margin:8px 0 12px}
.ir-review-q{padding:3px 8px;border:1px solid #5c4a1e44;border-radius:4px;background:#1a130080;color:#f5bf68;font-size:9px;cursor:pointer;font:inherit}
.ir-review-q:hover{background:#261d00;border-color:#f5bf68}

.ir-break{position:fixed;inset:0;z-index:40;background:#070b12f5;display:grid;place-content:center;justify-items:center;text-align:center;padding:20px}
.ir-break h2{font-size:18px}.ir-break p{max-width:300px;color:#93a3b5}
@media(max-width:760px){.ir-grid{grid-template-columns:1fr}.ir-bottom{grid-template-columns:1fr 1fr}.ir-bottom>:last-child{grid-column:1/-1}}
@media(max-width:480px){.ir-heading{flex-direction:column;align-items:flex-start}.ir-progress-wrap{width:100%}.ir-bottom{grid-template-columns:1fr}.ir-bottom>:last-child{grid-column:auto}.ir-top{flex-wrap:wrap}.ir-alert{align-items:flex-start}}
`;

function Icon({ name, size = 12 }) {
    const shapes = {
        camera: <><rect x="3" y="6" width="13" height="12" rx="2" /><path d="m16 10 5-3v10l-5-3z" /></>,
        mic: <><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v4m-4 0h8" /></>,
        stop: <rect x="6" y="6" width="12" height="12" rx="2" />,
        play: <path d="m7 4 13 8-13 8z" />,
        pause: <><path d="M7 4h4v16H7z" /><path d="M15 4h4v16h-4z" /></>,
        next: <><path d="M5 5v14l11-7z" /><path d="M19 5v14" /></>,
        prev: <><path d="M19 19V5L8 12z" /><path d="M5 19V5" /></>,
        clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
        eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>,
        expand: <path d="M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m8 0h3a2 2 0 0 0 2-2v-3" />,
        close: <path d="m18 6-12 12M6 6l12 12" />,
        shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z" /><path d="m9 12 2 2 4-4" /></>,
        phone: <><rect x="7" y="2" width="10" height="20" rx="2" /><path d="M11 18h2" /></>,
        monitor: <><rect x="3" y="4" width="18" height="13" rx="2" /><path d="M8 21h8m-4-4v4" /></>,
        alert: <><path d="M12 3 2 21h20z" /><path d="M12 9v4m0 4h.01" /></>,
        check: <path d="m5 13 4 4L19 7" />,
        skip: <><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></>,
    };
    return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{shapes[name] || shapes.monitor}</svg>;
}

const fmt = (seconds) => {
    const s = Math.max(0, seconds);
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

function loadSetup() {
    try { return JSON.parse(sessionStorage.getItem("nexhire_interview_setup") || "{}"); }
    catch { return {}; }
}

function loadQuestions() {
    try {
        const value = JSON.parse(sessionStorage.getItem("nexhire_interview_questions") || "[]");
        return Array.isArray(value) ? value : [];
    } catch { return []; }
}

function pickMimeType() {
    if (typeof MediaRecorder === "undefined" || !MediaRecorder.isTypeSupported) return "";
    const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/mp4"];
    return candidates.find((type) => MediaRecorder.isTypeSupported(type)) || "";
}

/* ─── question navigator status legend ─── */
function NavLegend() {
    return (
        <div className="ir-qnav-legend">
            {[
                ["#08221a", "#00c99a44", "#00c99a", "Answered"],
                ["#00b889", "#00b889", "#06130f", "Current"],
                ["#1a1300", "#f5bf6844", "#f5bf68", "Skipped"],
                ["#111a25", "#273442", "#9eafbf", "Not visited"],
            ].map(([bg, border, color, label]) => (
                <span key={label} className="ir-qnav-legend-item">
                    <span className="ir-qnav-dot" style={{ background: bg, border: `1px solid ${border}` }} />
                    {label}
                </span>
            ))}
        </div>
    );
}

export default function InterviewRoom() {
    const navigate = useNavigate();

    const videoRef = useRef(null);
    const streamRef = useRef(null);
    const recorderRef = useRef(null);
    const chunksRef = useRef([]);
    const animationRef = useRef(null);
    const recordingStartedRef = useRef(0);
    const recordingSecondsRef = useRef(0);
    const blobUrlRef = useRef(null);
    const sessionStartRef = useRef(Date.now());
    const mountedAtRef = useRef(Date.now());
    const questionIndexRef = useRef(0);
    const cameraOnRef = useRef(true);
    const micOnRef = useRef(true);
    const awayRef = useRef(false);
    const warningsRef = useRef(0);
    const finishedRef = useRef(false);
    const finishRef = useRef(() => { });
    const recognitionRef = useRef(null);
    const transcriptBaseRef = useRef("");
    const transcriptionActiveRef = useRef(false);
    const recordingActiveRef = useRef(false);
    const frameBusyRef = useRef(false);
    // Aggregated observations for the final report. These are sample-based metrics,
    // not a claim about a candidate's internal confidence or intent.
    const cameraMetricsRef = useRef({
        eyeContactValid: 0,
        eyeContactPositive: 0,
        headPoseValid: 0,
        facingCameraPositive: 0,
        samples: 0,
    });
    const voiceMetricsRef = useRef({
        analyzedAnswers: 0,
        totalWords: 0,
        totalDurationSeconds: 0,
        fillerWords: 0,
    });
    const submittedVoiceMetricQuestionsRef = useRef(new Set());
    const submittingRef = useRef(false);
    const reportSubmittingRef = useRef(false);
    const endEarlySubmittingRef = useRef(false);
    const previousFaceViolationRef = useRef(false);
    const fullscreenWasActiveRef = useRef(false);
    const violationBusyRef = useRef(false);

    const [setup] = useState(loadSetup);
    const [sessionId] = useState(() => sessionStorage.getItem("nexhire_interview_session_id") || "");
    const [stream, setStream] = useState(null);
    const [questionIndex, setQuestionIndex] = useState(0);
    const [questions, setQuestions] = useState(loadQuestions);
    const [questionsLoading, setQuestionsLoading] = useState(() => loadQuestions().length === 0);
    const [questionsError, setQuestionsError] = useState("");
    const [answerSubmitting, setAnswerSubmitting] = useState(false);
    const [reportSubmitting, setReportSubmitting] = useState(false);
    const [pendingTranscriptions, setPendingTranscriptions] = useState(new Set());
    const [answerError, setAnswerError] = useState("");
    const [answerEvaluation, setAnswerEvaluation] = useState(null);
    const [elapsed, setElapsed] = useState(0);
    const [recordingSeconds, setRecordingSeconds] = useState(0);
    const [cameraOn, setCameraOn] = useState(true);
    const [micOn, setMicOn] = useState(true);
    const [recording, setRecording] = useState(false);
    const [recordingPaused, setRecordingPaused] = useState(false);
    const [recordedBlob, setRecordedBlob] = useState(null);
    const [recordedUrl, setRecordedUrl] = useState("");
    const [showPlayback, setShowPlayback] = useState(false);
    const [showTranscript, setShowTranscript] = useState(true);
    const [liveTranscript, setLiveTranscript] = useState("");
    const [transcriptionStatus, setTranscriptionStatus] = useState("idle");
    const [transcriptionError, setTranscriptionError] = useState("");
    const [micLevel, setMicLevel] = useState(0);
    const [deviceError, setDeviceError] = useState("");
    const [logs, setLogs] = useState([]);
    const [showBreak, setShowBreak] = useState(false);
    const [showEndConfirm, setShowEndConfirm] = useState(false);
    const [showWarning, setShowWarning] = useState(false);
    const [warnings, setWarnings] = useState(() => {
        const saved = Number(sessionStorage.getItem("nexhire_proctoring_warnings") || 0);
        return Number.isFinite(saved) ? Math.max(0, Math.min(MAX_WARNINGS, saved)) : 0;
    });
    const [tipsVisible, setTipsVisible] = useState(true);
    const [fullscreen, setFullscreen] = useState(false);
    // answers: { [questionIndex]: { transcript, evaluation, submittedAt, audioSize, ... } }
    const [answers, setAnswers] = useState({});
    // visited: set of question indices that have been *submitted* to backend (have evaluation)
    const [submitted, setSubmitted] = useState(new Set());
    // skipped: indices that the user clicked Skip on (and have not been answered)
    const [skipped, setSkipped] = useState(new Set());
    const [monitorStatus, setMonitorStatus] = useState("Connecting to AI...");
    const [visionData, setVisionData] = useState(null);
    const [backendError, setBackendError] = useState("");
    const [endEarlyLoading, setEndEarlyLoading] = useState(false);
    const [endEarlyError, setEndEarlyError] = useState("");
    // unanswered review panel inside submit-confirm modal
    const [showSubmitGuard, setShowSubmitGuard] = useState(false);

    const interviewType = ["Technical", "HR", "Mixed"].includes(setup.interviewType)
        ? setup.interviewType
        : ["Technical", "HR", "Mixed"].includes(setup.type) ? setup.type : "Mixed";
    const role = setup.customRole || setup.role || "General Interview";
    const experience = setup.experience || setup.experienceLevel || "Entry Level";
    const difficulty = setup.difficulty || "Medium";
    const questionCount = questions.length || Math.max(5, Math.min(20, Number(setup.questionCount) || 10));
    const progress = questions.length ? Math.round(((submitted.size) / questions.length) * 100) : 0;

    const detectedFaceCount = Number(visionData?.face_count ?? visionData?.candidate?.face_count ?? 0);
    const candidateStatus = String(visionData?.candidate?.status || "");
    const cameraWarning = !cameraOn || !stream || !visionData ? null
        : detectedFaceCount >= 2 || candidateStatus === "MULTIPLE_FACES_DETECTED"
            ? { title: `MULTIPLE FACES DETECTED (${Math.max(detectedFaceCount, 2)})`, detail: "Please remain alone in the frame." }
            : candidateStatus === "DIFFERENT_PERSON_DETECTED"
                ? { title: "DIFFERENT PERSON DETECTED", detail: "The original candidate must return. Identity will not be switched." }
                : detectedFaceCount === 0 || candidateStatus === "CANDIDATE_NOT_DETECTED"
                    ? { title: "FACE NOT DETECTED", detail: "Move into camera view." }
                    : candidateStatus === "CANDIDATE_UNCERTAIN"
                        ? { title: "CANDIDATE VERIFICATION REQUIRED", detail: "Hold still while your identity is checked." }
                        : null;

    useEffect(() => { questionIndexRef.current = questionIndex; }, [questionIndex]);
    useEffect(() => { cameraOnRef.current = cameraOn; }, [cameraOn]);
    useEffect(() => { micOnRef.current = micOn; }, [micOn]);
    useEffect(() => { warningsRef.current = warnings; sessionStorage.setItem("nexhire_proctoring_warnings", String(warnings)); }, [warnings]);

    // Keep answer feedback in sync while Gemini evaluates submitted transcripts.
    // The transcript is already safely stored in MongoDB; this only refreshes status/results.
    useEffect(() => {
        if (!sessionId) return undefined;
        let active = true;
        const refreshEvaluations = async () => {
            try {
                const response = await fetch(
                    `${API}/api/interview/${encodeURIComponent(sessionId)}/evaluations`,
                );
                if (!response.ok) return;
                const data = await response.json();
                if (!active || !Array.isArray(data.answers)) return;

                setAnswers((old) => {
                    const next = { ...old };
                    for (const item of data.answers) {
                        const index = Number(item.question_number) - 1;
                        if (!Number.isInteger(index) || index < 0) continue;
                        next[index] = {
                            ...(next[index] || {}),
                            evaluation: item.evaluation || null,
                            evaluationStatus: item.evaluation_status || "pending",
                            evaluationError: item.evaluation_error || "",
                        };
                    }
                    return next;
                });
                setSubmitted((old) => {
                    const next = new Set(old);
                    data.answers.forEach((item) => {
                        const index = Number(item.question_number) - 1;
                        if (Number.isInteger(index) && index >= 0) next.add(index);
                    });
                    return next;
                });

                const current = data.answers.find(
                    (item) => Number(item.question_number) === questionIndexRef.current + 1,
                );
                if (current) {
                    setAnswerEvaluation({
                        ...(current.evaluation || {}),
                        evaluation_status: current.evaluation_status || "pending",
                        evaluation_error: current.evaluation_error || null,
                    });
                }
            } catch {
                // Polling is best-effort; the submission itself is already persisted.
            }
        };

        refreshEvaluations();
        const timer = window.setInterval(refreshEvaluations, 1800);
        return () => {
            active = false;
            window.clearInterval(timer);
        };
    }, [sessionId]);

    const addLog = useCallback((message) => {
        const time = fmt(Math.floor((Date.now() - sessionStartRef.current) / 1000));
        setLogs((old) => [{ id: `${Date.now()}-${Math.random()}`, time, message }, ...old].slice(0, 30));
    }, []);

    // Persist every proctoring violation on the backend and in this browser session.
    const recordViolation = useCallback(async (eventType, details = "") => {
        if (finishedRef.current || violationBusyRef.current) return;
        violationBusyRef.current = true;
        const eventId = `${sessionId || "session"}-${eventType}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
        let nextCount = Math.min(MAX_WARNINGS, warningsRef.current + 1);
        let terminated = nextCount >= MAX_WARNINGS;
        try {
            const response = await fetch(`${API}/api/interview/${encodeURIComponent(sessionId)}/violation`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ event_id: eventId, event_type: eventType, details }),
            });
            const data = await response.json().catch(() => ({}));
            if (response.ok) {
                nextCount = Math.max(0, Math.min(MAX_WARNINGS, Number(data.warning_count ?? nextCount)));
                terminated = Boolean(data.terminated) || nextCount >= MAX_WARNINGS;
            } else {
                addLog(`Backend could not persist ${eventType} warning (HTTP ${response.status}); keeping a local count.`);
            }
        } catch {
            addLog(`Backend unavailable while saving ${eventType} warning; keeping a local count.`);
        } finally {
            violationBusyRef.current = false;
        }
        warningsRef.current = nextCount;
        setWarnings(nextCount);
        sessionStorage.setItem("nexhire_proctoring_warnings", String(nextCount));
        addLog(`${details || eventType} — warning ${nextCount}/${MAX_WARNINGS}`);
        if (terminated) {
            finishedRef.current = true;
            try {
                await waitForEvaluations();
                const response = await fetch(`${API}/api/interview/${encodeURIComponent(sessionId)}/report`);
                const data = await response.json().catch(() => ({}));
                if (response.ok) sessionStorage.setItem("nexhire_interview_report", JSON.stringify(data.report || data));
            } catch { /* local summary below remains available */ }
            const localReport = {
                role, experience, interviewType, difficulty,
                totalQuestions: questions.length, completedQuestions: submitted.size,
                durationSeconds: elapsed,
                answers: Object.entries(answers).map(([index, answer]) => ({
                    questionNumber: Number(index) + 1,
                    question: questions[Number(index)] || "Question unavailable",
                    ...answer,
                })),
                attentionEvents: logs, warnings: nextCount, maxWarnings: MAX_WARNINGS,
                endReason: `Interview terminated after ${MAX_WARNINGS} proctoring warnings (${eventType}).`,
                monitoringStatus: monitorStatus, visionResults: visionData,
                visionBackendError: backendError || null, finishedAt: new Date().toISOString(),
            };
            sessionStorage.setItem("nexhire_interview_local_summary", JSON.stringify(localReport));
            if (document.fullscreenElement) document.exitFullscreen().catch(() => { });
            localStorage.setItem("nexhire_last_interview_completed", new Date().toISOString());
            navigate("/interview/report", { replace: true });
        } else {
            setShowWarning(true);
        }
    }, [sessionId, addLog, role, experience, interviewType, difficulty, questions, submitted, answers, elapsed, logs, monitorStatus, visionData, backendError, navigate]);

    useEffect(() => {
        if (!sessionId) {
            setQuestionsError("No active interview session was found. Return to Interview Setup and start again.");
            setQuestionsLoading(false);
            return;
        }
        if (!questions.length) {
            setQuestionsError("No questions were found for this session. Return to Interview Setup and start again.");
            setQuestionsLoading(false);
            return;
        }
        setQuestionsLoading(false);
        addLog(`Loaded ${questions.length} questions from the interview session`);
    }, [sessionId, questions.length, addLog]);

    useEffect(() => {
        const id = window.setInterval(() => setElapsed((v) => v + 1), 1000);
        return () => window.clearInterval(id);
    }, []);

    const connectDevices = useCallback(async () => {
        if (!navigator.mediaDevices?.getUserMedia) {
            setDeviceError("Camera access is not supported by this browser.");
            return null;
        }
        try {
            const next = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
            streamRef.current?.getTracks().forEach((track) => track.stop());
            next.getVideoTracks().forEach((track) => { track.enabled = cameraOnRef.current; });
            next.getAudioTracks().forEach((track) => { track.enabled = micOnRef.current; });
            streamRef.current = next;
            setStream(next);
            setDeviceError("");
            addLog("Camera and microphone connected");
            return next;
        } catch {
            setDeviceError("Camera/microphone permission failed. Allow access in browser settings and retry.");
            return null;
        }
    }, [addLog]);

    useEffect(() => {
        let alive = true;
        (async () => {
            try {
                if (!navigator.mediaDevices?.getUserMedia) throw new Error("Camera access is not supported.");
                const next = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
                if (!alive) { next.getTracks().forEach((track) => track.stop()); return; }
                next.getVideoTracks().forEach((track) => { track.enabled = cameraOnRef.current; });
                next.getAudioTracks().forEach((track) => { track.enabled = micOnRef.current; });
                streamRef.current = next;
                setStream(next);
                setDeviceError("");
                addLog("Camera and microphone connected");
            } catch {
                if (alive) setDeviceError("Camera/microphone permission failed. Allow access in browser settings and retry.");
            }
        })();
        return () => {
            alive = false;
            streamRef.current?.getTracks().forEach((track) => track.stop());
            if (animationRef.current) cancelAnimationFrame(animationRef.current);
            if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
        };
    }, []);

    useEffect(() => {
        if (!videoRef.current) return;
        videoRef.current.srcObject = stream || null;
        if (stream) videoRef.current.play?.().catch(() => { });
    }, [stream]);

    // Send webcam frames to the existing vision API.
    useEffect(() => {
        if (!cameraOn || !stream) {
            setMonitorStatus(cameraOn ? "Camera unavailable" : "Camera off");
            return;
        }
        let active = true;
        let canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");
        let intervalId;
        const sendFrame = async () => {
            const video = videoRef.current;
            if (!active || frameBusyRef.current || !video || !context ||
                video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA ||
                !video.videoWidth || !video.videoHeight) return;
            frameBusyRef.current = true;
            try {
                const width = Math.min(video.videoWidth, 480);
                const height = Math.round(video.videoHeight * width / video.videoWidth);
                canvas.width = width; canvas.height = height;
                context.drawImage(video, 0, 0, width, height);
                const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.75));
                if (!active || !blob) return;
                const formData = new FormData();
                formData.append("file", blob, "frame.jpg");
                const response = await fetch(`${API}/api/vision/frame`, { method: "POST", body: formData });
                if (!response.ok) throw new Error(`Vision API returned ${response.status}`);
                const payload = await response.json();
                if (!active) return;
                if (!payload.success || !payload.result) throw new Error("Vision API returned no analysis result.");
                setVisionData(payload.result);
                setBackendError("");
                const result = payload.result;
                const candidate = result.candidate;

                // Count only observations the backend marks as allowed for the locked candidate.
                if (candidate?.analysis_allowed) {
                    const metrics = cameraMetricsRef.current;
                    metrics.samples += 1;

                    const eye = result.eye_contact;
                    if (eye?.valid === true) {
                        metrics.eyeContactValid += 1;
                        const eyeState = String(eye.state || "").toLowerCase().replace(/[_-]+/g, " ");
                        if (eyeState.includes("contact") || eyeState.includes("looking at camera") || eyeState.includes("looking at screen") || eyeState.includes("direct")) {
                            metrics.eyeContactPositive += 1;
                        }
                    }

                    const head = result.head_pose;
                    if (head?.valid === true) {
                        metrics.headPoseValid += 1;
                        if (head.facing_camera === true) metrics.facingCameraPositive += 1;
                    }
                }
                setMonitorStatus(candidate?.analysis_allowed ? "AI monitoring active" : candidate?.status || "Detecting candidate...");
            } catch (error) {
                if (!active) return;
                setBackendError(error?.message || "Could not connect to the vision backend.");
                setMonitorStatus("Backend unavailable");
            } finally {
                frameBusyRef.current = false;
            }
        };
        setMonitorStatus("Connecting to AI...");
        intervalId = window.setInterval(sendFrame, 500);
        sendFrame();
        return () => {
            active = false;
            window.clearInterval(intervalId);
            canvas = null;
            frameBusyRef.current = false;
        };
    }, [cameraOn, stream]);

    useEffect(() => { stream?.getVideoTracks().forEach((track) => { track.enabled = cameraOn; }); }, [cameraOn, stream]);
    useEffect(() => { stream?.getAudioTracks().forEach((track) => { track.enabled = micOn; }); if (!micOn) setMicLevel(0); }, [micOn, stream]);

    // Microphone level meter.
    useEffect(() => {
        if (!micOn || !stream || !stream.getAudioTracks().length) return;
        let cancelled = false;
        let audioContext;
        try {
            audioContext = new (window.AudioContext || window.webkitAudioContext)();
            if (audioContext.state === "suspended") audioContext.resume().catch(() => { });
            const analyser = audioContext.createAnalyser();
            analyser.fftSize = 256;
            const source = audioContext.createMediaStreamSource(new MediaStream(stream.getAudioTracks()));
            source.connect(analyser);
            const data = new Uint8Array(analyser.frequencyBinCount);
            const tick = () => {
                if (cancelled) return;
                analyser.getByteTimeDomainData(data);
                let sum = 0;
                for (const value of data) sum += (value - 128) ** 2;
                setMicLevel(Math.min(100, Math.round(Math.sqrt(sum / data.length) * 2.5)));
                animationRef.current = requestAnimationFrame(tick);
            };
            tick();
        } catch { setMicLevel(0); }
        return () => {
            cancelled = true;
            if (animationRef.current) cancelAnimationFrame(animationRef.current);
            if (audioContext && audioContext.state !== "closed") audioContext.close().catch(() => { });
        };
    }, [micOn, stream]);

    // Tab/window focus violations: one event per away/return cycle.
    useEffect(() => {
        const handleLeave = () => {
            if (awayRef.current || finishedRef.current || Date.now() - mountedAtRef.current < GRACE_MS) return;
            awayRef.current = true;
            void recordViolation("TAB_SWITCH", "Left interview tab/window");
        };
        const handleReturn = () => {
            if (!awayRef.current || finishedRef.current) return;
            awayRef.current = false;
        };
        const onVisibility = () => document.hidden ? handleLeave() : handleReturn();
        document.addEventListener("visibilitychange", onVisibility);
        window.addEventListener("blur", handleLeave);
        window.addEventListener("focus", handleReturn);
        return () => {
            document.removeEventListener("visibilitychange", onVisibility);
            window.removeEventListener("blur", handleLeave);
            window.removeEventListener("focus", handleReturn);
        };
    }, [recordViolation]);

    // Count leaving fullscreen only when fullscreen was previously active.
    useEffect(() => {
        const fn = () => {
            const isFullscreen = Boolean(document.fullscreenElement);
            setFullscreen(isFullscreen);
            if (fullscreenWasActiveRef.current && !isFullscreen && !finishedRef.current && Date.now() - mountedAtRef.current >= GRACE_MS) {
                void recordViolation("FULLSCREEN_EXIT", "Exited fullscreen mode");
            }
            fullscreenWasActiveRef.current = isFullscreen;
        };
        document.addEventListener("fullscreenchange", fn);
        return () => document.removeEventListener("fullscreenchange", fn);
    }, [recordViolation]);

    // Multiple-face warning is recorded only on transition into the condition, not every frame.
    useEffect(() => {
        const multipleFaces = cameraOn && Boolean(stream) && (
            detectedFaceCount >= 2 || candidateStatus === "MULTIPLE_FACES_DETECTED"
        );
        if (multipleFaces && !previousFaceViolationRef.current && Date.now() - mountedAtRef.current >= GRACE_MS) {
            void recordViolation("MULTIPLE_FACES", `Multiple faces detected (${Math.max(detectedFaceCount, 2)})`);
        }
        previousFaceViolationRef.current = multipleFaces;
    }, [cameraOn, stream, detectedFaceCount, candidateStatus, recordViolation]);

    // Live transcription.
    const stopLiveTranscription = () => {
        transcriptionActiveRef.current = false;
        const recognition = recognitionRef.current;
        recognitionRef.current = null;
        if (recognition) { try { recognition.onend = null; recognition.stop(); } catch { } }
        setTranscriptionStatus("stopped");
    };

    const startLiveTranscription = () => {
        const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognitionAPI) {
            setTranscriptionStatus("unsupported");
            setTranscriptionError("Live transcription is not supported by this browser. You can still record your answer.");
            return;
        }
        if (recognitionRef.current) {
            try { recognitionRef.current.onend = null; recognitionRef.current.stop(); } catch { }
            recognitionRef.current = null;
        }
        setTranscriptionError("");
        setTranscriptionStatus("listening");
        transcriptionActiveRef.current = true;
        const recognition = new SpeechRecognitionAPI();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = "en-IN";
        recognition.onresult = (event) => {
            let interim = "";
            for (let i = event.resultIndex; i < event.results.length; i += 1) {
                const phrase = event.results[i][0]?.transcript?.trim();
                if (!phrase) continue;
                if (event.results[i].isFinal) {
                    transcriptBaseRef.current = `${transcriptBaseRef.current} ${phrase}`.trim();
                } else { interim += `${phrase} `; }
            }
            setLiveTranscript(`${transcriptBaseRef.current}${interim ? ` ${interim.trim()}` : ""}`.trim());
        };
        recognition.onerror = (event) => {
            if (event.error === "no-speech" || (event.error === "aborted" && !transcriptionActiveRef.current)) return;
            setTranscriptionError(event.error === "not-allowed"
                ? "Microphone permission for transcription was denied."
                : `Transcription error: ${event.error}. Audio recording can still continue.`);
            setTranscriptionStatus("error");
        };
        recognition.onend = () => {
            if (recognitionRef.current === recognition) recognitionRef.current = null;
            if (transcriptionActiveRef.current && recordingActiveRef.current) { startLiveTranscription(); }
            else if (!transcriptionActiveRef.current) { setTranscriptionStatus("stopped"); }
        };
        recognitionRef.current = recognition;
        try { recognition.start(); }
        catch {
            recognitionRef.current = null;
            transcriptionActiveRef.current = false;
            setTranscriptionStatus("error");
            setTranscriptionError("Could not start transcription. Audio recording can still continue.");
        }
    };

    const startRecording = async () => {
        if (answerSubmitting || pendingTranscriptions.has(questionIndexRef.current)) return;
        if (!micOn) { setDeviceError("Turn on the microphone before recording."); return; }
        if (typeof MediaRecorder === "undefined") { setDeviceError("Recording is not supported in this browser."); return; }
        let active = streamRef.current;
        let audioTracks = active ? active.getAudioTracks().filter((track) => track.readyState === "live") : [];
        if (!audioTracks.length) {
            active = await connectDevices();
            audioTracks = active ? active.getAudioTracks().filter((track) => track.readyState === "live") : [];
        }
        if (!audioTracks.length) { setDeviceError("No active microphone was found. Retry device access."); return; }
        audioTracks.forEach((track) => { track.enabled = true; });
        try {
            const audioStream = new MediaStream(audioTracks);
            const mimeType = pickMimeType();
            let recorder;
            try { recorder = mimeType ? new MediaRecorder(audioStream, { mimeType }) : new MediaRecorder(audioStream); }
            catch { recorder = new MediaRecorder(audioStream); }
            chunksRef.current = [];
            transcriptBaseRef.current = "";
            setLiveTranscript("");
            setTranscriptionError("");
            setTranscriptionStatus("starting");
            recorderRef.current = recorder;
            const qIndex = questionIndexRef.current;
            recorder.ondataavailable = (event) => { if (event.data?.size) chunksRef.current.push(event.data); };
            recorder.onerror = () => { setDeviceError("Recording error occurred. Retry device access."); setRecording(false); setRecordingPaused(false); };
            recorder.onstop = () => {
                recordingActiveRef.current = false;
                stopLiveTranscription();
                const blob = new Blob(chunksRef.current, { type: recorder.mimeType || mimeType || "audio/webm" });
                if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
                const url = URL.createObjectURL(blob);
                blobUrlRef.current = url;
                setRecordedBlob(blob);
                setRecordedUrl(url);
                setShowPlayback(true);
                setRecording(false);
                setRecordingPaused(false);
                setAnswers((old) => ({
                    ...old,
                    [qIndex]: {
                        ...(old[qIndex] || {}),
                        transcript: transcriptBaseRef.current.trim(),
                        audioSize: blob.size,
                        audioType: blob.type,
                        audioBlob: blob,
                        duration: recordingSecondsRef.current,
                        savedAt: new Date().toISOString(),
                    },
                }));
                addLog(`Answer recording saved for question ${qIndex + 1}`);
            };
            recorder.start(250);
            recordingActiveRef.current = true;
            startLiveTranscription();
            recordingStartedRef.current = Date.now();
            recordingSecondsRef.current = 0;
            setRecordingSeconds(0);
            setRecordedBlob(null);
            setRecordedUrl("");
            setShowPlayback(false);
            setRecording(true);
            setRecordingPaused(false);
            setDeviceError("");
            setAnswerError("");
            addLog(`Started recording answer ${qIndex + 1}`);
        } catch (error) {
            setDeviceError("Could not start recording. Retry device access.");
            addLog(`Recording failed${error?.name ? ` (${error.name})` : ""}`);
        }
    };

    useEffect(() => {
        if (!recording || recordingPaused) return;
        const id = window.setInterval(() => {
            const seconds = Math.floor((Date.now() - recordingStartedRef.current) / 1000);
            recordingSecondsRef.current = seconds;
            setRecordingSeconds(seconds);
        }, 250);
        return () => window.clearInterval(id);
    }, [recording, recordingPaused]);

    const stopRecording = () => {
        const recorder = recorderRef.current;
        if (recorder && recorder.state !== "inactive") {
            try { recorder.requestData(); } catch { }
            recorder.stop();
        }
    };

    const togglePause = () => {
        const recorder = recorderRef.current;
        if (!recorder) return;
        if (recorder.state === "recording") {
            recorder.pause();
            recordingActiveRef.current = false;
            stopLiveTranscription();
            setRecordingPaused(true);
            addLog("Answer recording paused");
        } else if (recorder.state === "paused") {
            recordingStartedRef.current = Date.now() - recordingSecondsRef.current * 1000;
            recorder.resume();
            recordingActiveRef.current = true;
            startLiveTranscription();
            setRecordingPaused(false);
            addLog("Answer recording resumed");
        }
    };

    const discardRecording = () => {
        recordingActiveRef.current = false;
        stopLiveTranscription();
        transcriptBaseRef.current = "";
        setLiveTranscript("");
        setTranscriptionError("");
        const recorder = recorderRef.current;
        if (recorder && recorder.state !== "inactive") { recorder.onstop = null; recorder.stop(); }
        const index = questionIndexRef.current;
        setRecording(false);
        setRecordingPaused(false);
        setRecordedBlob(null);
        setRecordedUrl("");
        setRecordingSeconds(0);
        recordingSecondsRef.current = 0;
        setShowPlayback(false);
        setAnswers((old) => { const next = { ...old }; delete next[index]; return next; });
        if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
        addLog(`Discarded recording for question ${index + 1}`);
    };

    /* ──────────────────────────────────────────
       Navigate between questions without
       disrupting camera, stream, or monitoring.
    ────────────────────────────────────────── */
    const moveQuestion = (nextIndex) => {
        if (recording) { setDeviceError("Stop recording before changing questions."); return; }
        if (nextIndex < 0 || nextIndex >= questions.length) return;
        setQuestionIndex(nextIndex);
        // restore transcript/blob from saved answers if available
        const saved = answers[nextIndex];
        if (saved?.transcript) {
            transcriptBaseRef.current = saved.transcript;
            setLiveTranscript(saved.transcript);
        } else {
            transcriptBaseRef.current = "";
            setLiveTranscript("");
        }
        const previousUrl = blobUrlRef.current;
        if (previousUrl) URL.revokeObjectURL(previousUrl);
        const savedAudio = saved?.audioBlob || null;
        const restoredUrl = savedAudio ? URL.createObjectURL(savedAudio) : "";
        blobUrlRef.current = restoredUrl || null;
        setRecordedBlob(savedAudio);
        setRecordedUrl(restoredUrl);
        setRecordingSeconds(Number(saved?.duration || 0));
        recordingSecondsRef.current = Number(saved?.duration || 0);
        setShowPlayback(Boolean(savedAudio));
        setTranscriptionStatus("idle");
        setTranscriptionError("");
        setDeviceError("");
        setAnswerError("");
        setAnswerEvaluation(null);
        addLog(`Moved to question ${nextIndex + 1}`);
    };

    /* Mark a question as skipped (without removing a submitted answer) */
    const skipQuestion = () => {
        if (recording) { setDeviceError("Stop recording before skipping."); return; }
        if (!submitted.has(questionIndex)) {
            setSkipped((old) => { const n = new Set(old); n.add(questionIndex); return n; });
            addLog(`Skipped question ${questionIndex + 1}`);
        }
        if (questionIndex < questions.length - 1) moveQuestion(questionIndex + 1);
    };

    /* ──────────────────────────────────────────
       Submit the current answer to backend.
       Now accepts any question index because
       the backend enforces sequential ordering,
       so we track and show the right error.
    ────────────────────────────────────────── */
    const pollTranscriptionJob = async ({ jobId, submittedIndex, submittedQuestionNumber, answerDurationSeconds }) => {
        try {
            let job = null;
            while (true) {
                let statusResponse;
                try {
                    statusResponse = await fetch(
                        `${API}/api/interview/${encodeURIComponent(sessionId)}/transcription/${encodeURIComponent(jobId)}`
                    );
                } catch {
                    // A temporary network interruption must not release this question
                    // for a duplicate submission while its backend job is still running.
                    await new Promise((resolve) => window.setTimeout(resolve, 2000));
                    continue;
                }
                const statusData = await statusResponse.json().catch(() => ({}));
                if (!statusResponse.ok) {
                    if (statusResponse.status >= 500) {
                        await new Promise((resolve) => window.setTimeout(resolve, 2000));
                        continue;
                    }
                    throw new Error(statusData.detail || "Could not check transcription status.");
                }
                job = statusData;
                if (job.status === "completed" || job.status === "failed") break;
                await new Promise((resolve) => window.setTimeout(resolve, 900));
            }

            if (job.status === "failed") {
                throw new Error(job.error || "Whisper could not transcribe this answer. Return to this question and retry.");
            }

            const answer = job.answer || {};
            const transcript = String(answer.transcript || "").trim();
            if (!transcript) throw new Error("Whisper completed without returning a transcript.");

            const transcriptWordCount = transcript.split(/\s+/).filter(Boolean).length;
            const fillerWordMatches = transcript.match(/\b(um+|uh+|erm+|ah+|like|basically|actually)\b/gi) || [];
            const evaluationStatus = answer.evaluation_status || "pending";

            setAnswers((old) => ({
                ...old,
                [submittedIndex]: {
                    ...(old[submittedIndex] || {}),
                    transcript,
                    audioBlob: null,
                    evaluation: null,
                    evaluationStatus,
                    submittedAt: answer.submitted_at || new Date().toISOString(),
                },
            }));
            setSubmitted((old) => {
                const next = new Set(old);
                next.add(submittedIndex);
                return next;
            });
            setSkipped((old) => {
                const next = new Set(old);
                next.delete(submittedIndex);
                return next;
            });

            if (questionIndexRef.current === submittedIndex) {
                transcriptBaseRef.current = transcript;
                setLiveTranscript(transcript);
                setAnswerEvaluation({ ...answer, evaluation_status: evaluationStatus });
            }

            if (!submittedVoiceMetricQuestionsRef.current.has(submittedQuestionNumber)) {
                submittedVoiceMetricQuestionsRef.current.add(submittedQuestionNumber);
                if (answerDurationSeconds > 0) {
                    const voice = voiceMetricsRef.current;
                    voice.analyzedAnswers += 1;
                    voice.totalWords += transcriptWordCount;
                    voice.totalDurationSeconds += answerDurationSeconds;
                    voice.fillerWords += fillerWordMatches.length;
                }
            }

            addLog(`Whisper transcript saved for question ${submittedQuestionNumber}; Gemini evaluation started`);
            if (job.completed) void fetchFinalReport();
        } catch (error) {
            addLog(`Transcription issue for question ${submittedQuestionNumber}: ${error?.message || "Unknown error"}`);
            if (questionIndexRef.current === submittedIndex) {
                setAnswerError(error?.message || "Whisper could not transcribe this answer.");
            }
        } finally {
            setPendingTranscriptions((old) => {
                const next = new Set(old);
                next.delete(submittedIndex);
                return next;
            });
        }
    };

    const submitCurrentAnswer = async () => {
        if (submittingRef.current || answerSubmitting || pendingTranscriptions.has(questionIndex)) return;

        if (!sessionId) {
            setAnswerError("Interview session ID is missing. Return to setup and start a new interview.");
            return;
        }
        if (recording) {
            setAnswerError("Stop recording before submitting your answer.");
            return;
        }
        if (!recordedBlob) {
            setAnswerError("No audio recording found. Please record your answer first.");
            return;
        }
        if (submitted.has(questionIndex)) {
            setAnswerError("This question has already been submitted. Move to the next unanswered question.");
            return;
        }

        const submittedIndex = questionIndex;
        const submittedQuestionNumber = submittedIndex + 1;
        const answerDurationSeconds = Number(
            answers[submittedIndex]?.duration || recordingSecondsRef.current || 0
        );
        const audioToSubmit = recordedBlob;
        const extension = audioToSubmit.type.includes("ogg") ? "ogg"
            : audioToSubmit.type.includes("mp4") ? "mp4"
                : audioToSubmit.type.includes("wav") ? "wav" : "webm";

        submittingRef.current = true;
        setAnswerSubmitting(true);
        setAnswerError("");

        try {
            const formData = new FormData();
            formData.append("file", audioToSubmit, `answer_q${submittedQuestionNumber}.${extension}`);
            formData.append("question_number", String(submittedQuestionNumber));

            const response = await fetch(
                `${API}/api/interview/${encodeURIComponent(sessionId)}/answer/audio`,
                { method: "POST", body: formData }
            );
            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                const detail = typeof data.detail === "string"
                    ? data.detail
                    : data.detail?.message || "The backend could not accept this answer.";
                throw new Error(detail);
            }
            if (!data.job_id) throw new Error("The backend did not return a transcription job ID.");

            // The backend has durably reserved this question and advanced the interview index.
            setPendingTranscriptions((old) => new Set(old).add(submittedIndex));
            setAnswerSubmitting(false);
            submittingRef.current = false;
            addLog(`Audio accepted for question ${submittedQuestionNumber}; Whisper transcription started in background`);

            const nextUnanswered = findNextUnanswered(
                submittedIndex,
                new Set([...submitted, ...pendingTranscriptions, submittedIndex])
            );
            if (nextUnanswered !== null) moveQuestion(nextUnanswered);

            // Do not await Whisper here: the candidate can record and submit the next answer.
            void pollTranscriptionJob({
                jobId: data.job_id,
                submittedIndex,
                submittedQuestionNumber,
                answerDurationSeconds,
            });
        } catch (error) {
            setAnswerError(error?.message || "Unable to submit the answer. Check that the backend is running.");
        } finally {
            submittingRef.current = false;
            setAnswerSubmitting(false);
        }
    };

    /* Find the next question index that has not been submitted */
    function findNextUnanswered(fromIndex, submittedSet) {
        for (let i = fromIndex + 1; i < questions.length; i++) {
            if (!submittedSet.has(i)) return i;
        }
        // wrap around
        for (let i = 0; i < fromIndex; i++) {
            if (!submittedSet.has(i)) return i;
        }
        return null;
    }

    async function waitForEvaluations(timeoutMs = 120000) {
        if (!sessionId) throw new Error("Interview session ID is missing.");
        const startedAt = Date.now();

        while (Date.now() - startedAt < timeoutMs) {
            const response = await fetch(
                `${API}/api/interview/${encodeURIComponent(sessionId)}/evaluations`,
            );
            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                throw new Error(data.detail?.message || data.detail || "Could not check answer evaluation status.");
            }
            if (Number(data.pending_count || 0) === 0) return data;
            await new Promise((resolve) => window.setTimeout(resolve, 1000));
        }
        throw new Error("AI evaluation is taking longer than expected. Your answers are saved; please retry opening the report shortly.");
    }

    async function persistPerformanceMetrics() {
        if (!sessionId) return;

        const camera = cameraMetricsRef.current;
        const voice = voiceMetricsRef.current;
        const cameraMetrics = {
            measurement_method: "valid_backend_observations",
            valid_samples: camera.samples,
            eye_contact_valid_samples: camera.eyeContactValid,
            eye_contact_positive_samples: camera.eyeContactPositive,
            eye_contact_percentage: camera.eyeContactValid > 0
                ? Number(((camera.eyeContactPositive / camera.eyeContactValid) * 100).toFixed(2))
                : null,
            head_pose_valid_samples: camera.headPoseValid,
            facing_camera_samples: camera.facingCameraPositive,
            facing_camera_percentage: camera.headPoseValid > 0
                ? Number(((camera.facingCameraPositive / camera.headPoseValid) * 100).toFixed(2))
                : null,
        };
        const voiceMetrics = {
            measurement_method: "submitted_transcript_and_recording_duration",
            analyzed_answers: voice.analyzedAnswers,
            total_words: voice.totalWords,
            total_duration_seconds: Number(voice.totalDurationSeconds.toFixed(2)),
            words_per_minute: voice.totalDurationSeconds > 0
                ? Number(((voice.totalWords / voice.totalDurationSeconds) * 60).toFixed(2))
                : null,
            filler_word_count: voice.fillerWords,
            filler_word_note: "Approximate transcript-based count; depends on speech-recognition transcript accuracy.",
        };

        const response = await fetch(`${API}/api/interview/${encodeURIComponent(sessionId)}/metrics`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ camera_metrics: cameraMetrics, voice_metrics: voiceMetrics }),
        });
        if (!response.ok) {
            const data = await response.json().catch(() => ({}));
            throw new Error(typeof data.detail === "string" ? data.detail : `Metrics save failed (HTTP ${response.status}).`);
        }
    }

    async function fetchFinalReport() {
        if (reportSubmittingRef.current || finishedRef.current) return;
        reportSubmittingRef.current = true;
        setReportSubmitting(true);
        setAnswerError("");
        try {
            console.log("[REPORT] Starting final report generation");

            await waitForEvaluations();
            console.log("[REPORT] Evaluations completed");

            await persistPerformanceMetrics();
            console.log("[REPORT] Metrics persisted");

            console.log("[REPORT] Session ID:", sessionId);

            const response = await fetch(
                `${API}/api/interview/${encodeURIComponent(sessionId)}/report`
            );

            console.log("[REPORT] API status:", response.status);

            const data = await response.json().catch(() => ({}));

            console.log("[REPORT] API response:", data);

            if (!response.ok) {
                const detail = typeof data.detail === "string"
                    ? data.detail
                    : "The final report is not available yet.";

                throw new Error(detail);
            }

            const report = data.report || data;

            console.log("[REPORT] Performance metrics:", report.performance_metrics);

            sessionStorage.setItem(
                "nexhire_interview_report",
                JSON.stringify(report)
            );

            sessionStorage.setItem(
                "nexhire_interview_local_summary",
                JSON.stringify({
                    role,
                    experience,
                    interviewType,
                    difficulty,
                    durationSeconds: elapsed,
                    attentionEvents: logs,
                    warnings: warningsRef.current,
                    monitoringStatus: monitorStatus,
                    visionResults: visionData,
                    finishedAt: new Date().toISOString(),
                })
            );

            finishedRef.current = true;

            if (document.fullscreenElement) {
                document.exitFullscreen().catch(() => { });
            }

            localStorage.setItem(
                "nexhire_last_interview_completed",
                new Date().toISOString()
            );

            navigate("/interview/report", { replace: true });

        } catch (error) {
            console.error("[REPORT] Generation failed:", error);

            setAnswerError(
                `Answer was submitted, but the final report could not be loaded: ${error.message}`
            );
        } finally {
            reportSubmittingRef.current = false;
            setReportSubmitting(false);
        }
    }

    /* ──────────────────────────────────────────
       "Submit & Finish" button handler.
       Shows review panel if questions remain.
    ────────────────────────────────────────── */
    const handleFinishClick = () => {
        if (recording) { setAnswerError("Stop recording before finishing the interview."); return; }
        if (pendingTranscriptions.size > 0) {
            setAnswerError("Please wait for submitted answers to finish transcribing before finishing the interview.");
            return;
        }
        // Collect unanswered indices
        const unansweredIndices = questions.map((_, i) => i).filter((i) => !submitted.has(i));
        if (unansweredIndices.length > 0) {
            setShowSubmitGuard(true);
        } else {
            // All answered — fetch final report
            fetchFinalReport();
        }
    };

    /* ──────────────────────────────────────────
       End Interview Early — calls /end-early
    ────────────────────────────────────────── */
    const handleEndEarly = async () => {
        if (endEarlySubmittingRef.current) return;
        if (pendingTranscriptions.size > 0) {
            setEndEarlyError("Please wait for submitted answers to finish transcribing before ending the interview.");
            return;
        }
        endEarlySubmittingRef.current = true;
        setEndEarlyLoading(true);
        setEndEarlyError("");
        try {
            // End-early reports include every submitted answer, so let any active
            // Gemini evaluations settle before asking the backend to build the report.
            await waitForEvaluations();
            await persistPerformanceMetrics();
            const response = await fetch(
                `${API}/api/interview/${encodeURIComponent(sessionId)}/end-early`,
                { method: "POST" },
            );
            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                const detail = typeof data.detail === "string" ? data.detail : "Could not end interview.";
                throw new Error(detail);
            }
            const report = data.report || data;
            sessionStorage.setItem("nexhire_interview_report", JSON.stringify(report));
            sessionStorage.setItem("nexhire_interview_local_summary", JSON.stringify({
                role, experience, interviewType, difficulty,
                durationSeconds: elapsed, attentionEvents: logs,
                warnings: warningsRef.current, monitoringStatus: monitorStatus,
                visionResults: visionData, finishedAt: new Date().toISOString(),
                endReason: "ended_early",
            }));
            finishedRef.current = true;
            if (document.fullscreenElement) document.exitFullscreen().catch(() => { });
            localStorage.setItem("nexhire_last_interview_completed", new Date().toISOString());
            navigate("/interview/report", { replace: true });
        } catch (err) {
            // Fallback: save local summary and navigate
            setEndEarlyError(err.message || "Could not contact backend. Saving local summary.");
            const localReport = {
                role, experience, interviewType, difficulty,
                totalQuestions: questions.length,
                completedQuestions: submitted.size,
                durationSeconds: elapsed,
                answers: Object.entries(answers).map(([index, answer]) => ({
                    questionNumber: Number(index) + 1,
                    question: questions[Number(index)] || "Question unavailable",
                    ...answer,
                })),
                attentionEvents: logs,
                warnings: warningsRef.current,
                maxWarnings: MAX_WARNINGS,
                endReason: "ended_early",
                monitoringStatus: monitorStatus,
                visionResults: visionData,
                visionBackendError: backendError || null,
                finishedAt: new Date().toISOString(),
                note: "Interview ended early. Backend was unavailable; this is a local summary.",
            };
            sessionStorage.setItem("nexhire_interview_local_summary", JSON.stringify(localReport));
            finishedRef.current = true;
            if (document.fullscreenElement) document.exitFullscreen().catch(() => { });
            localStorage.setItem("nexhire_last_interview_completed", new Date().toISOString());
            navigate("/interview/report", { replace: true });
        } finally {
            endEarlySubmittingRef.current = false;
            setEndEarlyLoading(false);
        }
    };

    const takeBreak = () => {
        if (recording || answerSubmitting) { setDeviceError("Stop recording or wait for answer submission before taking a break."); return; }
        setShowBreak(true);
        addLog("Candidate took a break");
    };

    /* Legacy end path (tab-warning auto-end, etc.) */
    const finishInterview = async (reason = "") => {
        if (finishedRef.current || answerSubmitting) return;
        if (recording) { setDeviceError("Stop recording before finishing the interview."); return; }
        finishedRef.current = true;
        const localReport = {
            role, experience, interviewType, difficulty,
            totalQuestions: questions.length,
            completedQuestions: submitted.size,
            durationSeconds: elapsed,
            answers: Object.entries(answers).map(([index, answer]) => ({
                questionNumber: Number(index) + 1,
                question: questions[Number(index)] || "Question unavailable",
                ...answer,
            })),
            attentionEvents: logs,
            warnings: warningsRef.current,
            maxWarnings: MAX_WARNINGS,
            endReason: reason || "Ended by candidate",
            monitoringStatus: monitorStatus,
            visionResults: visionData,
            visionBackendError: backendError || null,
            finishedAt: new Date().toISOString(),
            note: "This is a local summary. The official evaluated report is available after all answers have been submitted.",
        };
        sessionStorage.setItem("nexhire_interview_local_summary", JSON.stringify(localReport));
        if (document.fullscreenElement) document.exitFullscreen().catch(() => { });
        localStorage.setItem("nexhire_last_interview_completed", new Date().toISOString());
        navigate("/interview/report", { replace: true });
    };

    finishRef.current = finishInterview;

    const needsRetry = /retry|permission|microphone|device/i.test(deviceError);
    const lastQuestion = questionIndex >= questions.length - 1;
    const allAnswered = questions.length > 0 && submitted.size >= questions.length;
    const unansweredIndices = questions.map((_, i) => i).filter((i) => !submitted.has(i));

    /* Question navigator button class */
    function qNavClass(idx) {
        if (idx === questionIndex) return "ir-qnav-btn ir-qnav-current";
        if (submitted.has(idx)) return "ir-qnav-btn ir-qnav-answered";
        if (skipped.has(idx)) return "ir-qnav-btn ir-qnav-skipped";
        return "ir-qnav-btn";
    }

    return (
        <div className="ir-root">
            <style>{CSS}</style>
            <header className="ir-top">
                <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                    <div className="ir-brand">Nex<span>Hire</span></div>
                    <div style={{ height: 21, width: 1, background: "#293441" }} />
                    <div>
                        <div style={{ fontSize: 10, fontWeight: 600 }}>Assessment Workspace</div>
                        <div className="ir-muted" style={{ fontSize: 8 }}>Interview session</div>
                    </div>
                </div>
                <div className="ir-topright">
                    <span className={`ir-pill ir-warnpill ${warnings >= MAX_WARNINGS - 1 && warnings > 0 ? "ir-critical" : ""}`}>
                        <Icon name="alert" size={10} /> Warnings {warnings}/{MAX_WARNINGS}
                    </span>
                    <span className="ir-pill"><span className="ir-dot" /> Active</span>
                    <span className="ir-pill"><Icon name="clock" size={10} /> {fmt(elapsed)}</span>
                    <span className="ir-pill" style={{ borderColor: "#293541" }}>
                        <Icon name="check" size={10} /> {submitted.size}/{questions.length || questionCount} answered
                    </span>
                    <button
                        id="btn-end-interview-early"
                        className="ir-btn ir-danger"
                        onClick={() => setShowEndConfirm(true)}
                        disabled={questionsLoading || Boolean(questionsError) || !questions.length || answerSubmitting || endEarlyLoading}
                    >
                        <Icon name="close" size={10} /> End Early
                    </button>
                </div>
            </header>

            <main className="ir-shell">
                <div className="ir-alert">
                    <div><strong>Interview in progress</strong><span style={{ marginLeft: 6 }}>Switching tabs or windows, or exiting fullscreen, gives a warning. After {MAX_WARNINGS} warnings the interview ends automatically.</span></div>
                </div>

                <section className="ir-heading">
                    <div>
                        <div className="ir-eyebrow">Assessment session</div>
                        <h1 className="ir-title">{role}</h1>
                        <div className="ir-subtitle">{experience} · {interviewType} · {difficulty}</div>
                    </div>
                    <div className="ir-progress-wrap">
                        <div className="ir-progress-label"><span>Question {questionIndex + 1} of {questions.length || questionCount}</span><span>{progress}%</span></div>
                        <div className="ir-progress"><div style={{ width: `${progress}%` }} /></div>
                    </div>
                </section>

                <section className="ir-grid">
                    <article className="ir-card">
                        <div className="ir-cardhead">
                            <span className="ir-cardtitle">Interview question</span>
                            <div style={{ display: "flex", gap: 4 }}>
                                <span className="ir-pill">{interviewType}</span>
                                <span className="ir-pill">{difficulty}</span>
                            </div>
                        </div>
                        <div className="ir-body">
                            {/* Question navigator */}
                            {questions.length > 0 && (
                                <>
                                    <NavLegend />
                                    <div className="ir-qnav" role="navigation" aria-label="Question navigator">
                                        {questions.map((_, idx) => (
                                            <button
                                                key={idx}
                                                id={`btn-qnav-${idx + 1}`}
                                                className={qNavClass(idx)}
                                                onClick={() => moveQuestion(idx)}
                                                disabled={recording || answerSubmitting}
                                                title={
                                                    idx === questionIndex ? "Current question" :
                                                        submitted.has(idx) ? "Answered — click to review" :
                                                            skipped.has(idx) ? "Skipped — click to answer" :
                                                                "Click to go to this question"
                                                }
                                                aria-current={idx === questionIndex ? "step" : undefined}
                                            >
                                                {idx + 1}
                                            </button>
                                        ))}
                                    </div>
                                </>
                            )}

                            <div className="ir-question">
                                <div className="ir-qmeta">{questionsLoading ? "Loading questions..." : `AI-generated question · ${questionIndex + 1} of ${questions.length}`}</div>
                                {questionsLoading ? <p role="status">Loading your interview session…</p> :
                                    questionsError ? <div role="alert" style={{ color: "#ffadb4" }}><p>{questionsError}</p></div> :
                                        <>
                                            <h2>{questions[questionIndex]}</h2>
                                            <p>Explain your approach clearly. Give a relevant example and structure your answer with key steps and reasoning.</p>
                                        </>}
                            </div>

                            {submitted.has(questionIndex) && (
                                <div className="ir-panel" style={{ borderColor: "#00c99a22", background: "#08221a" }}>
                                    <div className="ir-panel-title" style={{ color: "#00c99a" }}>
                                        <Icon name="check" size={9} /> Answer submitted for this question
                                    </div>
                                    {answers[questionIndex]?.transcript && (
                                        <div style={{ marginTop: 5, fontSize: 9, color: "#8fa2b5", whiteSpace: "pre-wrap", maxHeight: 60, overflowY: "auto" }}>
                                            {answers[questionIndex].transcript}
                                        </div>
                                    )}
                                </div>
                            )}

                            <div className="ir-sectionhead">
                                <span className="ir-cardtitle">Your answer</span>
                                <span className="ir-muted">Suggested: 2–3 min</span>
                            </div>

                            <div className="ir-recorder">
                                <div className="ir-recicon"><Icon name="mic" size={15} /></div>
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <div className="ir-time">{fmt(recordingSeconds)}</div>
                                    <div className="ir-recstatus">{recording ? (recordingPaused ? "Paused" : "Recording…") : recordedBlob ? "Recording saved" : "Ready to record"}</div>
                                </div>
                                {recording
                                    ? <button className="ir-btn ir-danger" onClick={stopRecording}><Icon name="stop" size={10} /> Stop</button>
                                    : recordedBlob
                                        ? <span className="ir-pill" role="status">Recording saved</span>
                                        : <button className="ir-btn ir-primary" onClick={startRecording} disabled={questionsLoading || Boolean(questionsError) || answerSubmitting || pendingTranscriptions.has(questionIndex) || submitted.has(questionIndex)}><Icon name="mic" size={10} /> Record</button>}
                            </div>

                            <div className="ir-panel">
                                <div className="ir-panel-head">
                                    <span className="ir-panel-title">Live transcript</span>
                                    <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                                        <span className="ir-pill">{transcriptionStatus === "listening" ? "Listening" : transcriptionStatus === "error" ? "Issue" : transcriptionStatus === "unsupported" ? "Unsupported" : transcriptionStatus === "stopped" ? "Stopped" : "Ready"}</span>
                                        <button className="ir-btn" onClick={() => setShowTranscript((v) => !v)}>{showTranscript ? "Hide" : "Show"}</button>
                                    </div>
                                </div>
                                {showTranscript && <>
                                    <div aria-live="polite" className={`ir-transcript-body ${liveTranscript ? "" : "ir-empty"}`}>
                                        {liveTranscript || (recording ? "Listening… recognized words appear here." : "Start recording to see your transcript.")}
                                    </div>
                                    {transcriptionError && <div className="ir-panel-error">{transcriptionError}</div>}
                                    <div className="ir-panel-foot">Browser speech recognition. Accuracy depends on browser and microphone quality.</div>
                                </>}
                            </div>

                            {pendingTranscriptions.size > 0 && <div className="ir-empty" role="status">Whisper is processing {pendingTranscriptions.size} submitted answer(s) in the background. You can continue the interview.</div>}
                            {answerError && <div className="ir-panel-error" role="alert">{answerError}</div>}
                            {answerEvaluation && <div className="ir-panel">
                                <div className="ir-panel-title">
                                    {answerEvaluation.evaluation_status === "completed"
                                        ? "Answer evaluation received"
                                        : answerEvaluation.evaluation_status === "failed"
                                            ? "AI evaluation could not be completed"
                                            : "Answer saved — AI evaluation in progress"}
                                </div>
                                {answerEvaluation.evaluation_status === "pending" || answerEvaluation.evaluation_status === "processing"
                                    ? <div className="ir-empty">Your transcript is saved. Gemini is preparing your scores and feedback in the background.</div>
                                    : answerEvaluation.evaluation_status === "failed"
                                        ? <div className="ir-panel-error">{answerEvaluation.evaluation_error || "The transcript was saved, but AI evaluation failed."}</div>
                                        : <pre style={{ whiteSpace: "pre-wrap", fontSize: 9, color: "#b9c9d8" }}>{JSON.stringify(answerEvaluation, null, 2)}</pre>}
                            </div>}
                            {deviceError && <div className="ir-panel-error">{deviceError}{needsRetry && <button className="ir-btn" style={{ marginLeft: 5 }} onClick={connectDevices}>Retry</button>}</div>}

                            <div className="ir-controls">
                                {recording
                                    ? <button className="ir-btn" onClick={togglePause}><Icon name={recordingPaused ? "play" : "pause"} size={10} /> {recordingPaused ? "Resume" : "Pause"}</button>
                                    : <button className="ir-btn" onClick={startRecording} disabled={Boolean(recordedBlob) || questionsLoading || Boolean(questionsError) || answerSubmitting || pendingTranscriptions.has(questionIndex) || submitted.has(questionIndex)}><Icon name="mic" size={10} /> {recordedBlob ? "Recorded" : "Start answer"}</button>}
                                <button className="ir-btn" onClick={discardRecording} disabled={(!recording && !recordedBlob) || pendingTranscriptions.has(questionIndex)}>Discard</button>
                            </div>

                            {/* Prev / counter / Skip / Next / Finish row */}
                            <div className="ir-nav">
                                <button
                                    id="btn-prev-question"
                                    className="ir-btn"
                                    onClick={() => moveQuestion(questionIndex - 1)}
                                    disabled={questionsLoading || Boolean(questionsError) || !questions.length || recording || answerSubmitting || questionIndex === 0}
                                    title="Previous question"
                                >
                                    <Icon name="prev" size={10} /> Prev
                                </button>

                                <div className="ir-nav-center">
                                    <span className="ir-counter">{questionIndex + 1} / {questions.length || questionCount}</span>
                                    {!submitted.has(questionIndex) && (
                                        <button
                                            id="btn-skip-question"
                                            className="ir-btn"
                                            onClick={skipQuestion}
                                            disabled={questionsLoading || Boolean(questionsError) || !questions.length || recording || answerSubmitting || pendingTranscriptions.has(questionIndex)}
                                            title="Skip this question (you can return to it later)"
                                        >
                                            <Icon name="skip" size={10} /> Skip
                                        </button>
                                    )}
                                </div>

                                <div style={{ display: "flex", gap: 4 }}>
                                    {!lastQuestion && (
                                        <button
                                            id="btn-next-question"
                                            className="ir-btn"
                                            onClick={() => moveQuestion(questionIndex + 1)}
                                            disabled={questionsLoading || Boolean(questionsError) || !questions.length || recording || answerSubmitting}
                                            title="Next question"
                                        >
                                            Next <Icon name="next" size={10} />
                                        </button>
                                    )}
                                    {!submitted.has(questionIndex) ? (
                                        <button
                                            id="btn-submit-answer"
                                            className="ir-btn ir-primary"
                                            onClick={submitCurrentAnswer}
                                            disabled={questionsLoading || Boolean(questionsError) || !questions.length || recording || answerSubmitting || pendingTranscriptions.has(questionIndex)}
                                        >
                                            {answerSubmitting ? "Submitting…" : pendingTranscriptions.has(questionIndex) ? "Transcribing…" : "Submit Answer"}
                                        </button>
                                    ) : (
                                        allAnswered && (
                                            <button
                                                id="btn-submit-finish"
                                                className="ir-btn ir-primary"
                                                onClick={handleFinishClick}
                                                disabled={answerSubmitting || reportSubmitting || pendingTranscriptions.size > 0}
                                            >
                                                {reportSubmitting ? "Submitting…" : "Submit & Finish"}
                                            </button>
                                        )
                                    )}
                                    {unansweredIndices.length > 0 && submitted.size > 0 && (
                                        <button
                                            id="btn-submit-finish-guard"
                                            className="ir-btn"
                                            style={{ borderColor: "#f5bf6844", color: "#f5bf68", background: "#1a130080" }}
                                            onClick={handleFinishClick}
                                            disabled={answerSubmitting || reportSubmitting || pendingTranscriptions.size > 0}
                                            title={`${unansweredIndices.length} question(s) unanswered`}
                                        >
                                            Finish ({unansweredIndices.length} left)
                                        </button>
                                    )}
                                </div>
                            </div>
                            <p className="ir-note">
                                Use <strong>Prev</strong> / <strong>Next</strong> or the numbered grid above to navigate freely.
                                Skipped questions are shown in amber — you can return and answer them at any time.
                            </p>
                        </div>
                    </article>

                    <article className="ir-card">
                        <div className="ir-cardhead"><span className="ir-cardtitle">Camera preview</span><span className="ir-pill"><span className="ir-dot" />{cameraOn && stream ? "Live" : "Off"}</span></div>
                        <div className="ir-body">
                            <div className="ir-camera">
                                <video ref={videoRef} autoPlay playsInline muted style={{ display: cameraOn && stream ? "block" : "none" }} />
                                {!(cameraOn && stream) && <div className="ir-placeholder"><Icon name="camera" size={23} /><strong>{cameraOn ? "Connecting camera…" : "Camera is off"}</strong><span>{deviceError || "Enable camera access to preview video"}</span></div>}
                                {cameraWarning && <div className="ir-camera-warning" role="alert" aria-live="assertive">{cameraWarning.detail}</div>}
                                <div className="ir-overlay">
                                    <div className="ir-overlaygroup">
                                        <button className="ir-btn" title="Toggle camera" onClick={() => setCameraOn((v) => !v)}><Icon name="camera" size={11} /></button>
                                        <button className="ir-btn" title="Toggle microphone" onClick={() => setMicOn((v) => !v)}><Icon name="mic" size={11} /></button>
                                    </div>
                                    <button className="ir-btn ir-danger" onClick={takeBreak}><Icon name="pause" size={10} /> Break</button>
                                </div>
                            </div>
                            <div className="ir-meter-label"><span>Microphone level</span><span className="ir-green">{micOn ? `${micLevel}%` : "Muted"}</span></div>
                            <div className="ir-meter"><div style={{ width: `${micOn ? micLevel : 0}%` }} /></div>
                            <div className="ir-device-row">
                                <button className="ir-btn" onClick={connectDevices}><Icon name="monitor" size={10} /> Reconnect devices</button>
                            </div>
                            <p className="ir-note">Camera frames are analyzed by your vision backend. Candidate warnings are based on its returned status.</p>
                        </div>
                    </article>
                </section>

                <section className="ir-bottom">
                    <article className="ir-card">
                        <div className="ir-cardhead"><span className="ir-cardtitle"><Icon name="monitor" size={11} /> Live monitoring</span><span className="ir-pill">{monitorStatus}</span></div>
                        <div className="ir-body">
                            <div className="ir-metrics">
                                <div className="ir-metric"><div className="ir-metric-label"><Icon name="eye" size={10} /> Eye contact</div><div className="ir-metric-value">{visionData?.eye_contact?.state || "Waiting for face"}</div></div>
                                <div className="ir-metric"><div className="ir-metric-label">Head pose</div><div className="ir-metric-value">{visionData?.head_pose?.valid ? (visionData.head_pose.facing_camera ? "Facing camera" : "Looking away") : "Awaiting analysis"}</div></div>
                                <div className="ir-metric"><div className="ir-metric-label"><Icon name="shield" size={10} /> Liveness</div><div className="ir-metric-value">{visionData?.liveness?.status || "Awaiting analysis"}</div></div>
                                <div className="ir-metric"><div className="ir-metric-label"><Icon name="phone" size={10} /> Phone</div><div className="ir-metric-value">Not connected</div></div>
                            </div>
                            <p className="ir-note">{backendError ? `Vision backend: ${backendError}` : visionData?.candidate?.message || "Results update as webcam frames are analyzed."}</p>
                        </div>
                    </article>
                    <article className="ir-card">
                        <div className="ir-cardhead"><span className="ir-cardtitle">Attention log</span><span className="ir-pill">{logs.length} events</span></div>
                        <div className="ir-body">
                            {logs.length ? <div className="ir-loglist">{logs.map((log) => <div className="ir-log" key={log.id}><span className="ir-logtime">{log.time}</span><span>{log.message}</span></div>)}</div> : <div className="ir-empty">No focus events recorded.</div>}
                        </div>
                    </article>
                    <article className="ir-card">
                        <div className="ir-cardhead"><span className="ir-cardtitle">Interview guidance</span><button className="ir-btn" onClick={() => setTipsVisible((v) => !v)}>{tipsVisible ? "Hide" : "Show"}</button></div>
                        {tipsVisible && <div className="ir-body"><ul className="ir-tips"><li>Maintain natural eye contact.</li><li>Speak clearly and steadily.</li><li>Structure answers with examples.</li><li>Pause briefly if needed.</li><li>Check your microphone level.</li><li>Three tab warnings end the interview.</li></ul></div>}
                    </article>
                </section>

                <footer className="ir-footer"><span>NexHire · Interview workspace</span><span>Persistent interview session · Browser-local audio recording</span></footer>
            </main>

            {/* ── Warning modal ── */}
            {showWarning && <div className="ir-backdrop" role="dialog" aria-modal="true"><div className="ir-modal"><div style={{ color: "#f5bf68" }}><Icon name="alert" size={19} /></div><h3>Warning {warnings} of {MAX_WARNINGS}</h3><p>You left the interview tab/window. This has been logged.{warnings === MAX_WARNINGS - 1 ? " This is your final warning — leaving again will end the interview automatically." : ` You have ${MAX_WARNINGS - warnings} warning(s) remaining.`}</p><div className="ir-modalactions"><button className="ir-btn ir-primary" onClick={() => setShowWarning(false)}>Return to interview</button></div></div></div>}

            {/* ── Break overlay ── */}
            {showBreak && <div className="ir-break"><div className="ir-green"><Icon name="pause" size={26} /></div><h2>Take a moment</h2><p>The interview timer continues during this break. Resume when you are ready.</p><button className="ir-btn ir-primary" onClick={() => { setShowBreak(false); addLog("Interview resumed after break"); }}>Resume interview</button></div>}

            {/* ── End Interview Early confirmation ── */}
            {showEndConfirm && (
                <div className="ir-backdrop" role="dialog" aria-modal="true">
                    <div className="ir-modal">
                        <h3>End Interview Early?</h3>
                        <p>
                            You have answered <strong>{submitted.size}</strong> of <strong>{questions.length}</strong> question{questions.length !== 1 ? "s" : ""}.
                            Ending now will save your progress and generate an incomplete interview report using the answers submitted so far.
                            Unanswered questions will <strong>not</strong> receive fabricated scores.
                        </p>
                        <div className="ir-modal-stat">
                            <div className="ir-modal-stat-item"><span>Answered</span><strong style={{ color: "#00c99a" }}>{submitted.size}</strong></div>
                            <div className="ir-modal-stat-item"><span>Skipped</span><strong style={{ color: "#f5bf68" }}>{skipped.size}</strong></div>
                            <div className="ir-modal-stat-item"><span>Remaining</span><strong style={{ color: "#ff8299" }}>{questions.length - submitted.size}</strong></div>
                            <div className="ir-modal-stat-item"><span>Duration</span><strong>{fmt(elapsed)}</strong></div>
                        </div>
                        {endEarlyError && <div className="ir-panel-error" style={{ marginBottom: 10 }}>{endEarlyError}</div>}
                        <div className="ir-modalactions">
                            <button className="ir-btn" onClick={() => { setShowEndConfirm(false); setEndEarlyError(""); }}>Continue Interview</button>
                            <button
                                id="btn-confirm-end-early"
                                className="ir-btn ir-danger"
                                onClick={handleEndEarly}
                                disabled={endEarlyLoading}
                            >
                                {endEarlyLoading ? "Ending…" : "End Interview and Generate Report"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ── Submit & Finish guard (unanswered questions) ── */}
            {showSubmitGuard && (
                <div className="ir-backdrop" role="dialog" aria-modal="true">
                    <div className="ir-modal">
                        <h3>Unanswered Questions</h3>
                        {unansweredIndices.length === 1 ? (
                            <p>Question <strong>{unansweredIndices[0] + 1}</strong> has not been answered. You can go back and answer it before finishing.</p>
                        ) : (
                            <p><strong>{unansweredIndices.length}</strong> questions remain unanswered. Click a question number to navigate to it and record your answer.</p>
                        )}
                        <div className="ir-review-list">
                            {unansweredIndices.map((idx) => (
                                <button
                                    key={idx}
                                    id={`btn-review-q-${idx + 1}`}
                                    className="ir-review-q"
                                    onClick={() => { setShowSubmitGuard(false); moveQuestion(idx); }}
                                    title={`Go to question ${idx + 1}`}
                                >
                                    Q{idx + 1}
                                </button>
                            ))}
                        </div>
                        <div className="ir-modalactions">
                            <button
                                id="btn-review-unanswered"
                                className="ir-btn ir-primary"
                                onClick={() => { setShowSubmitGuard(false); moveQuestion(unansweredIndices[0]); }}
                            >
                                Review Unanswered Questions
                            </button>
                            <button className="ir-btn" onClick={() => setShowSubmitGuard(false)}>
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
