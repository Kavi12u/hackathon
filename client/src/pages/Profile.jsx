
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "framer-motion";
import api from "../lib/api";
import { useAuth } from "../context/AuthContext";
import {
  User,
  Calendar,
  CheckCircle2,
  Clock,
  Flame,
  TreePine,
  ArrowRight,
  Leaf,
  Building2,
  AlertCircle,
  Pencil,
  Trash2,
  Image as ImageIcon,
  X,
  Edit2,
  Sparkles,
  Heart,
  TrendingUp,
  ShieldCheck,
  Camera,
  MapPin,
  RefreshCw,
  Activity,
  Users,
  Check,
  Send,
} from "lucide-react";
import ConfirmModal from "../components/ConfirmModal";
import EditEventModal from "../components/EditEventModal";

/* -------------------------------------------------------
   Animation Variants
------------------------------------------------------- */

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.05,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 22 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: "easeOut" },
  },
};

const cardHover = {
  y: -4,
  transition: { duration: 0.2 },
};

const MotionCard = ({ children, className = "", delay = 0 }) => (
  <motion.div
    variants={itemVariants}
    whileHover={cardHover}
    className={className}
    style={{ transitionDelay: `${delay}s` }}
  >
    {children}
  </motion.div>
);

const SectionTitle = ({ icon: Icon, title, count, color = "emerald" }) => (
  <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
    <div className="flex items-center gap-3 min-w-0">
      <div className={`w-9 h-9 rounded-xl bg-${color}-500/10 border border-${color}-500/20 flex items-center justify-center shrink-0`}>
        <Icon className={`w-4 h-4 text-${color}-400`} />
      </div>
      <h2 className="text-sm font-black text-primary truncate">{title}</h2>
    </div>
    {count !== undefined && (
      <span className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[10px] font-bold text-muted shrink-0">
        {count} total
      </span>
    )}
  </div>
);

const EmptyState = ({ icon: Icon, title, description }) => (
  <motion.div
    initial={{ opacity: 0, scale: 0.96 }}
    animate={{ opacity: 1, scale: 1 }}
    className="flex flex-col items-center justify-center text-center py-12 px-5"
  >
    <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-4">
      <Icon className="w-6 h-6 text-emerald-400" />
    </div>
    <p className="text-sm font-black text-primary">{title}</p>
    <p className="text-xs text-muted mt-1.5 max-w-xs leading-relaxed">
      {description}
    </p>
  </motion.div>
);

const StatCard = ({ icon: Icon, label, value, color, index }) => (
  <MotionCard delay={index * 0.04}>
    <div className="relative overflow-hidden glass-card-subtle rounded-2xl p-4 border border-white/10 group">
      <div className={`absolute -right-5 -top-5 w-20 h-20 rounded-full bg-${color}-500/10 blur-2xl group-hover:bg-${color}-500/20 transition-colors`} />

      <div className="relative">
        <div className={`w-9 h-9 rounded-xl bg-${color}-500/10 border border-${color}-500/20 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform`}>
          <Icon className={`w-4 h-4 text-${color}-400`} />
        </div>

        <motion.p
          key={value}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-2xl sm:text-3xl font-black text-primary tracking-tight"
        >
          {value}
        </motion.p>

        <p className="text-[10px] font-bold text-muted uppercase tracking-wider mt-1">
          {label}
        </p>
      </div>
    </div>
  </MotionCard>
);

/* -------------------------------------------------------
   Main Profile Component
------------------------------------------------------- */

