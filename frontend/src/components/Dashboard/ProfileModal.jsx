
import { useEffect, useState } from "react";

const API = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

function ProfileModal({ user, setUser, onClose }) {
  const [name, setName] = useState(user?.name || "");
  const [profileImage, setProfileImage] = useState(
    user?.profile_image || ""
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Close using Escape key.
  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === "Escape") onClose();
    };

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [onClose]);

  // Handle photo selection.
  const handleImageChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setError("");
    setSuccess("");

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Please select a JPG, PNG, or WebP image.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be less than 5 MB.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onloadend = () => {
      setProfileImage(reader.result);
    };

    reader.onerror = () => {
      setError("Unable to read the selected image.");
    };

    reader.readAsDataURL(file);
  };

  // Remove selected photo.
  const handleRemovePhoto = () => {
    setProfileImage("");
    setSuccess("");
  };

  // Save profile.
  const handleSave = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!name.trim()) {
      setError("Name cannot be empty.");
      return;
    }

    const token = localStorage.getItem("nexhire_token");

    if (!token) {
      setError("Your session has expired. Please log in again.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(`${API}/api/auth/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: name.trim(),
          profile_image: profileImage || null,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.detail ||
          data.message ||
          "Unable to update profile."
        );
      }

      const updatedUser = data.user
        ? { ...user, ...data.user }
        : { ...user, ...data };

      // Update React state and localStorage.
      setUser(updatedUser);

      localStorage.setItem(
        "nexhire_user",
        JSON.stringify(updatedUser)
      );

      setSuccess("Profile updated successfully.");

      setTimeout(() => {
        onClose();
      }, 700);

    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  // Generate initials.
  const initials = (name || "N")
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 px-3 py-4 backdrop-blur-md"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-modal-title"
        className="relative w-full max-w-[360px] overflow-hidden rounded-xl border border-white/10 bg-[#111821] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3">
          <div>
            <h2
              id="profile-modal-title"
              className="text-[13px] font-semibold text-white"
            >
              Profile Settings
            </h2>

            <p className="mt-0.5 text-[9px] text-slate-500">
              Manage your account information
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile settings"
            className="grid h-6 w-6 place-items-center rounded-md text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-3.5 w-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path d="m18 6-12 12M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSave}>
          <div className="px-4 py-4">

            {/* Profile Photo */}
            <div className="mb-5 flex flex-col items-center">
              <div className="relative">
                <div className="h-[76px] w-[76px] overflow-hidden rounded-full border-2 border-emerald-400/70 bg-emerald-950">
                  {profileImage ? (
                    <img
                      src={profileImage}
                      alt="Profile"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[21px] font-semibold text-emerald-300">
                      {initials}
                    </div>
                  )}
                </div>

                <span className="absolute bottom-0 right-0 grid h-6 w-6 place-items-center rounded-full border-2 border-[#111821] bg-emerald-400 text-[#07110d]">
                  <svg
                    viewBox="0 0 24 24"
                    className="h-3 w-3"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 20h9" />
                    <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
                  </svg>
                </span>
              </div>

              <p className="mt-2 text-[10px] font-medium text-white">
                Profile Picture
              </p>

              <div className="mt-2 flex items-center gap-3">
                <label className="cursor-pointer rounded-md border border-emerald-400/30 bg-emerald-400/10 px-3 py-1.5 text-[9px] font-medium text-emerald-300 transition hover:bg-emerald-400/20">
                  Change Photo

                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleImageChange}
                    className="hidden"
                  />
                </label>

                {profileImage && (
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    className="text-[9px] text-rose-400 transition hover:text-rose-300"
                  >
                    Remove
                  </button>
                )}
              </div>

              <p className="mt-1.5 text-[8px] text-slate-500">
                JPG, PNG or WebP · Maximum 5 MB
              </p>
            </div>

            {/* Editable Name */}
            <div className="mb-3">
              <label
                htmlFor="profile-name"
                className="mb-1.5 block text-[10px] font-medium text-slate-300"
              >
                Full Name
              </label>

              <input
                id="profile-name"
                type="text"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setError("");
                }}
                placeholder="Enter your name"
                maxLength={100}
                className="h-9 w-full rounded-md border border-white/10 bg-[#0b1119] px-3 text-[11px] text-white outline-none transition placeholder:text-slate-600 focus:border-emerald-400/60"
              />
            </div>

            {/* Error and Success Messages */}
            {error && (
              <p className="mb-3 rounded-md border border-rose-500/20 bg-rose-500/10 px-2.5 py-2 text-[9px] leading-relaxed text-rose-300">
                {error}
              </p>
            )}

            {success && (
              <p className="mb-3 rounded-md border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-2 text-[9px] text-emerald-300">
                {success}
              </p>
            )}

            {/* Buttons */}
            <div className="mt-5 flex items-center justify-end gap-2 border-t border-white/[0.07] pt-3">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="rounded-md border border-white/10 px-3.5 py-2 text-[10px] font-medium text-slate-300 transition hover:bg-white/5 disabled:opacity-50"
              >
                Close
              </button>

              <button
                type="submit"
                disabled={saving}
                className="rounded-md bg-emerald-400 px-4 py-2 text-[10px] font-semibold text-[#07110d] transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ProfileModal;
