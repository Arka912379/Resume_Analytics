import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Activity, CalendarDays, Flame, LogOut, Pencil } from "lucide-react";

import { Navigate, useNavigate } from "react-router-dom";
import useUserStore from "../stores/userStore.js";

const GENDER_OPTIONS = ["Male", "Female", "Other", "Prefer not to say"];
const BIO_MAX = 300;
const AVATAR_MAX_MB = 5;

const formatDate = (iso) => {
  if (!iso) return "";
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
};

const getInitials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

const todayISO = () => new Date().toISOString().split("T")[0];

function validate(values) {
  const errors = {};
  if (!values.fullName.trim()) errors.fullName = "Enter your full name.";
  if (!values.email.trim()) errors.email = "Enter your email address.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim()))
    errors.email = "Enter a valid email address.";
  const digits = values.mobile.replace(/\D/g, "");
  if (values.mobile && (digits.length < 7 || digits.length > 15 || !/^[+\d\s()-]+$/.test(values.mobile)))
    errors.mobile = "Enter a valid mobile number.";
  if (values.dob > todayISO()) errors.dob = "Date of birth can't be in the future.";
  if (values.bio.length > BIO_MAX) errors.bio = `Bio can be up to ${BIO_MAX} characters.`;
  return errors;
}

/* ----------------------------------------------------------------------------
   3. ICONS (inline SVG, no library needed)
   -------------------------------------------------------------------------- */
const ICONS = {
  user: (
    <>
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </>
  ),
  mail: (
    <>
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </>
  ),
  mars: (
    <>
      <path d="M16 3h5v5" />
      <path d="m21 3-6.75 6.75" />
      <circle cx="10" cy="14" r="6" />
    </>
  ),
  phone: (
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
  ),
  calendar: (
    <>
      <rect width="18" height="18" x="3" y="4" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </>
  ),
  file: (
    <>
      <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
      <path d="M14 2v6h6" />
      <path d="M16 13H8M16 17H8M10 9H8" />
    </>
  ),
  camera: (
    <>
      <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
      <circle cx="12" cy="13" r="3" />
    </>
  ),
  pencil: (
    <>
      <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
      <path d="m15 5 4 4" />
    </>
  ),
  chevron: <path d="m6 9 6 6 6-6" />,
  check: <path d="M20 6 9 17l-5-5" />,
  close: <path d="M18 6 6 18M6 6l12 12" />,
};

function Icon({ name, className = "h-6 w-6", strokeWidth = 2 }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {ICONS[name]}
    </svg>
  );
}