export default function Profile() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, isAuthenticated, isAdmin, refreshUser } = useAuth();

  const [events, setEvents] = useState([]);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [cancelSeconds, setCancelSeconds] = useState(0);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);

  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [avatarUploading, setAvatarUploading] = useState(false);

  const [editingName, setEditingName] = useState(false);
  const [newName, setNewName] = useState(user?.name || "");
  const [nameUploading, setNameUploading] = useState(false);

  const [editingPostId, setEditingPostId] = useState(null);
  const [editCaption, setEditCaption] = useState("");
  const [deletingPostId, setDeletingPostId] = useState(null);

  const [editModalEvent, setEditModalEvent] = useState(null);

  const onNavigate = navigate;

  /* -------------------------------------------------------
     Fetch Profile Data
  ------------------------------------------------------- */

  const fetchProfileData = async () => {
    if (!isAuthenticated) return;

    try {
      setLoading(true);

      const [eventsRes, postsRes] = await Promise.all([
        api.get("/events"),
        api.get("/posts"),
      ]);

      const allEvents = eventsRes.data.events || [];
      const allPosts = postsRes.data.posts || [];

      if (user?.role === "organization") {
        setEvents(
          allEvents.filter((event) => event.createdBy === user?.id)
        );
      } else {
        setEvents(
          allEvents.filter(
            (event) =>
              event.isJoined ||
              event.createdBy === user?.id ||
              event.userParticipationStatus
          )
        );
      }

      setPosts(
        allPosts.filter(
          (post) => String(post.userId) === String(user?.id)
        )
      );
    } catch (err) {
      console.error("Failed to load profile data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfileData();
  }, [isAuthenticated, user?.id]);

  useEffect(() => {
    if (isAdmin) navigate("/admin");
  }, [isAdmin, navigate]);

  /* -------------------------------------------------------
     Name Cooldown
  ------------------------------------------------------- */

  const getCooldownRemaining = () => {
    if (!user?.lastNameChangedAt) return 0;

    const diffDays =
      (Date.now() - new Date(user.lastNameChangedAt).getTime()) /
      (1000 * 60 * 60 * 24);

    return Math.max(0, Math.ceil(7 - diffDays));
  };

  const cooldownDays = getCooldownRemaining();
  const canChangeName = cooldownDays <= 0;

  /* -------------------------------------------------------
     Organization Cancel Timer
  ------------------------------------------------------- */

  useEffect(() => {
    const compute = () => {
      if (
        user?.orgInfo?.status !== "pending" ||
        !user?.orgInfo?.submittedAt
      ) {
        setCancelSeconds(0);
        return;
      }

      const allowedAt =
        new Date(user.orgInfo.submittedAt).getTime() +
        5 * 60 * 1000;

      const remaining = Math.ceil(
        (allowedAt - Date.now()) / 1000
      );

      setCancelSeconds(Math.max(0, remaining));
    };

    compute();

    const timer = setInterval(compute, 1000);
    return () => clearInterval(timer);
  }, [user?.orgInfo?.status, user?.orgInfo?.submittedAt]);

  const cancelMM = String(Math.floor(cancelSeconds / 60)).padStart(2, "0");
  const cancelSS = String(cancelSeconds % 60).padStart(2, "0");

  /* -------------------------------------------------------
     Avatar Upload
  ------------------------------------------------------- */

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!/\.(jpg|jpeg|png|webp)$/i.test(file.name)) {
      alert("Only jpg/png/webp allowed");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert("File too large (max 5MB)");
      e.target.value = "";
      return;
    }

    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const clearAvatarPreview = () => {
    if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    setAvatarFile(null);
    setAvatarPreview(null);
  };

  const handleUploadAvatar = async () => {
    if (!avatarFile) return;

    setAvatarUploading(true);

    try {
      const formData = new FormData();
      formData.append("avatar", avatarFile);

      await api.patch("/users/me/avatar", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      await refreshUser();
      clearAvatarPreview();
      await fetchProfileData();
    } catch (err) {
      console.error("Failed to upload avatar:", err);
      alert(
        err.response?.data?.error?.message ||
        "Failed to upload avatar"
      );
    } finally {
      setAvatarUploading(false);
    }
  };

  useEffect(() => {
    return () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    };
  }, [avatarPreview]);

  /* -------------------------------------------------------
     Name Update
  ------------------------------------------------------- */

  const handleNameChange = async (e) => {
    e.preventDefault();

    if (!newName.trim()) return;

    setNameUploading(true);

    try {
      await api.patch("/users/me/name", {
        name: newName.trim(),
      });

      await refreshUser();
      setEditingName(false);
      await fetchProfileData();
    } catch (err) {
      if (err.response?.status === 403) {
        const remaining =
          err.response?.data?.error?.remainingDays || 0;

        alert(
          t("profile.nameCooldown", {
            count: remaining,
            days: remaining,
          })
        );
      } else {
        alert(
          err.response?.data?.error?.message ||
          "Failed to change name"
        );
      }
    } finally {
      setNameUploading(false);
    }
  };

  /* -------------------------------------------------------
     Cancel Organization Application
  ------------------------------------------------------- */

  const handleCancelOrgApplication = async () => {
    try {
      const res = await api.post(
        `/users/${user.id}/org-application/cancel`
      );

      if (res.data.ok) {
        await refreshUser();
        setShowCancelConfirm(false);
      }
    } catch (err) {
      if (err.response?.status === 429) {
        const remaining =
          err.response?.data?.error?.remainingSeconds || 0;

        setCancelSeconds(remaining);

        alert(
          t("profile.cancelRequestTimer", {
            mm: String(Math.floor(remaining / 60)).padStart(2, "0"),
            ss: String(remaining % 60).padStart(2, "0"),
          })
        );
      } else {
        alert(
          err.response?.data?.error?.message ||
          "Failed to cancel application"
        );
      }
    }
  };

  /* -------------------------------------------------------
     Post Edit / Delete
  ------------------------------------------------------- */

  const handleEditPost = (post) => {
    setEditingPostId(post.id);
    setEditCaption(post.caption || "");
  };

  const handleSaveEditPost = async (postId) => {
    if (!editCaption.trim()) return;

    try {
      await api.patch(`/posts/${postId}`, {
        caption: editCaption.trim(),
      });

      setPosts((prev) =>
        prev.map((post) =>
          post.id === postId
            ? { ...post, caption: editCaption.trim() }
            : post
        )
      );

      setEditingPostId(null);
      setEditCaption("");
    } catch (err) {
      alert(
        err.response?.data?.error?.message ||
        "Failed to edit post"
      );
    }
  };

  const confirmDeletePost = async () => {
    if (!deletingPostId) return;

    try {
      await api.delete(`/posts/${deletingPostId}`);

      setPosts((prev) =>
        prev.filter((post) => post.id !== deletingPostId)
      );

      setDeletingPostId(null);
    } catch (err) {
      alert(
        err.response?.data?.error?.message ||
        "Failed to delete post"
      );
    }
  };

  /* -------------------------------------------------------
     Event Edit
  ------------------------------------------------------- */

  const handleEventEditSuccess = (updatedEvent) => {
    setEvents((prev) =>
      prev.map((event) =>
        event.id === updatedEvent.id
          ? { ...event, ...updatedEvent }
          : event
      )
    );

    setEditModalEvent(null);
  };

  /* -------------------------------------------------------
     Authentication States
  ------------------------------------------------------- */

  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto py-16 px-5">
        <motion.div
          initial={{ opacity: 0, y: 25, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          className="glass-panel rounded-3xl p-8 text-center border border-white/10 shadow-2xl"
        >
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto mb-5">
            <User className="w-8 h-8 text-emerald-400" />
          </div>

          <h2 className="text-lg font-black text-primary">
            Sign in to view your Eco Profile
          </h2>

          <p className="text-xs text-muted mt-2 mb-6 leading-relaxed">
            Track your volunteer hours, verified impact milestones,
            and community posts.
          </p>

          <button
            onClick={() => navigate("/login")}
            className="w-full py-3 rounded-xl btn-forest text-white text-xs font-black shadow-lg hover:scale-[1.02] active:scale-95 transition-all"
          >
            Log In
          </button>
        </motion.div>
      </div>
    );
  }

  if (isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <div className="w-10 h-10 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin" />
        <p className="text-xs text-muted mt-4">
          Redirecting to Admin Panel...
        </p>
      </div>
    );
  }

  /* -------------------------------------------------------
     Computed Stats
  ------------------------------------------------------- */

  const eventsJoinedCount = events.length;

  const completedCount = events.filter(
    (event) => event.userParticipationStatus === "completed"
  ).length;

  const postsSharedCount = posts.length;

  const totalReactionsReceived = posts.reduce((acc, post) => {
    const reactions = post.reactions || {};

    return (
      acc +
      (reactions.like?.length || 0) +
      (reactions.celebrate?.length || 0) +
      (reactions.insightful?.length || 0)
    );
  }, 0);

  /* -------------------------------------------------------
     Main UI
  ------------------------------------------------------- */

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="max-w-6xl mx-auto px-3 sm:px-5 pb-12 space-y-6"
    >
      {/* ===============================================
          PROFILE HERO
      =============================================== */}

      <MotionCard className="relative">
        <div className="relative overflow-hidden glass-panel rounded-[2rem] border border-white/10 shadow-2xl">
          {/* Decorative background */}
          <div className="absolute -top-28 -right-20 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-32 -left-20 w-72 h-72 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative p-5 sm:p-8">
            {/* Top Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div className="flex items-center gap-4 min-w-0">
                {/* Avatar */}
                <div className="relative shrink-0 group">
                  <motion.div
                    whileHover={{ scale: 1.05, rotate: 2 }}
                    className="relative"
                  >
                    <img
                      src={
                        avatarPreview ||
                        user?.avatarUrl ||
                        "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150"
                      }
                      alt={user?.name}
                      className="w-20 h-20 sm:w-24 sm:h-24 rounded-[1.7rem] object-cover border-2 border-emerald-500/30 shadow-xl"
                    />

                    <div className="absolute inset-0 rounded-[1.7rem] bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <Camera className="w-6 h-6 text-white" />
                    </div>
                  </motion.div>

                  <button
                    onClick={() =>
                      document
                        .getElementById("input-profile-avatar")
                        ?.click()
                    }
                    className="absolute -bottom-2 -right-2 w-8 h-8 rounded-xl bg-emerald-600 text-white border-2 border-[#123329] flex items-center justify-center shadow-lg hover:bg-emerald-500 hover:scale-110 transition-all"
                    title={t("common.editAvatar")}
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                  </button>

                  <input
                    id="input-profile-avatar"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleAvatarChange}
                    className="hidden"
                  />
                </div>

                {/* User information */}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {editingName ? (
                      <input
                        autoFocus
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        className="w-full max-w-52 bg-white/5 border border-emerald-500/40 rounded-lg px-2 py-1 text-base font-black text-primary outline-none"
                      />
                    ) : (
                      <h1 className="text-xl sm:text-2xl font-black text-primary truncate">
                        {user?.name}
                      </h1>
                    )}

                    <span className="px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      {user?.role}
                    </span>
                  </div>

                  <p className="text-xs text-muted mt-1 truncate">
                    {user?.email}
                  </p>

                  {user?.orgInfo && (
                    <div className="flex items-center gap-1.5 mt-2 text-[11px] font-bold text-emerald-400">
                      <TreePine className="w-3.5 h-3.5" />
                      <span className="truncate">
                        {user.orgInfo.orgName} ({user.orgInfo.orgType})
                      </span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 mt-3">
                    {!editingName && canChangeName && (
                      <button
                        onClick={() => {
                          setNewName(user?.name || "");
                          setEditingName(true);
                        }}
                        className="text-[10px] font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 transition-colors"
                      >
                        <Edit2 className="w-3 h-3" />
                        {t("profile.editName")}
                      </button>
                    )}

                    {!editingName && !canChangeName && (
                      <span className="text-[10px] font-bold text-rose-400">
                        {t("profile.nameCooldown", {
                          count: cooldownDays,
                          days: cooldownDays,
                        })}
                      </span>
                    )}

                    {user?.orgInfo?.status === "pending" && (
                      <span className="px-2 py-1 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[9px] font-black flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        ORG PENDING
                      </span>
                    )}

                    {user?.orgInfo?.status === "rejected" && (
                      <span className="px-2 py-1 rounded-lg bg-rose-500/10 text-rose-400 border border-rose-500/20 text-[9px] font-black flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" />
                        ORG REJECTED
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Active badge */}
              <motion.div
                whileHover={{ scale: 1.04 }}
                className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 self-start sm:self-center"
              >
                <motion.span
                  animate={{ rotate: [0, 15, -15, 0] }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  🌱
                </motion.span>
                <span className="text-[10px] font-black text-emerald-400 uppercase tracking-wider">
                  {t("pages.profile.activeSteward")}
                </span>
              </motion.div>
            </div>

            {/* Name edit form */}
            <AnimatePresence>
              {editingName && (
                <motion.form
                  initial={{ opacity: 0, height: 0, y: -8 }}
                  animate={{ opacity: 1, height: "auto", y: 0 }}
                  exit={{ opacity: 0, height: 0 }}
                  onSubmit={handleNameChange}
                  className="flex flex-wrap items-center gap-2 mt-5 overflow-hidden"
                >
                  <input
                    autoFocus
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="flex-1 min-w-0 px-4 py-2.5 text-xs glass-input rounded-xl text-primary outline-none"
                    placeholder="Enter your name"
                  />

                  <button
                    type="submit"
                    disabled={nameUploading || !newName.trim()}
                    className="px-4 py-2.5 text-xs font-bold btn-forest rounded-xl disabled:opacity-50"
                  >
                    {nameUploading ? "Saving..." : "Save"}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setEditingName(false);
                      setNewName(user?.name || "");
                    }}
                    className="px-4 py-2.5 text-xs font-bold text-muted hover:bg-white/10 rounded-xl"
                  >
                    Cancel
                  </button>
                </motion.form>
              )}
            </AnimatePresence>

            {/* Avatar upload preview */}
            <AnimatePresence>
              {avatarFile && (
                <motion.div
                  initial={{ opacity: 0, y: 12, height: 0 }}
                  animate={{ opacity: 1, y: 0, height: "auto" }}
                  exit={{ opacity: 0, y: 12, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="flex flex-wrap items-center gap-3 p-3 mt-5 rounded-2xl bg-emerald-500/5 border border-emerald-500/20">
                    <img
                      src={avatarPreview}
                      alt="Avatar preview"
                      className="w-11 h-11 rounded-xl object-cover"
                    />

                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-primary truncate">
                        {avatarFile.name}
                      </p>
                      <p className="text-[10px] text-muted">
                        {(avatarFile.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>

                    {avatarUploading ? (
                      <span className="text-[10px] font-bold text-emerald-400 animate-pulse">
                        Uploading...
                      </span>
                    ) : (
                      <button
                        onClick={handleUploadAvatar}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black transition-colors"
                      >
                        Upload
                      </button>
                    )}

                    <button
                      disabled={avatarUploading}
                      onClick={clearAvatarPreview}
                      className="p-2 rounded-lg text-muted hover:text-rose-400 hover:bg-rose-500/10 transition-colors disabled:opacity-40"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Divider */}
            <div className="h-px bg-gradient-to-r from-transparent via-white/15 to-transparent my-7" />

            {/* Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <StatCard
                icon={user?.role === "organization" ? Building2 : Calendar}
                label={
                  user?.role === "organization"
                    ? t("profile.eventsHosted")
                    : "Events Joined"
                }
                value={eventsJoinedCount}
                color="emerald"
                index={0}
              />

              <StatCard
                icon={CheckCircle2}
                label="Completed & Verified"
                value={completedCount}
                color="teal"
                index={1}
              />

              <StatCard
                icon={Flame}
                label="Posts Shared"
                value={postsSharedCount}
                color="amber"
                index={2}
              />

              <StatCard
                icon={Heart}
                label="Total Reactions"
                value={totalReactionsReceived}
                color="rose"
                index={3}
              />
            </div>
          </div>
        </div>
      </MotionCard>

      {/* ===============================================
          ORGANIZATION APPLICATION
      =============================================== */}

      {user?.role === "volunteer" && (
        <MotionCard>
          <div className="glass-panel rounded-3xl p-5 sm:p-6 border border-white/10 shadow-xl">
            {!user?.orgInfo ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-500/10 border border-emerald-500/20 flex items-center justify-center">
                    <Building2 className="w-5 h-5 text-emerald-400" />
                  </div>

                  <div>
                    <h3 className="text-sm font-black text-primary">
                      {t("pages.applyOrg.title")}
                    </h3>
                    <p className="text-[11px] text-muted mt-1">
                      {t("pages.applyOrg.subtitle")}
                    </p>
                  </div>
                </div>

                <button
                  id="btn-apply-org-from-profile"
                  onClick={() => navigate("/apply-org")}
                  className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl btn-forest text-white text-xs font-black shadow-lg hover:scale-[1.02] active:scale-95 transition-all"
                >
                  Apply Now
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            ) : user.orgInfo.status === "pending" ? (
              <div className="flex flex-col sm:flex-row gap-4 sm:items-center">
                <div className="w-11 h-11 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5 text-amber-400" />
                </div>

                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-black text-amber-300">
                      Organization Application Pending
                    </h3>
                    <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                  </div>

                  <p className="text-[11px] text-muted mt-1 leading-relaxed">
                    Your organization application is under review.
                    You'll be notified once an admin decides.
                  </p>
                </div>

                {cancelSeconds > 0 ? (
                  <div className="px-4 py-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-center">
                    <p className="text-[9px] font-bold text-amber-400 uppercase tracking-wider">
                      Cancel available in
                    </p>
                    <p className="text-lg font-black text-amber-300 tabular-nums">
                      {cancelMM}:{cancelSS}
                    </p>
                  </div>
                ) : (
                  <button
                    id="btn-cancel-org-application"
                    onClick={() => setShowCancelConfirm(true)}
                    className="px-4 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 hover:bg-rose-500/20 text-xs font-bold transition-all"
                  >
                    {t("profile.cancelRequest")}
                  </button>
                )}
              </div>
            ) : user.orgInfo.status === "rejected" ? (
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="w-11 h-11 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center shrink-0">
                  <AlertCircle className="w-5 h-5 text-rose-400" />
                </div>

                <div className="flex-1">
                  <h3 className="text-sm font-black text-rose-300">
                    Organization Application Rejected
                  </h3>

                  <p className="text-[11px] text-muted mt-1 leading-relaxed">
                    {user.orgInfo.rejectionReason
                      ? `Reason: ${user.orgInfo.rejectionReason}`
                      : "Your application was not approved."}{" "}
                    You may re-apply with updated details.
                  </p>
                </div>

                <button
                  onClick={() => navigate("/apply-org")}
                  className="px-4 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 hover:bg-rose-500/20 text-xs font-bold transition-all"
                >
                  Re-apply
                </button>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5 text-emerald-400" />
                </div>

                <div className="flex-1">
                  <h3 className="text-sm font-black text-emerald-300">
                    Organization Status Active
                  </h3>
                  <p className="text-[11px] text-muted mt-1">
                    Your organization is approved. Refresh to unlock org features.
                  </p>
                </div>

                <button
                  onClick={() => window.location.reload()}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl btn-forest text-white text-xs font-bold"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Refresh
                </button>
              </div>
            )}
          </div>
        </MotionCard>
      )}

      {/* ===============================================
          EVENTS & POSTS
      =============================================== */}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* MY EVENTS */}
        <MotionCard>
          <div className="glass-panel rounded-3xl p-5 sm:p-6 border border-white/10 shadow-xl h-full">
            <SectionTitle
              icon={Calendar}
              title={
                user?.role === "organization"
                  ? "My Hosted Events"
                  : "My Eco Events"
              }
              count={events.length}
            />

            {loading ? (
              <div className="space-y-3 pt-5">
                {[1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="h-24 rounded-2xl bg-white/5 animate-pulse"
                  />
                ))}
              </div>
            ) : events.length === 0 ? (
              <EmptyState
                icon={Calendar}
                title="No events yet"
                description={
                  user?.role === "organization"
                    ? "You haven't hosted any events yet. Create your first event!"
                    : "You haven't joined any events yet. Check the Map to find one!"
                }
              />
            ) : (
              <motion.div
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                className="space-y-3 pt-5"
              >
                {events.map((evt) => {
                  const status =
                    evt.userParticipationStatus ||
                    (evt.isJoined ? "joined" : "in_progress");

                  return (
                    <motion.div
                      key={evt.id}
                      variants={itemVariants}
                      whileHover={{
                        y: -3,
                        borderColor: "rgba(16,185,129,0.35)",
                      }}
                      className="p-4 rounded-2xl bg-white/[0.025] border border-white/10 hover:bg-white/[0.05] transition-colors"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <h4 className="text-xs font-black text-primary line-clamp-2">
                            {evt.title}
                          </h4>

                          <div className="flex flex-wrap items-center gap-2 mt-2 text-[10px] text-muted">
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {evt.targetDate
                                ? new Date(evt.targetDate).toLocaleDateString()
                                : "Date unavailable"}
                            </span>

                            {evt.orgName && (
                              <span className="flex items-center gap-1 truncate">
                                <Building2 className="w-3 h-3" />
                                {evt.orgName}
                              </span>
                            )}
                          </div>
                        </div>

                        <span
                          className={`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase shrink-0 ${
                            status === "completed"
                              ? "bg-teal-500/10 text-teal-300 border border-teal-500/20"
                              : status === "in_progress"
                              ? "bg-amber-500/10 text-amber-300 border border-amber-500/20"
                              : "bg-emerald-500/10 text-emerald-300 border border-emerald-500/20"
                          }`}
                        >
                          {status === "completed"
                            ? "Completed"
                            : status === "in_progress"
                            ? "In Progress"
                            : "Joined"}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-white/10">
                        <span className="text-[10px] text-muted font-medium truncate">
                          {evt.metricLabel || "Hours/Items metric"}
                        </span>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => navigate(`/events/${evt.id}`)}
                            className="flex items-center gap-1 text-[10px] font-black text-emerald-400 hover:text-emerald-300 transition-colors"
                          >
                            View
                            <ArrowRight className="w-3 h-3" />
                          </button>

                          {user?.id &&
                            evt.createdBy &&
                            String(user.id) === String(evt.createdBy) && (
                              <>
                                <button
                                  onClick={() => setEditModalEvent(evt)}
                                  className="p-1.5 rounded-lg text-emerald-400 hover:bg-emerald-500/10 transition-colors"
                                  title="Edit event"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>

                                <button
                                  onClick={() => {
                                    if (
                                      window.confirm(
                                        t("confirmModal.deleteEventMessage")
                                      )
                                    ) {
                                      navigate(
                                        `/events/${evt.id}?delete=1`
                                      );
                                    }
                                  }}
                                  className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10 transition-colors"
                                  title="Delete event"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </motion.div>
            )}
          </div>
        </MotionCard>

        {/* MY POSTS */}
        <MotionCard>
          <div className="glass-panel rounded-3xl p-5 sm:p-6 border border-white/10 shadow-xl h-full">
            <SectionTitle
              icon={Flame}
              title="My Shared Updates"
              count={posts.length}
            />

            {loading ? (
              <div className="space-y-3 pt-5">
                {[1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="h-24 rounded-2xl bg-white/5 animate-pulse"
                  />
                ))}
              </div>
            ) : posts.length === 0 ? (
              <EmptyState
                icon={Send}
                title="No posts yet"
                description="No posts shared yet. Go to Feed to publish an update!"
              />
            ) : (
              <motion.div
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                className="space-y-3 pt-5"
              >
                <AnimatePresence mode="popLayout">
                  {posts.map((post) => (
                    <motion.div
                      key={post.id}
                      layout
                      variants={itemVariants}
                      exit={{
                        opacity: 0,
                        scale: 0.95,
                        x: -15,
                        transition: { duration: 0.2 },
                      }}
                      className="p-4 rounded-2xl bg-white/[0.025] border border-white/10 hover:bg-white/[0.05] transition-colors"
                    >
                      {editingPostId === post.id ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            handleSaveEditPost(post.id);
                          }}
                          className="space-y-3"
                        >
                          <textarea
                            value={editCaption}
                            onChange={(e) =>
                              setEditCaption(e.target.value)
                            }
                            rows={4}
                            className="w-full p-3 text-xs glass-input rounded-xl focus:outline-none leading-relaxed text-primary resize-y"
                            placeholder="Write your update..."
                          />

                          <div className="flex items-center justify-between">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPostId(null);
                                setEditCaption("");
                              }}
                              className="px-3 py-2 rounded-lg text-[10px] font-bold text-muted hover:bg-white/10"
                            >
                              Cancel
                            </button>

                            <button
                              type="submit"
                              disabled={!editCaption.trim()}
                              className="flex items-center gap-1.5 px-4 py-2 rounded-lg btn-forest text-white text-[10px] font-black disabled:opacity-50"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Save Changes
                            </button>
                          </div>
                        </form>
                      ) : (
                        <>
                          <p className="text-xs text-primary leading-relaxed font-medium whitespace-pre-wrap line-clamp-4">
                            {post.caption}
                          </p>

                          {post.photos?.length > 0 && (
                            <div className="flex gap-2 overflow-x-auto py-3 scrollbar-thin">
                              {post.photos.map((img, index) => (
                                <motion.img
                                  key={index}
                                  whileHover={{ scale: 1.05 }}
                                  src={img}
                                  alt="Post attachment"
                                  className="w-16 h-16 rounded-xl object-cover border border-white/10 shrink-0"
                                />
                              ))}
                            </div>
                          )}

                          <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-3 border-t border-white/10">
                            <span className="text-[10px] text-muted">
                              {new Date(post.createdAt).toLocaleDateString()}
                            </span>

                            <div className="flex items-center gap-2.5 text-[10px] text-muted">
                              <span>👍 {post.reactions?.like?.length || 0}</span>
                              <span>🎉 {post.reactions?.celebrate?.length || 0}</span>
                              <span>💡 {post.reactions?.insightful?.length || 0}</span>
                            </div>

                            {String(post.userId) === String(user?.id) && (
                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => handleEditPost(post)}
                                  className="p-2 rounded-lg text-emerald-400 hover:bg-emerald-500/10 transition-colors"
                                  title={t("post.edit")}
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>

                                <button
                                  onClick={() => setDeletingPostId(post.id)}
                                  className="p-2 rounded-lg text-rose-400 hover:bg-rose-500/10 transition-colors"
                                  title={t("post.delete")}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        </>
                      )}
                    </motion.div>
                  ))}
                </AnimatePresence>
              </motion.div>
            )}
          </div>
        </MotionCard>
      </div>

      {/* ===============================================
          MODALS
      =============================================== */}

      <ConfirmModal
        isOpen={deletingPostId !== null}
        onClose={() => setDeletingPostId(null)}
        onConfirm={confirmDeletePost}
        title={t("confirmModal.deletePostTitle")}
        message={t("confirmModal.deletePostMessage")}
        confirmText={t("confirmModal.confirm")}
        cancelText={t("confirmModal.cancel")}
        variant="danger"
      />

      <ConfirmModal
        isOpen={showCancelConfirm}
        onClose={() => setShowCancelConfirm(false)}
        onConfirm={handleCancelOrgApplication}
        title={t("profile.cancelConfirmTitle")}
        message={t("profile.cancelConfirmMessage")}
        confirmText={t("confirmModal.confirm")}
        cancelText={t("confirmModal.cancel")}
        variant="danger"
      />

      <EditEventModal
        isOpen={editModalEvent !== null}
        onClose={() => setEditModalEvent(null)}
        event={editModalEvent}
        onSuccess={handleEventEditSuccess}
      />
    </motion.div>
  );
}
