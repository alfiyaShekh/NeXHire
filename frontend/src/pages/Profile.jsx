import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const API = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

function Profile() {
    const navigate = useNavigate();
    const fileRef = useRef(null);
    const cachedUser = (() => {
        try { return JSON.parse(localStorage.getItem("nexhire_user") || "null"); }
        catch { return null; }
    })();
    const [profile, setProfile] = useState({ name: cachedUser?.name || "", email: cachedUser?.email || "", profile_image: cachedUser?.profile_image || null });
    const [draftName, setDraftName] = useState("");
    const [preview, setPreview] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    useEffect(() => {
        let active = true;
        const token = localStorage.getItem("nexhire_token");
        if (!token) { navigate("/login", { replace: true, state: { from: { pathname: "/profile" } } }); return; }
        fetch(`${API}/api/auth/profile`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" })
            .then(async (res) => {
                const contentType = res.headers.get("content-type") || "";
                const data = contentType.includes("application/json") ? await res.json() : {};
                if (!res.ok) {
                    if (res.status === 401) {
                        localStorage.removeItem("nexhire_token");
                        localStorage.removeItem("nexhire_user");
                        navigate("/login", { replace: true, state: { from: { pathname: "/profile" } } });
                        return;
                    }
                    throw new Error(data.detail || `Profile request failed (${res.status}). Make sure the updated backend is running.`);
                }
                if (!data || typeof data.name !== "string" || typeof data.email !== "string") {
                    throw new Error("The profile API returned incomplete user data.");
                }
                if (active) {
                    setProfile({ id: data.id, name: data.name, email: data.email, profile_image: data.profile_image || null });
                    setDraftName(data.name || "");
                    localStorage.setItem("nexhire_user", JSON.stringify(data));
                }
            })
            .catch((e) => { if (active) setError(e.message || "Could not load profile."); })
            .finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, [navigate]);

    const chooseImage = (event) => {
        const file = event.target.files?.[0];
        if (!file) return;
        if (!/^image\/(png|jpeg|webp)$/.test(file.type)) { setError("Choose a JPG, PNG, or WebP image."); event.target.value = ""; return; }
        if (file.size > 1.5 * 1024 * 1024) { setError("Profile picture must be 1.5 MB or smaller."); event.target.value = ""; return; }
        const reader = new FileReader();
        reader.onload = () => { setPreview(String(reader.result)); setError(""); setMessage("Preview ready. Save changes to keep it."); };
        reader.onerror = () => setError("Could not read this image.");
        reader.readAsDataURL(file);
    };

    const save = async (removeImage = false) => {
        setSaving(true); setError(""); setMessage("");
        try {
            const token = localStorage.getItem("nexhire_token");
            const response = await fetch(`${API}/api/auth/profile`, {
                method: "PUT",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                body: JSON.stringify({ name: draftName.trim(), profile_image: removeImage ? null : (preview ?? profile.profile_image ?? null) }),
            });
            const contentType = response.headers.get("content-type") || "";
            const data = contentType.includes("application/json") ? await response.json() : {};
            if (!response.ok) throw new Error(data.detail || `Could not save profile (${response.status}). Make sure the updated backend is running.`);
            setProfile(data); setDraftName(data.name); setPreview(null);
            localStorage.setItem("nexhire_user", JSON.stringify({ id: data.id, name: data.name, email: data.email, profile_image: data.profile_image }));
            if (fileRef.current) fileRef.current.value = "";
            setMessage("Profile saved successfully.");
        } catch (e) { setError(e.message); }
        finally { setSaving(false); }
    };

    const image = preview ?? profile.profile_image;
    const initials = (profile.name || "N").trim().split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();

    return <main className="min-h-screen bg-[#080b12] px-4 py-8 text-[#e7ebf1] sm:px-6">
        <div className="mx-auto max-w-3xl">
            <header className="mb-8 flex items-center justify-between">
                <Link to="/dashboard" className="text-sm text-emerald-400 hover:text-emerald-300">← Back to Dashboard</Link>
                <span className="text-sm font-semibold tracking-wide">NexHire <span className="text-emerald-400">Profile</span></span>
            </header>
            <section className="rounded-2xl border border-white/10 bg-[#0d131d] p-5 shadow-xl sm:p-8">
                <h1 className="text-2xl font-semibold">Profile settings</h1>
                <p className="mt-2 text-sm text-slate-400">Update your details and profile picture.</p>
                {loading ? <p className="py-10 text-sm text-slate-400">Loading profile…</p> : <>
                    <div className="my-8 flex flex-col items-start gap-5 sm:flex-row sm:items-center">
                        {image ? <img src={image} alt="Profile" className="h-24 w-24 rounded-full border border-white/10 object-cover" /> : <div className="grid h-24 w-24 place-items-center rounded-full border border-emerald-400/30 bg-emerald-400/10 text-2xl font-semibold text-emerald-300">{initials}</div>}
                        <div><div className="font-medium">Profile picture</div><p className="mt-1 text-xs text-slate-400">JPG, PNG, or WebP · Maximum 1.5 MB</p>
                            <div className="mt-3 flex flex-wrap gap-2"><button onClick={() => fileRef.current?.click()} className="rounded-lg bg-emerald-400 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-300">Upload / Replace</button>{image && <button onClick={() => { setPreview(null); save(true); }} disabled={saving} className="rounded-lg border border-white/15 px-4 py-2 text-sm text-slate-300 hover:bg-white/5">Remove picture</button>}</div>
                            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={chooseImage} className="hidden" />
                        </div>
                    </div>
                    <label className="mb-2 block text-sm font-medium" htmlFor="profile-name">Full name</label>
                    <input id="profile-name" value={draftName} onChange={(e) => setDraftName(e.target.value)} maxLength={100} className="w-full rounded-lg border border-white/10 bg-[#080d15] px-4 py-3 text-sm outline-none focus:border-emerald-400" />
                    <label className="mb-2 mt-5 block text-sm font-medium" htmlFor="profile-email">Email address</label>
                    <input id="profile-email" value={profile.email || ""} readOnly className="w-full cursor-not-allowed rounded-lg border border-white/10 bg-[#080d15] px-4 py-3 text-sm text-slate-500" />
                    {error && <p role="alert" className="mt-4 text-sm text-red-400">{error}</p>}{message && <p role="status" className="mt-4 text-sm text-emerald-300">{message}</p>}
                    <div className="mt-7 flex flex-wrap gap-3"><button disabled={saving || draftName.trim().length < 2} onClick={() => save(false)} className="rounded-lg bg-emerald-400 px-5 py-2.5 text-sm font-semibold text-slate-950 disabled:opacity-50">{saving ? "Saving…" : "Save changes"}</button><button onClick={() => navigate("/interview/history")} className="rounded-lg border border-white/15 px-5 py-2.5 text-sm hover:bg-white/5">Interview history</button></div>
                </>}
            </section>
        </div>
    </main>;
}
export default Profile;