function Spinner() {
  return (
    <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity="0.25" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/* ----------------------------------------------------------------------------
   4. SMALL SHARED PIECES
   -------------------------------------------------------------------------- */
const TONES = {
  purple: "bg-[#8F72F7]",
  yellow: "bg-[#FFE74A]",
  green: "bg-[#6DE5A6]",
};

function Avatar({ src, name, className = "", textClass = "text-xl" }) {
  return (
    <div
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#A48CF6] font-extrabold text-black ${className}`}
    >
      {src ? (
        <img src={src} alt={`${name} profile`} className="h-full w-full object-cover" />
      ) : (
        <span className={textClass} aria-label={`${name} initials`}>
          {getInitials(name) || <Icon name="user" className="h-1/2 w-1/2" />}
        </span>
      )}
    </div>
  );
}

/* ----------------------------------------------------------------------------
   5. ProfileAvatarCard  (left lavender card)
   -------------------------------------------------------------------------- */
function ProfileAvatarCard({ name, email, src, disabled, onSelectFile, onRemove }) {
  const fileRef = useRef(null);
  const menuRef = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menuOpen]);

  const openPicker = () => {
    setMenuOpen(false);
    fileRef.current?.click();
  };

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (file) onSelectFile(file);
    e.target.value = ""; // allows picking the same file again
  };

  return (
    <section
      aria-label="Profile picture"
      className="relative flex min-h-0 flex-col items-center justify-center border-2 border-black bg-[#B9A7FB] px-2 py-0 shadow-[8px_8px_0_0_#000] sm:px-4 sm:py-3 max-[720px]:py-0"
    >
      {/* three-dot menu */}
      <div ref={menuRef} className="absolute right-5 top-4">
        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          aria-label="Picture options"
          className="flex h-8 w-12 items-center justify-center"
        >
          <svg viewBox="0 0 30 8" className="h-2 w-7" aria-hidden="true">
            <circle cx="4" cy="4" r="4" />
            <circle cx="15" cy="4" r="4" />
            <circle cx="26" cy="4" r="4" />
          </svg>
        </button>
        {menuOpen && (
          <div
            role="menu"
            className="absolute right-0 top-9 z-20 w-44 border-2 border-black bg-white shadow-[4px_4px_0_0_#000]"
          >
            <button
              type="button"
              role="menuitem"
              onClick={openPicker}
              disabled={disabled}
              className="block w-full px-4 py-2.5 text-left text-sm font-bold hover:bg-[#FFE74A] disabled:opacity-50"
            >
              Change picture
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                onRemove();
              }}
              disabled={disabled || !src}
              className="block w-full border-t-2 border-black px-4 py-2.5 text-left text-sm font-bold hover:bg-[#FFE74A] disabled:opacity-40 disabled:hover:bg-white"
            >
              Remove picture
            </button>
          </div>
        )}
      </div>

      {/* avatar + camera */}
      <div className="relative h-[270px] w-[270px] max-w-none shrink-0">
        <Avatar
          src={src}
          name={name}
          className="h-full w-full border-[3px] border-[#6D4FF0]"
          textClass="text-7xl sm:text-8xl"
        />
        <button
          type="button"
          onClick={openPicker}
          disabled={disabled}
          aria-label="Upload profile picture"
          className="absolute left-[85.5%] top-[85.5%] flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-[#CFC3FC] bg-[#7C5CFF] text-white transition-transform hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black disabled:opacity-60 sm:h-[62px] sm:w-[62px]"
        >
          <Icon name="camera" className="h-7 w-7" />
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={handleFile}
        />
      </div>

      <h2 className="mt-1 max-w-full break-words text-center text-lg font-extrabold leading-tight sm:mt-2 sm:text-2xl">
        {name}
      </h2>
      <p className="max-w-full break-all text-center text-xs text-black/70 sm:text-base">{email}</p>
    </section>
  );
}

/* ----------------------------------------------------------------------------
   6. ProfileForm  (right white card with the six fields)
   -------------------------------------------------------------------------- */
