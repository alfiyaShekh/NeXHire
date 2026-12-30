
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import ProfileModal from "./ProfileModal";

const API = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

function DashboardNavbar() {
    const [profileOpen, setProfileOpen] = useState(false);
    const [notificationsOpen, setNotificationsOpen] = useState(false);

    const [user, setUser] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem("nexhire_user") || "{}");
        } catch {
            return {};
        }
    });

    const [readIds, setReadIds] = useState(() => {
        try {
            return JSON.parse(
                localStorage.getItem("nexhire_notification_reads") || "[]"
            );
        } catch {
            return [];
        }
    });

    const navigate = useNavigate();

    // Fetch latest profile.
    useEffect(() => {
        const token = localStorage.getItem("nexhire_token");
        if (!token) return;

        fetch(`${API}/api/auth/profile`, {
            headers: {
                Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
        })
            .then(async (response) => {
                if (!response.ok) return;

                const data = await response.json();

                setUser(data);
                localStorage.setItem(
                    "nexhire_user",
                    JSON.stringify(data)
                );
            })
            .catch((error) => {
                console.error("Profile fetch failed:", error);
            });
    }, []);

    // Notifications.
    const notifications = useMemo(() => {
        const items = [];
        let report = null;

        try {
            report = JSON.parse(
                sessionStorage.getItem("nexhire_interview_report") || "null"
            );
        } catch {
            report = null;
        }

        if (report) {
            items.push({
                id: `report-${report.session_id || report.finishedAt || "latest"}`,
                title: "Interview report ready",
                body: "Your latest interview report is available to review.",
                action: "/interview/report",
            });
        }

        const completed = localStorage.getItem(
            "nexhire_last_interview_completed"
        );

        if (completed) {
            items.push({
                id: `completed-${completed}`,
                title: "Interview completed",
                body: "Your recent interview session has been completed.",
                action: "/interview/history",
            });
        }

        items.push({
            id: "account-profile",
            title: "Keep your profile up to date",
            body: "Add a profile picture and confirm your account details.",
            action: "profile",
        });

        return items;
    }, []);

    const unreadCount = notifications.filter(
        (item) => !readIds.includes(item.id)
    ).length;

    const markRead = (id) => {
        const next = [...new Set([...readIds, id])];

        setReadIds(next);

        localStorage.setItem(
            "nexhire_notification_reads",
            JSON.stringify(next)
        );
    };

    const markAllRead = () => {
        const next = [
            ...new Set([
                ...readIds,
                ...notifications.map((item) => item.id),
            ]),
        ];

        setReadIds(next);

        localStorage.setItem(
            "nexhire_notification_reads",
            JSON.stringify(next)
        );
    };

    // Clicking the same icon closes its panel.
    const toggleProfile = () => {
        setProfileOpen((current) => !current);
        setNotificationsOpen(false);
    };

    const toggleNotifications = () => {
        setNotificationsOpen((current) => !current);
        setProfileOpen(false);
    };

    const closePanels = () => {
        setProfileOpen(false);
        setNotificationsOpen(false);
    };

    // Notification actions.
    const handleNotificationClick = (notification) => {
        markRead(notification.id);
        setNotificationsOpen(false);

        if (notification.action === "profile") {
            setProfileOpen(true);
            return;
        }

        navigate(notification.action);
    };

    // Logout.
    const logout = () => {
        localStorage.removeItem("nexhire_token");
        localStorage.removeItem("nexhire_user");
        window.location.replace("/login");
    };

    const avatar = user?.profile_image;

    const initials = (user?.name || "N")
        .trim()
        .split(/\s+/)
        .map((part) => part[0])
        .join("")
        .slice(0, 2)
        .toUpperCase();

    return (
        <>
            <header className="sticky top-0 z-50 w-full border-b border-white/[0.06] bg-[#0b1018]">
                <div className="mx-auto flex h-12 max-w-7xl items-center justify-between px-3 sm:px-5">

                    {/* Brand */}
                    <Link
                        to="/dashboard"
                        aria-label="NexHire Dashboard"
                        className="flex items-center gap-2"
                    >
                        <span className="grid h-7 w-7 place-items-center rounded border border-emerald-400/20 bg-emerald-950 text-[10px] font-bold text-emerald-400">
                            NH
                        </span>

                        <span className="flex flex-col gap-0.5">
                            <span className="text-xs font-semibold leading-none text-[#e7ebf1]">
                                NexHire
                            </span>
                            <span className="text-[9px] leading-none text-[#758194]">
                                AI Interview Coach
                            </span>
                        </span>
                    </Link>

                    {/* Navbar Actions */}
                    <div className="flex items-center gap-2">

                        {/* Dashboard */}
                        <Link
                            to="/dashboard"
                            title="Dashboard"
                            aria-label="Dashboard"
                            className="rounded-lg p-2 text-slate-400 transition hover:bg-white/5 hover:text-emerald-300"
                        >
                            <svg
                                viewBox="0 0 24 24"
                                className="h-4 w-4"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.7"
                            >
                                <rect x="3" y="3" width="7" height="7" rx="1" />
                                <rect x="14" y="3" width="7" height="7" rx="1" />
                                <rect x="3" y="14" width="7" height="7" rx="1" />
                                <rect x="14" y="14" width="7" height="7" rx="1" />
                            </svg>
                        </Link>

                        {/* Notifications */}
                        <div className="relative">
                            <button
                                type="button"
                                title="Notifications"
                                aria-label="Notifications"
                                aria-expanded={notificationsOpen}
                                onClick={toggleNotifications}
                                className={`relative rounded-lg p-2 transition ${notificationsOpen
                                    ? "bg-white/10 text-emerald-300"
                                    : "text-slate-400 hover:bg-white/5 hover:text-emerald-300"
                                    }`}
                            >
                                <svg
                                    viewBox="0 0 24 24"
                                    className="h-4 w-4"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.7"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
                                    <path d="M10 21h4" />
                                </svg>

                                {unreadCount > 0 && (
                                    <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[8px] font-bold text-white ring-2 ring-[#0b1018]">
                                        {unreadCount}
                                    </span>
                                )}
                            </button>

                            {/* Notification Dropdown */}
                            {notificationsOpen && (
                                <div className="absolute right-0 top-11 z-[70] w-[290px] max-w-[90vw] overflow-hidden rounded-xl border border-white/10 bg-[#101620] shadow-2xl sm:w-[320px]">

                                    <div className="flex items-center justify-between border-b border-white/10 px-3 py-2.5">
                                        <div>
                                            <h3 className="text-[12px] font-semibold text-white">
                                                Notifications
                                            </h3>
                                            <p className="mt-0.5 text-[9px] text-slate-500">
                                                {unreadCount} unread
                                            </p>
                                        </div>

                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={markAllRead}
                                                className="text-[9px] text-emerald-300 hover:text-emerald-200"
                                            >
                                                Mark all read
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => setNotificationsOpen(false)}
                                                aria-label="Close notifications"
                                                className="rounded p-1 text-slate-500 hover:bg-white/10 hover:text-white"
                                            >
                                                ✕
                                            </button>
                                        </div>
                                    </div>

                                    <div className="max-h-[300px] overflow-y-auto">
                                        {notifications.map((notification) => {
                                            const isRead = readIds.includes(
                                                notification.id
                                            );

                                            return (
                                                <button
                                                    key={notification.id}
                                                    type="button"
                                                    onClick={() =>
                                                        handleNotificationClick(notification)
                                                    }
                                                    className="block w-full border-b border-white/[0.05] px-3 py-3 text-left transition hover:bg-white/[0.05]"
                                                >
                                                    <span className="flex items-center gap-2">
                                                        {!isRead && (
                                                            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                                                        )}

                                                        <span className={`text-[10px] font-medium ${isRead
                                                            ? "text-slate-400"
                                                            : "text-slate-100"
                                                            }`}>
                                                            {notification.title}
                                                        </span>
                                                    </span>

                                                    <span className="mt-1 block pl-3.5 text-[9px] leading-relaxed text-slate-400">
                                                        {notification.body}
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Profile Avatar - Opens Modal Directly */}
                        <button
                            type="button"
                            title="Profile Settings"
                            aria-label="Open profile settings"
                            aria-expanded={profileOpen}
                            onClick={toggleProfile}
                            className={`grid h-8 w-8 place-items-center overflow-hidden rounded-full border bg-emerald-950 text-[10px] font-semibold text-emerald-300 transition ${profileOpen
                                ? "border-emerald-400"
                                : "border-white/10 hover:border-emerald-400/60"
                                }`}
                        >
                            {avatar ? (
                                <img
                                    src={avatar}
                                    alt="Profile"
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                initials
                            )}
                        </button>

                        {/* Logout */}
                        {/* Logout */}
                        <button
                            type="button"
                            onClick={logout}
                            className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] font-medium text-slate-400 transition-all duration-200 hover:bg-red-500/10 hover:text-red-400"
                        >
                            <svg
                                viewBox="0 0 24 24"
                                className="h-3.5 w-3.5"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.7"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <path d="M9 17l5-5-5-5" />
                                <path d="M14 12H3" />
                                <path d="M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5" />
                            </svg>

                            <span>Logout</span>
                        </button>
                    </div>
                </div>
            </header>

            {/* Profile Modal - Rendered Outside Header */}
            {profileOpen && (
                <ProfileModal
                    user={user}
                    setUser={setUser}
                    onClose={closePanels}
                />
            )}
        </>
    );
}

export default DashboardNavbar;