function FieldRow({ id, label, icon, tone, error, editing, top = false, wide = false, trailing, children }) {
  return (
    <div className={`min-h-0 ${top ? 'flex-[1.2]' : 'flex-1'} ${wide ? 'max-[720px]:col-span-2' : ''}`}>
      <div
        className={`flex min-h-[clamp(3.1rem,7vh,4.8rem)] border border-black bg-white transition-shadow ${
          editing ? "shadow-[4px_4px_0_0_#000] focus-within:bg-[#F4F0FF]" : ""
        }`}
      >
        <div
          className={`flex w-12 shrink-0 items-center justify-center border-r border-black sm:w-[60px] ${TONES[tone]} ${
            top ? "h-[clamp(3.1rem,7vh,4.8rem)] self-start border-b" : ""
          }`}
        >
          <Icon name={icon} className="h-6 w-6 sm:h-7 sm:w-7" />
        </div>
        <div className="flex min-w-0 flex-1 items-center gap-2 px-2 py-1.5 sm:px-3 sm:py-2">
          <div className="min-w-0 flex-1">
            <label htmlFor={id} className="block text-[15px] leading-tight text-black/80">
              {label}
            </label>
            {children}
          </div>
          {trailing}
        </div>
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm font-bold text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

const INPUT_CLS =
  "block w-full bg-transparent text-sm font-semibold leading-tight text-black outline-none placeholder:font-normal placeholder:text-black/35 read-only:cursor-default sm:text-lg";

function ProfileForm({ values, errors, isEditing, onChange }) {
  const dateRef = useRef(null);
  const bioRef = useRef(null);

  // grow the bio textarea with its content
  useLayoutEffect(() => {
    const el = bioRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [values.bio, isEditing]);

  const common = (field) => ({
    id: field,
    "aria-invalid": Boolean(errors[field]),
    "aria-describedby": errors[field] ? `${field}-error` : undefined,
  });

  const openDatePicker = () => {
    if (!isEditing) return;
    try {
      dateRef.current?.showPicker();
    } catch {
      dateRef.current?.focus();
    }
  };

  return (
    <section
      aria-label="Personal information"
      className="flex h-full min-h-0 flex-col gap-1.5 overflow-y-auto overscroll-contain border-2 border-black bg-white p-2 shadow-[8px_8px_0_0_#000] [scrollbar-color:#111_#eee] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-black [&::-webkit-scrollbar-track]:bg-[#eee] sm:gap-2 sm:p-3 max-[720px]:grid max-[720px]:grid-cols-2 max-[720px]:grid-rows-[repeat(4,minmax(min-content,1fr))_minmax(min-content,1.2fr)]"
    >
      <FieldRow id="fullName" label="Full Name" icon="user" tone="purple" error={errors.fullName} editing={isEditing} wide>
        <input
          {...common("fullName")}
          type="text"
          name="name"
          autoComplete="name"
          value={values.fullName}
          readOnly={!isEditing}
          tabIndex={isEditing ? 0 : -1}
          onChange={(e) => onChange("fullName", e.target.value)}
          className={INPUT_CLS}
        />
      </FieldRow>

      <FieldRow id="email" label="Email" icon="mail" tone="yellow" error={errors.email} editing={isEditing} wide>
        <input
          {...common("email")}
          type="email"
          name="email"
          autoComplete="email"
          value={values.email}
          readOnly
          className={INPUT_CLS}
        />
      </FieldRow>

      <FieldRow
        id="gender"
        label="Gender"
        icon="mars"
        tone="green"
        error={errors.gender}
        editing={isEditing}
        trailing={<Icon name="chevron" className="h-7 w-7 shrink-0" strokeWidth={2.5} />}
      >
        <select
          {...common("gender")}
          name="gender"
          value={values.gender}
          disabled={!isEditing}
          onChange={(e) => onChange("gender", e.target.value)}
          className={`${INPUT_CLS} cursor-pointer appearance-none disabled:cursor-default disabled:opacity-100 disabled:[-webkit-text-fill-color:#000]`}
        >
          <option value="">Not provided</option>
          {GENDER_OPTIONS.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
      </FieldRow>

      <FieldRow id="mobile" label="Mobile Number" icon="phone" tone="purple" error={errors.mobile} editing={isEditing}>
        <input
          {...common("mobile")}
          type="tel"
          inputMode="tel"
          name="tel"
          autoComplete="tel"
          placeholder="Not provided"
          value={values.mobile}
          readOnly={!isEditing}
          tabIndex={isEditing ? 0 : -1}
          onChange={(e) => onChange("mobile", e.target.value)}
          className={INPUT_CLS}
        />
      </FieldRow>

      <FieldRow
        id="dob"
        label="Date of Birth"
        icon="calendar"
        tone="yellow"
        error={errors.dob}
        editing={isEditing}
        wide
        trailing={
          <button
            type="button"
            onClick={openDatePicker}
            tabIndex={isEditing ? 0 : -1}
            aria-label="Open calendar"
            className={`shrink-0 ${isEditing ? "cursor-pointer" : "cursor-default"}`}
          >
            <Icon name="calendar" className="h-7 w-7" />
          </button>
        }
      >
        <input
          {...common("dob")}
          ref={dateRef}
          type={isEditing ? "date" : "text"}
          name="bday"
          max={todayISO()}
          placeholder="Not provided"
          value={isEditing ? values.dob : formatDate(values.dob)}
          readOnly={!isEditing}
          tabIndex={isEditing ? 0 : -1}
          onChange={(e) => onChange("dob", e.target.value)}
          className={`${INPUT_CLS} [&::-webkit-calendar-picker-indicator]:hidden`}
        />
      </FieldRow>

      <FieldRow id="bio" label="Bio" icon="file" tone="green" error={errors.bio} editing={isEditing} top wide>
        <textarea
          {...common("bio")}
          ref={bioRef}
          name="bio"
          rows={2}
          maxLength={BIO_MAX}
          value={values.bio}
          readOnly={!isEditing}
          tabIndex={isEditing ? 0 : -1}
          placeholder={isEditing ? "Tell us a little about yourself" : "Not provided"}
          onChange={(e) => onChange("bio", e.target.value)}
          className={`${INPUT_CLS} resize-none overflow-hidden font-normal leading-5 sm:text-base sm:leading-6`}
        />
        <p className="mt-1 text-right text-xs text-black/60" aria-live="polite">
          {values.bio.length}/{BIO_MAX}
        </p>
      </FieldRow>
    </section>
  );
}

/* ----------------------------------------------------------------------------
   7. ProfileActions  (Edit / Cancel / Save)
   -------------------------------------------------------------------------- */
const BTN =
  "inline-flex items-center justify-center gap-2 border-2 border-black px-4 py-2 text-base font-extrabold text-black shadow-[4px_4px_0_0_#000] transition-all hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#000] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black disabled:pointer-events-none disabled:opacity-60 sm:px-6 sm:py-2.5 sm:text-lg";

function ProfileActions({ isEditing, isSaving, onEdit, onCancel }) {
  return (
    <div className="flex shrink-0 flex-wrap justify-end gap-2 pt-1 sm:gap-3">
      {isEditing ? (
        <>
          <button key="cancel" type="button" onClick={onCancel} disabled={isSaving} className={`${BTN} bg-white`}>
            <Icon name="close" className="h-6 w-6" strokeWidth={2.5} />
            Cancel
          </button>
          <button key="save" type="submit" disabled={isSaving} className={`${BTN} bg-[#6DE5A6]`}>
            {isSaving ? <Spinner /> : <Icon name="check" className="h-6 w-6" strokeWidth={2.5} />}
            {isSaving ? "Saving..." : "Save Changes"}
          </button>
        </>
      ) : (
        <button key="edit" type="button" onClick={onEdit} className={`${BTN} bg-[#7C5CFF]`}>
          <Icon name="pencil" className="h-6 w-6" />
          Edit Profile
        </button>
      )}
    </div>
  );
}

/* ----------------------------------------------------------------------------
   8. DECORATIONS (dot grid + stairs from the reference, desktop only)
   -------------------------------------------------------------------------- */
function Decorations() {
  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-[340px] top-5 hidden h-[75px] w-[120px] bg-[radial-gradient(circle,#000_1.8px,transparent_2.2px)] [background-size:19px_19px] xl:block"
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 210 98"
        className="pointer-events-none absolute right-0 top-3 hidden h-[98px] w-[210px] xl:block"
      >
        <rect x="93" y="0" width="117" height="98" fill="#7C5CFF" />
        <rect x="70" y="0" width="23" height="87" fill="#000" />
        <rect x="47" y="25" width="23" height="62" fill="#000" />
        <rect x="23" y="50" width="24" height="37" fill="#000" />
        <rect x="0" y="72" width="23" height="15" fill="#000" />
      </svg>
    </>
  );
}

/* ----------------------------------------------------------------------------
   9. ProfilePage  (state + handlers; the only default export)

   -------------------------------------------------------------------------- */
export default function ProfilePage() {
  const user = useUserStore(state => state.userAllData);
  const strikeDay = useUserStore(state => state.strikeDay);
  const logout = useUserStore(state => state.logout);
  const updateProfile = useUserStore(state => state.updateProfile);
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);
  const profile = user && {
    fullName: user.fullName, email: user.email, mobile: user.mobile ?? "",
    gender: user.gender ?? "", dob: user.dob?.slice(0, 10) ?? "",
    bio: user.userBio ?? "", avatarUrl: user.imageUrl,
  };
  const [draft, setDraft] = useState(null); // data being edited
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState({});

  const [avatarPreview, setAvatarPreview] = useState(""); // blob: url of picked image
  const [avatarFile, setAvatarFile] = useState(null); // File to upload on save
  const [avatarRemoved, setAvatarRemoved] = useState(false);

  const [toast, setToast] = useState(null); // { type: "success" | "error", message }

  /* free the blob URL when it is replaced or the page unmounts */
  useEffect(
    () => () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    },
    [avatarPreview]
  );

  /* auto-hide toast */
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  if (!profile) return <Navigate to="/login" replace />;

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      await navigate("/login", { replace: true });
    } catch {
      setToast({ type: "error", message: "Could not finish logging out. Please try again." });
      setLoggingOut(false);
    }
  };

  const values = isEditing ? draft : profile;
  const shownAvatar = avatarPreview || (avatarRemoved ? "" : profile.avatarUrl);

  /* ---------- handlers ---------- */
  const startEdit = () => {
    setDraft({ ...profile });
    setErrors({});
    setIsEditing(true);
  };

  const resetAvatarChanges = () => {
    setAvatarPreview("");
    setAvatarFile(null);
    setAvatarRemoved(false);
  };

  const cancelEdit = () => {
    setIsEditing(false);
    setDraft(null);
    setErrors({});
    resetAvatarChanges();
  };

  const handleChange = (field, value) => {
    setDraft((d) => ({ ...d, [field]: value }));
    setErrors((e) => (e[field] ? { ...e, [field]: undefined } : e));
  };

  const handleSelectAvatar = (file) => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setToast({ type: "error", message: "Choose a JPG, PNG or WebP image." });
      return;
    }
    if (file.size > AVATAR_MAX_MB * 1024 * 1024) {
      setToast({ type: "error", message: `Image must be smaller than ${AVATAR_MAX_MB} MB.` });
      return;
    }
    setAvatarPreview(URL.createObjectURL(file));
    setAvatarFile(file);
    setAvatarRemoved(false);
    if (!isEditing) startEdit(); // picking a photo opens edit mode so it can be saved
  };

  const handleRemoveAvatar = () => {
    setAvatarPreview("");
    setAvatarFile(null);
    setAvatarRemoved(true);
    if (!isEditing) startEdit();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isEditing || isSaving) return;

    const found = validate(draft);
    setErrors(found);
    if (Object.keys(found).length) {
      document.getElementById(Object.keys(found)[0])?.focus();
      return;
    }

    setIsSaving(true);
    try {
      await updateProfile(draft, avatarFile, avatarRemoved);
      setIsEditing(false);
      setDraft(null);
      resetAvatarChanges();
      setToast({ type: "success", message: "Profile updated." });
    } catch (err) {
      if ([401, 403, 404].includes(err.response?.status)) {
        useUserStore.getState().clearSession();
        navigate("/login", { replace: true });
      } else {
        setToast({ type: "error", message: err.response?.data?.message || "Could not save your profile. Try again." });
      }
    } finally {
      setIsSaving(false);
    }
  };

  /* ---------- render ---------- */
  return (
    <div className="relative isolate -mt-3 flex h-[calc(100dvh-10.5rem)] min-h-0 flex-col overflow-hidden bg-[#F7F7F7] px-2 pb-2 font-sans text-black sm:px-4 max-[720px]:mt-0 max-[720px]:h-dvh">
      <Decorations />

      <form onSubmit={handleSubmit} noValidate className="relative z-10 flex min-h-0 flex-1 flex-col gap-2">
        <div className="grid min-h-0 flex-1 grid-cols-1 items-stretch gap-4 overflow-hidden pr-2 pb-2 min-[721px]:grid-cols-[minmax(270px,5fr)_minmax(0,8fr)] sm:gap-5 lg:gap-6">
          <ProfileAvatarCard
            name={profile.fullName}
            email={profile.email}
            src={shownAvatar}
            disabled={isSaving || loggingOut}
            onSelectFile={handleSelectAvatar}
            onRemove={handleRemoveAvatar}
          />
          <ProfileForm values={values} errors={errors} isEditing={isEditing} onChange={handleChange} />
        </div>

        <fieldset disabled={loggingOut} className="shrink-0">
          <ProfileActions isEditing={isEditing} isSaving={isSaving} onEdit={startEdit} onCancel={cancelEdit} />
        </fieldset>
      </form>

      {/* <section aria-labelledby="account-details-title" className="relative mt-8 border-2 border-black bg-white shadow-[6px_6px_0_#111]">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-black px-4 py-3 sm:px-6">
          <h2 id="account-details-title" className="text-xl font-black tracking-tight sm:text-2xl">Account details</h2>
          <button type="button" disabled={loggingOut || isSaving} onClick={handleLogout}
            className="inline-flex items-center gap-2 border-2 border-black bg-[#ffd93b] px-3 py-2 text-sm font-bold shadow-[3px_3px_0_#111] hover:bg-[#ffe979] focus-visible:outline-2 focus-visible:outline-offset-4 disabled:opacity-60">
            <LogOut size={16} aria-hidden="true" /> {loggingOut ? "Logging out..." : "Log out"}
          </button>
        </header>
        <div className="grid gap-5 p-4 sm:p-6 md:grid-cols-[minmax(12rem,1fr)_minmax(0,2fr)]">
          <dl className="flex flex-col justify-between gap-4 border-2 border-black bg-[#b9a7fb] p-5 shadow-[4px_4px_0_#111]">
            <dt className="flex items-center justify-between gap-3 text-sm font-black uppercase tracking-wide">
              Active streak
              <span className="grid size-10 place-items-center rounded-full border-2 border-black bg-[#ffd93b]">
                <Flame size={22} aria-hidden="true" />
              </span>
            </dt>
            <dd className="flex flex-wrap items-baseline gap-2">
              <strong className="text-6xl leading-none font-black tracking-tighter tabular-nums">{strikeDay}</strong>
              <span className="text-xl font-bold">{strikeDay === 1 ? "day" : "days"}</span>
            </dd>
          </dl>
          <dl className="divide-y divide-black/20">
            {[
              { label: "Joined", date: user.createdAt, Icon: CalendarDays, color: "bg-[#b9a7fb]" },
              { label: "Profile updated", date: user.updatedAt, Icon: Pencil, color: "bg-[#6de5a6]" },
              { label: "Last API activity", date: user.apiCallDate, Icon: Activity, color: "bg-[#ffd93b]" },
            ].map(({ label, date, Icon, color }) => (
              <div key={label} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-3">
                <dt className="flex items-center gap-3 text-sm font-semibold">
                  <span className={`grid size-8 place-items-center border border-black ${color}`}><Icon size={16} aria-hidden="true" /></span>
                  {label}
                </dt>
                <dd className="text-sm font-bold">{formatDate(date?.slice(0, 10)) || "Not available"}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section> */}

      {toast && (
        <div
          role="status"
          className={`fixed bottom-6 left-1/2 z-50 -translate-x-1/2 border-2 border-black px-5 py-3 font-extrabold shadow-[5px_5px_0_0_#000] ${
            toast.type === "success" ? "bg-[#6DE5A6]" : "bg-red-300"
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
