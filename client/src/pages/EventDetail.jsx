
import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import api, { uploadFiles } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import LeafletMap from "../components/LeafletMap";
import ConfirmModal from "../components/ConfirmModal";
import EditEventModal from "../components/EditEventModal";

import {
  Calendar,
  MapPin,
  Users,
  CheckCircle2,
  AlertCircle,
  MessageSquare,
  Clock,
  Leaf,
  ArrowLeft,
  Send,
  CornerDownRight,
  ThumbsUp,
  PartyPopper,
  Lightbulb,
  Upload,
  Image as ImageIcon,
  Check,
  Award,
  Tag,
  Share2,
  X,
  ChevronLeft,
  ChevronRight,
  FilePenLine,
} from "lucide-react";

// ------------------------------------------------------
// Theme styles
// ------------------------------------------------------

const getThemeStyles = (isDark) => ({
  panel: isDark
    ? "bg-slate-900/70 border-white/[0.08] shadow-black/20"
    : "bg-white/90 border-slate-200 shadow-slate-200/60",

  panelHover: isDark
    ? "hover:bg-slate-800/80 hover:border-emerald-500/20"
    : "hover:bg-white hover:border-emerald-300 hover:shadow-emerald-100/60",

  modal: isDark
    ? "bg-slate-950/95 border-white/10 text-white"
    : "bg-white/95 border-slate-200 text-slate-900",

  modalSecondary: isDark
    ? "bg-white/[0.05] border-white/10"
    : "bg-slate-50 border-slate-200",

  text: isDark ? "text-slate-100" : "text-slate-900",

  muted: isDark ? "text-slate-400" : "text-slate-500",

  subtle: isDark ? "text-slate-300" : "text-slate-600",

  input: isDark
    ? "bg-slate-900 border-white/10 text-white placeholder:text-slate-500"
    : "bg-white border-slate-200 text-slate-900 placeholder:text-slate-400",

  divider: isDark ? "border-white/10" : "border-slate-200",

  overlay: "bg-black/60 backdrop-blur-xl",
});

// ------------------------------------------------------
// Animation presets
// ------------------------------------------------------

const createAnimations = (reduceMotion) => ({
  page: {
    initial: reduceMotion
      ? { opacity: 1 }
      : { opacity: 0, y: 24, filter: "blur(5px)" },

    animate: {
      opacity: 1,
      y: 0,
      filter: "blur(0px)",
    },

    exit: reduceMotion
      ? { opacity: 1 }
      : { opacity: 0, y: -12 },

    transition: {
      duration: reduceMotion ? 0 : 0.5,
      ease: [0.22, 1, 0.36, 1],
    },
  },

  section: {
    hidden: reduceMotion
      ? { opacity: 1 }
      : { opacity: 0, y: 28 },

    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: reduceMotion ? 0 : 0.55,
        ease: [0.22, 1, 0.36, 1],
      },
    },
  },

  stagger: {
    hidden: {},

    visible: {
      transition: {
        staggerChildren: reduceMotion ? 0 : 0.08,
        delayChildren: reduceMotion ? 0 : 0.05,
      },
    },
  },

  item: {
    hidden: reduceMotion
      ? { opacity: 1 }
      : { opacity: 0, y: 18 },

    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: reduceMotion ? 0 : 0.4,
        ease: "easeOut",
      },
    },
  },

  modal: {
    hidden: reduceMotion
      ? { opacity: 0 }
      : { opacity: 0, scale: 0.94, y: 20 },

    visible: {
      opacity: 1,
      scale: 1,
      y: 0,
      transition: {
        duration: reduceMotion ? 0 : 0.3,
        ease: [0.22, 1, 0.36, 1],
      },
    },

    exit: reduceMotion
      ? { opacity: 0 }
      : { opacity: 0, scale: 0.96, y: 12 },
  },
});

const MotionButton = motion.button;

// ------------------------------------------------------
// Reusable animated card
// ------------------------------------------------------

const cardHover = (reduceMotion) =>
  reduceMotion
    ? {}
    : {
        y: -4,
        transition: { duration: 0.2, ease: "easeOut" },
      };

// ------------------------------------------------------
// Main component
// ------------------------------------------------------

export default function EventDetail() {
  const { t, i18n } = useTranslation();
  const { eventId } = useParams();
  const navigate = useNavigate();
  const onNavigate = navigate;

  const { user, isAuthenticated, isVolunteer, refreshUser } = useAuth();
  const { isDark } = useTheme();

  const theme = getThemeStyles(isDark);

  const reduceMotion = useReducedMotion();
  const animation = createAnimations(reduceMotion);

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [countdownRemaining, setCountdownRemaining] = useState(0);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const [applicants, setApplicants] = useState([]);
  const [loadingApplicants, setLoadingApplicants] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [profileData, setProfileData] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(false);

  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [replyingToId, setReplyingToId] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [commentSubmitting, setCommentSubmitting] = useState(false);

  const [progressNote, setProgressNote] = useState("");
  const [progressMetric, setProgressMetric] = useState(1);
  const [progressPhotos, setProgressPhotos] = useState([]);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [uploadingProgress, setUploadingProgress] = useState(false);
  const [eventProgressList, setEventProgressList] = useState([]);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(0);

  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showJoinConfirm, setShowJoinConfirm] = useState(false);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const [slideIndex, setSlideIndex] = useState(0);

  const isHost =
    user?.id &&
    event?.createdBy &&
    String(user.id) === String(event.createdBy);

  // ------------------------------------------------------
  // API functions
  // ------------------------------------------------------

  const fetchEventData = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/events/${eventId}`);
      setEvent(res.data.event);
    } catch (err) {
      console.error("Failed to load event:", err);
      setErrorMsg(
        err.response?.data?.error?.message ||
          "Failed to load event details"
      );
    } finally {
      setLoading(false);
    }
  };

  const fetchComments = async () => {
    try {
      const res = await api.get(`/events/${eventId}/comments`);
      setComments(res.data.comments || []);
    } catch (err) {
      console.warn("Failed to fetch comments:", err);
    }
  };

  const fetchProgress = async () => {
    if (!isAuthenticated) return;

    try {
      const res = await api.get(`/events/${eventId}/progress`);
      setEventProgressList(res.data.progress || []);
    } catch (err) {
      console.warn("Failed to fetch progress logs:", err);
    }
  };

  const fetchApplicants = async () => {
    if (!isHost) return;

    setLoadingApplicants(true);

    try {
      const res = await api.get(`/events/${eventId}/participants`);
      setApplicants(res.data.participants || []);
    } catch (err) {
      console.warn("Failed to fetch applicants:", err);
    } finally {
      setLoadingApplicants(false);
    }
  };

  const fetchUserProfile = async (userId) => {
    setLoadingProfile(true);

    try {
      const res = await api.get(`/events/user/${userId}/profile`);
      setProfileData(res.data);
    } catch (err) {
      console.warn("Failed to fetch profile:", err);
    } finally {
      setLoadingProfile(false);
    }
  };

  const handleApprove = async (userId) => {
    try {
      await api.patch(`/events/${eventId}/participants/${userId}/approve`);

      setApplicants((prev) =>
        prev.map((p) =>
          p.user._id === userId ? { ...p, status: "joined" } : p
        )
      );

      setEvent((prev) => ({
        ...prev,
        participantCount: (prev.participantCount || 0) + 1,
      }));
    } catch (err) {
      setErrorMsg(
        err.response?.data?.error?.message || "Failed to approve"
      );
    }
  };

  const handleReject = async (userId) => {
    try {
      await api.patch(`/events/${eventId}/participants/${userId}/reject`);

      setApplicants((prev) =>
        prev.filter((p) => p.user._id !== userId)
      );
    } catch (err) {
      setErrorMsg(
        err.response?.data?.error?.message || "Failed to reject"
      );
    }
  };

  const openEditModal = () => setShowEditModal(true);

  const handleDeleteEvent = async () => {
    try {
      await api.delete(`/events/${eventId}`);
      onNavigate("/events");
    } catch (err) {
      setErrorMsg(
        err.response?.data?.error?.message || "Failed to delete event"
      );
    }
  };

  // ------------------------------------------------------
  // Initial data loading
  // ------------------------------------------------------

  useEffect(() => {
    if (eventId) {
      fetchEventData();
      fetchComments();
      fetchProgress();
    }
  }, [eventId]);

  useEffect(() => {
    if (isHost && eventId) {
      fetchApplicants();
    }
  }, [isHost, eventId]);

  // ------------------------------------------------------
  // Join / Leave
  // ------------------------------------------------------

  const handleJoin = async () => {
    if (!isAuthenticated) {
      onNavigate("/login");
      return;
    }

    setShowJoinConfirm(true);
  };

  const confirmJoin = async () => {
    setActionLoading(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const res = await api.post(`/events/${eventId}/join`);

      setEvent((prev) => ({
        ...prev,
        isJoined: true,
        participantCount: res.data.participantCount,
        userParticipationStatus:
          res.data.userParticipationStatus || "joined",
      }));

      setSuccessMsg(
        "You've joined this eco-action! See you there."
      );

      fetchProgress();
    } catch (err) {
      setErrorMsg(
        err.response?.data?.error?.message || "Failed to join event"
      );
    } finally {
      setActionLoading(false);
      setShowJoinConfirm(false);
    }
  };

  const handleLeave = () => setShowLeaveConfirm(true);

  const confirmLeave = async () => {
    setActionLoading(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const res = await api.delete(`/events/${eventId}/leave`);

      setEvent((prev) => ({
        ...prev,
        isJoined: false,
        participantCount: res.data.participantCount,
        userParticipationStatus: null,
      }));

      setSuccessMsg("You have left the event.");
    } catch (err) {
      setErrorMsg(
        err.response?.data?.error?.message || "Failed to leave event"
      );
    } finally {
      setActionLoading(false);
      setShowLeaveConfirm(false);
    }
  };

  // ------------------------------------------------------
  // Pending request countdown
  // ------------------------------------------------------

  const COOLDOWN_MS = 5 * 60 * 1000;

  useEffect(() => {
    const status = event?.userParticipationStatus;
    const requestedAt = event?.userParticipationRequestedAt;

    if (!status || status !== "pending" || !requestedAt) {
      setCountdownRemaining(0);
      return;
    }

    const elapsed =
      Date.now() - new Date(requestedAt).getTime();

    let remaining = Math.max(0, COOLDOWN_MS - elapsed);

    setCountdownRemaining(remaining);

    const timer = setInterval(() => {
      remaining -= 1000;

      if (remaining <= 0) {
        setCountdownRemaining(0);
        clearInterval(timer);
      } else {
        setCountdownRemaining(remaining);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [
    event,
    event?.userParticipationStatus,
    event?.userParticipationRequestedAt,
  ]);

  const handleCancelRequest = async () => {
    if (!isAuthenticated) {
      onNavigate("/login");
      return;
    }

    if (countdownRemaining > 0) return;

    setCancelLoading(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const res = await api.delete(
        `/events/${eventId}/join-request`
      );

      setEvent((prev) => ({
        ...prev,
        isJoined: false,
        participantCount: res.data.participantCount,
        userParticipationStatus: null,
        userParticipationRequestedAt: null,
      }));

      setCountdownRemaining(0);

      setSuccessMsg(
        t("pages.eventDetail.cancelRequestSuccess") ||
          "Join request cancelled."
      );
    } catch (err) {
      setErrorMsg(
        err.response?.data?.error?.message ||
          "Failed to cancel request."
      );
    } finally {
      setCancelLoading(false);
    }
  };

  // ------------------------------------------------------
  // Comments
  // ------------------------------------------------------

  const handlePostComment = async (e) => {
    e.preventDefault();

    if (!commentText.trim()) return;

    if (!isAuthenticated) {
      onNavigate("/login");
      return;
    }

    setCommentSubmitting(true);

    try {
      const res = await api.post(
        `/events/${eventId}/comments`,
        {
          content: commentText.trim(),
          parentId: null,
        }
      );

      setComments((prev) => [...prev, res.data.comment]);
      setCommentText("");
    } catch (err) {
      console.error("Failed to post comment:", err);
    } finally {
      setCommentSubmitting(false);
    }
  };

  const handlePostReply = async (parentId) => {
    if (!replyText.trim()) return;

    if (!isAuthenticated) {
      onNavigate("/login");
      return;
    }

    setCommentSubmitting(true);

    try {
      const res = await api.post(
        `/events/${eventId}/comments`,
        {
          content: replyText.trim(),
          parentId,
        }
      );

      setComments((prev) => [...prev, res.data.comment]);
      setReplyText("");
      setReplyingToId(null);
    } catch (err) {
      console.error("Failed to post reply:", err);
    } finally {
      setCommentSubmitting(false);
    }
  };

  const handleCommentReact = async (commentId, type) => {
    if (!isAuthenticated) {
      onNavigate("/login");
      return;
    }

    try {
      const res = await api.post(
        `/comments/${commentId}/react`,
        { type }
      );

      setComments((prev) =>
        prev.map((c) =>
          c.id === commentId
            ? { ...c, reactions: res.data.reactions }
            : c
        )
      );
    } catch (err) {
      console.error("Failed to react to comment:", err);
    }
  };

  // ------------------------------------------------------
  // Progress upload
  // ------------------------------------------------------

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []).slice(0, 4);
    setSelectedFiles(files);
  };

  const handleSubmitProgress = async (e) => {
    e.preventDefault();

    if (!isAuthenticated) return;

    setUploadingProgress(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      let uploadedUrls = [];

      if (selectedFiles.length > 0) {
        uploadedUrls = await uploadFiles(selectedFiles);
      }

      const res = await api.post(
        `/events/${eventId}/progress`,
        {
          note: progressNote,
          metricValue: Number(progressMetric),
          photos: uploadedUrls,
        }
      );

      setEventProgressList((prev) => [
        res.data.progress,
        ...prev,
      ]);

      setEvent((prev) => ({
        ...prev,
        userParticipationStatus: "in_progress",
      }));

      setSuccessMsg(
        "Progress logged successfully! Your organizer will review and verify it."
      );

      setProgressNote("");
      setProgressMetric(1);
      setSelectedFiles([]);
    } catch (err) {
      setErrorMsg(
        err.response?.data?.error?.message ||
          "Failed to submit progress"
      );
    } finally {
      setUploadingProgress(false);
    }
  };

  // ------------------------------------------------------
  // Derived values
  // ------------------------------------------------------

  const images = (event?.gallery || []).slice(0, 4);
  const hasImages = images.length > 0;

  const filledQuota = event?.participantCount ?? 0;
  const quotaMax = event?.quota || 20;

  const quotaPct = Math.min(
    100,
    Math.round((filledQuota / quotaMax) * 100)
  );

  const isFull = filledQuota >= quotaMax;
  const isUpcoming = event?.status === "upcoming";
  const isJoined = event?.isJoined;

  // ------------------------------------------------------
  // Loading state
  // ------------------------------------------------------

  if (loading) {
    return (
      <motion.div
        {...animation.page}
        className="max-w-4xl mx-auto py-20 text-center"
      >
        <div className="relative w-16 h-16 mx-auto mb-5">
          <motion.div
            animate={reduceMotion ? {} : { rotate: 360 }}
            transition={{
              repeat: Infinity,
              duration: 1.2,
              ease: "linear",
            }}
            className="absolute inset-0 rounded-full border-[3px] border-emerald-500/20 border-t-emerald-500"
          />

          <motion.div
            animate={
              reduceMotion ? {} : { scale: [0.9, 1.12, 0.9] }
            }
            transition={{
              repeat: Infinity,
              duration: 1.6,
            }}
            className="absolute inset-3 rounded-full bg-emerald-500/10 flex items-center justify-center"
          >
            <Leaf className="w-5 h-5 text-emerald-500" />
          </motion.div>
        </div>

        <h2 className={`text-sm font-black ${theme.text}`}>
          {t("pages.eventDetail.loadingDetails")}
        </h2>

        <p className={`text-xs mt-2 ${theme.muted}`}>
          Preparing your eco-action experience...
        </p>
      </motion.div>
    );
  }

  // ------------------------------------------------------
  // Not found
  // ------------------------------------------------------

  if (!event) {
    return (
      <motion.div
        {...animation.page}
        className={`max-w-xl mx-auto py-16 text-center rounded-3xl p-8 shadow-xl border backdrop-blur-xl ${theme.panel}`}
      >
        <motion.div
          initial={reduceMotion ? {} : { scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 220 }}
          className="w-16 h-16 rounded-2xl bg-rose-500/10 flex items-center justify-center mx-auto mb-5"
        >
          <AlertCircle className="w-8 h-8 text-rose-500" />
        </motion.div>

        <h2 className={`text-lg font-black ${theme.text}`}>
          {t("pages.eventDetail.eventNotFound")}
        </h2>

        <p className={`text-sm mt-2 ${theme.muted}`}>
          {errorMsg || t("pages.eventDetail.eventRemoved")}
        </p>

        <MotionButton
          whileHover={reduceMotion ? {} : { scale: 1.04, y: -2 }}
          whileTap={{ scale: 0.96 }}
          onClick={() => onNavigate("/")}
          className="mt-6 px-5 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-xl text-sm font-extrabold shadow-lg shadow-emerald-600/20"
        >
          {t("pages.eventDetail.backToEventsMap")}
        </MotionButton>
      </motion.div>
    );
  }

  // ------------------------------------------------------
  // Main component
  // ------------------------------------------------------

  return (
    <motion.div
      initial={animation.page.initial}
      animate={animation.page.animate}
      exit={animation.page.exit}
      transition={animation.page.transition}
      className="max-w-5xl mx-auto space-y-6 pb-12"
    >
      {/* Back button */}

      <MotionButton
        whileHover={reduceMotion ? {} : { x: -4 }}
        whileTap={{ scale: 0.96 }}
        id="btn-back-to-map"
        onClick={() => onNavigate("/map")}
        className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold transition-all shadow-sm border backdrop-blur-xl ${theme.panel} ${theme.muted} hover:text-emerald-500`}
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{t("pages.eventDetail.backToEventsMap")}</span>
      </MotionButton>

      {/* Notifications */}

      <AnimatePresence mode="wait">
        {successMsg && (
          <motion.div
            key="success"
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            className={`p-4 backdrop-blur-xl border border-emerald-500/30 rounded-2xl text-xs font-semibold flex items-center justify-between shadow-lg ${
              isDark
                ? "bg-emerald-900/20 text-emerald-200"
                : "bg-emerald-50 text-emerald-800"
            }`}
          >
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
              <span>{successMsg}</span>
            </div>

            <button
              onClick={() => setSuccessMsg("")}
              className="text-emerald-500 hover:text-emerald-700 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}

        {errorMsg && (
          <motion.div
            key="error"
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            className={`p-4 backdrop-blur-xl border border-rose-500/30 rounded-2xl text-xs font-semibold flex items-center justify-between shadow-lg ${
              isDark
                ? "bg-rose-900/20 text-rose-200"
                : "bg-rose-50 text-rose-800"
            }`}
          >
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-rose-500 shrink-0" />
              <span>{errorMsg}</span>
            </div>

            <button
              onClick={() => setErrorMsg("")}
              className="text-rose-500 hover:text-rose-700 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --------------------------------------------------
          Hero image slideshow
      -------------------------------------------------- */}

      <motion.section
        variants={animation.section}
        initial="hidden"
        animate="visible"
        className="relative"
      >
        <div
          className={`relative aspect-[16/9] lg:aspect-[21/9] w-full overflow-hidden rounded-[2rem] shadow-2xl border ${
            isDark
              ? "border-white/10 shadow-black/30"
              : "border-slate-200 shadow-slate-300/40"
          }`}
        >
          {hasImages ? (
            <>
              <AnimatePresence mode="wait">
                <motion.img
                  key={images[slideIndex]}
                  src={images[slideIndex]}
                  alt={event.title}
                  initial={
                    reduceMotion
                      ? { opacity: 1 }
                      : { opacity: 0, scale: 1.06 }
                  }
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.02 }}
                  transition={{ duration: reduceMotion ? 0 : 0.65 }}
                  className="absolute inset-0 w-full h-full object-cover"
                  loading="lazy"
                />
              </AnimatePresence>

              <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-black/20 pointer-events-none" />

              {/* Previous */}

              <MotionButton
                whileHover={reduceMotion ? {} : { scale: 1.12, x: -2 }}
                whileTap={{ scale: 0.9 }}
                onClick={() =>
                  setSlideIndex(
                    (i) => (i - 1 + images.length) % images.length
                  )
                }
                className="absolute left-4 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/85 backdrop-blur-xl text-slate-900 flex items-center justify-center shadow-xl border border-white/40"
                aria-label="Previous image"
              >
                <ChevronLeft className="w-5 h-5" />
              </MotionButton>

              {/* Next */}

              <MotionButton
                whileHover={reduceMotion ? {} : { scale: 1.12, x: 2 }}
                whileTap={{ scale: 0.9 }}
                onClick={() =>
                  setSlideIndex((i) => (i + 1) % images.length)
                }
                className="absolute right-4 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/85 backdrop-blur-xl text-slate-900 flex items-center justify-center shadow-xl border border-white/40"
                aria-label="Next image"
              >
                <ChevronRight className="w-5 h-5" />
              </MotionButton>

              {/* Image counter */}

              <div className="absolute top-5 left-5 z-20 flex items-center gap-2 px-3 py-2 rounded-full bg-black/40 backdrop-blur-xl text-white border border-white/20">
                <ImageIcon className="w-3.5 h-3.5" />

                <span className="text-xs font-bold tabular-nums">
                  {String(slideIndex + 1).padStart(2, "0")}
                  <span className="text-white/50 mx-1">/</span>
                  {String(images.length).padStart(2, "0")}
                </span>
              </div>

              {/* Slide indicators */}

              {images.length > 1 && (
                <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
                  {images.map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => setSlideIndex(idx)}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        idx === slideIndex
                          ? "w-8 bg-white"
                          : "w-2 bg-white/50 hover:bg-white/80"
                      }`}
                      aria-label={`Image ${idx + 1}`}
                    />
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-emerald-950 via-slate-900 to-teal-950 flex items-center justify-center">
              <motion.div
                animate={
                  reduceMotion
                    ? {}
                    : { y: [0, -10, 0], rotate: [0, 4, -4, 0] }
                }
                transition={{ duration: 4, repeat: Infinity }}
                className="w-24 h-24 rounded-3xl bg-white/5 border border-white/10 flex items-center justify-center backdrop-blur-xl"
              >
                <Leaf className="w-12 h-12 text-emerald-400/70" />
              </motion.div>
            </div>
          )}
        </div>
      </motion.section>

      {/* --------------------------------------------------
          Event information
      -------------------------------------------------- */}

      <motion.section
        variants={animation.stagger}
        initial="hidden"
        animate="visible"
        className="px-1 sm:px-3 space-y-6"
      >
        {/* Event heading */}

        <motion.div
          variants={animation.item}
          className="flex flex-col lg:flex-row lg:items-start justify-between gap-5"
        >
          <div className="flex-1 min-w-0">
            {/* Status */}

            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider border backdrop-blur-xl ${
                event.status === "upcoming"
                  ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/30"
                  : event.status === "ongoing"
                  ? "bg-amber-500/10 text-amber-500 border-amber-500/30"
                  : "bg-stone-500/10 text-stone-500 border-stone-500/30"
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />

              {event.status === "upcoming"
                ? t("pages.eventDetail.statusUpcoming")
                : event.status === "ongoing"
                ? t("pages.eventDetail.statusOngoing")
                : t("pages.eventDetail.statusCompleted")}
            </span>

            {/* Organization */}

            <div className="flex items-center gap-3 mt-4 mb-4">
              <motion.img
                whileHover={reduceMotion ? {} : { scale: 1.08, rotate: 3 }}
                src={
                  event.orgAvatar ||
                  event.organizer?.avatarUrl ||
                  "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100"
                }
                alt={event.orgName}
                className="w-11 h-11 rounded-2xl object-cover border border-emerald-500/20 shadow-lg"
              />

              <div className="min-w-0">
                <div className={`font-black text-sm truncate ${theme.text}`}>
                  {event.orgName}
                </div>

                <span
                  className={`inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full text-[9px] font-black border ${
                    event.approved
                      ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/30"
                      : "bg-amber-500/10 text-amber-500 border-amber-500/30"
                  }`}
                >
                  {event.approved ? (
                    <CheckCircle2 className="w-3 h-3" />
                  ) : (
                    <Clock className="w-3 h-3" />
                  )}

                  {event.approved ? "Verified" : "Pending"}
                </span>
              </div>
            </div>

            {/* Title */}

            <motion.h1
              initial={reduceMotion ? {} : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: reduceMotion ? 0 : 0.15, duration: 0.55 }}
              className={`text-2xl sm:text-3xl lg:text-4xl font-black leading-tight tracking-tight ${theme.text}`}
            >
              {event.title}
            </motion.h1>
          </div>

          {/* Action area */}

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {user?.role === "organization" ? (
              <span className="px-3 py-2 bg-amber-500/10 text-amber-500 rounded-xl text-xs font-black border border-amber-500/30 flex items-center gap-2">
                <AlertCircle className="w-4 h-4" />
                {t("pages.eventDetail.orgCannotJoin")}
              </span>
            ) : isHost ? (
              <>
                <span className="px-3 py-2 bg-emerald-500/10 text-emerald-500 rounded-xl text-xs font-black border border-emerald-500/30 flex items-center gap-2">
                  <Check className="w-4 h-4" />
                  {t("pages.eventDetail.youAreHost")}
                </span>

                <MotionButton
                  whileHover={reduceMotion ? {} : { y: -2 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={openEditModal}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-emerald-500 hover:bg-emerald-500/10 border border-emerald-500/30 transition-all"
                >
                  {t("pages.eventDetail.manageEvent")}
                </MotionButton>

                <MotionButton
                  whileHover={reduceMotion ? {} : { y: -2 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setShowDeleteConfirm(true)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-rose-500 hover:bg-rose-500/10 border border-rose-500/30 transition-all"
                >
                  {t("pages.eventDetail.deleteEvent")}
                </MotionButton>
              </>
            ) : isUpcoming ? (
              event.userParticipationStatus === "pending" ? (
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-3 py-2 bg-amber-500/10 text-amber-500 rounded-xl text-xs font-black border border-amber-500/30 flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5" />
                    {t("pages.eventDetail.requestSent")}
                  </span>

                  {countdownRemaining > 0 ? (
                    <button
                      disabled
                      className="px-3 py-2 rounded-xl text-xs font-bold border border-rose-500/30 text-rose-400 bg-rose-500/10 disabled:opacity-60"
                    >
                      {t("pages.eventDetail.cancelRequestTimer", {
                        mm: String(
                          Math.floor(countdownRemaining / 60000)
                        ).padStart(2, "0"),
                        ss: String(
                          Math.floor(
                            (countdownRemaining % 60000) / 1000
                          )
                        ).padStart(2, "0"),
                      })}
                    </button>
                  ) : (
                    <MotionButton
                      whileHover={reduceMotion ? {} : { scale: 1.03 }}
                      whileTap={{ scale: 0.96 }}
                      id="btn-cancel-request"
                      onClick={handleCancelRequest}
                      disabled={cancelLoading}
                      className="px-3 py-2 rounded-xl text-xs font-bold border border-rose-500/30 text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 disabled:opacity-60"
                    >
                      {cancelLoading
                        ? "Cancelling..."
                        : t("pages.eventDetail.cancelRequest")}
                    </MotionButton>
                  )}
                </div>
              ) : isJoined ? (
                <div className="flex items-center gap-2">
                  <span className="px-3 py-2 bg-emerald-500/10 text-emerald-500 rounded-xl text-xs font-black border border-emerald-500/30 flex items-center gap-2">
                    <Check className="w-4 h-4" />
                    {t("pages.eventDetail.joined")}
                  </span>

                  <MotionButton
                    whileHover={reduceMotion ? {} : { scale: 1.04 }}
                    whileTap={{ scale: 0.96 }}
                    id="btn-leave-event"
                    onClick={handleLeave}
                    disabled={actionLoading}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-rose-500 hover:bg-rose-500/10 border border-rose-500/30 transition-all"
                  >
                    {t("pages.eventDetail.leave")}
                  </MotionButton>
                </div>
              ) : (
                <MotionButton
                  whileHover={
                    isFull || reduceMotion
                      ? {}
                      : { scale: 1.04, y: -2 }
                  }
                  whileTap={{ scale: 0.96 }}
                  id="btn-join-event"
                  onClick={handleJoin}
                  disabled={actionLoading || isFull}
                  className={`group relative overflow-hidden px-6 py-3 rounded-xl text-xs font-black text-white bg-gradient-to-r from-emerald-600 to-teal-500 shadow-lg shadow-emerald-600/20 transition-all border border-emerald-400/30 ${
                    isFull ? "opacity-50 cursor-not-allowed" : ""
                  }`}
                >
                  <span className="relative z-10 flex items-center gap-2">
                    <Leaf className="w-4 h-4 group-hover:rotate-[-15deg] transition-transform" />

                    {isFull
                      ? t("pages.eventDetail.eventFull")
                      : actionLoading
                      ? "Joining..."
                      : t("pages.eventDetail.joinAsVolunteer")}
                  </span>

                  {!isFull && (
                    <motion.span
                      aria-hidden="true"
                      animate={
                        reduceMotion ? {} : { x: ["-100%", "200%"] }
                      }
                      transition={{
                        repeat: Infinity,
                        duration: 2.5,
                        ease: "linear",
                        repeatDelay: 1,
                      }}
                      className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-[-20deg]"
                    />
                  )}
                </MotionButton>
              )
            ) : (
              <span
                className={`px-4 py-2.5 rounded-xl border text-xs font-extrabold ${theme.modalSecondary} ${theme.text}`}
              >
                {t("pages.eventDetail.registrationClosed")} ({event.status})
              </span>
            )}
          </div>
        </motion.div>

        {/* Description */}

        {event.description && (
          <motion.div
            variants={animation.item}
            whileHover={cardHover(reduceMotion)}
            className={`rounded-2xl p-5 sm:p-6 border shadow-sm backdrop-blur-xl transition-all duration-300 ${theme.panel} ${theme.panelHover}`}
          >
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center shrink-0">
                <FilePenLine className="w-5 h-5 text-emerald-500" />
              </div>

              <div className="flex-1 min-w-0">
                <div className="text-[10px] font-black text-emerald-500 uppercase tracking-[0.18em] mb-2">
                  {t("pages.eventDetail.description")}
                </div>

                <p className={`font-medium text-sm leading-7 ${theme.subtle}`}>
                  {event.description}
                </p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Event information cards */}

        <motion.div
          variants={animation.stagger}
          className="grid grid-cols-1 sm:grid-cols-2 gap-3"
        >
          {/* Date */}

          <motion.div
            variants={animation.item}
            whileHover={cardHover(reduceMotion)}
            className={`rounded-2xl p-5 border backdrop-blur-xl flex items-start gap-4 transition-all duration-300 ${theme.panel} ${theme.panelHover}`}
          >
            <div className="w-11 h-11 rounded-xl bg-emerald-500/10 flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5 text-emerald-500" />
            </div>

            <div className="min-w-0">
              <div className={`text-[10px] font-black uppercase tracking-wider mb-2 ${theme.muted}`}>
                {t("pages.eventDetail.dateTime")}
              </div>

              <div className={`font-bold text-sm leading-relaxed ${theme.text}`}>
                {new Date(event.targetDate).toLocaleDateString(
                  i18n.language === "my" ? "my-MM" : undefined,
                  {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  }
                )}
              </div>
            </div>
          </motion.div>

          {/* Location */}

          <motion.div
            variants={animation.item}
            whileHover={cardHover(reduceMotion)}
            className={`rounded-2xl p-5 border backdrop-blur-xl flex items-start gap-4 transition-all duration-300 ${theme.panel} ${theme.panelHover}`}
          >
            <div className="w-11 h-11 rounded-xl bg-teal-500/10 flex items-center justify-center shrink-0">
              <MapPin className="w-5 h-5 text-teal-500" />
            </div>

            <div className="min-w-0 flex-1">
              <div className={`text-[10px] font-black uppercase tracking-wider mb-2 ${theme.muted}`}>
                {t("pages.eventDetail.location")}
              </div>

              <div className={`font-bold text-sm truncate ${theme.text}`}>
                {event.address ||
                  t("pages.eventDetail.locationPinned")}
              </div>

              <button
                onClick={() =>
                  onNavigate(
                    `/map?eventId=${event.id}&lat=${event.lat}&lng=${event.lng}`
                  )
                }
                className="mt-2 text-[11px] font-bold text-emerald-500 hover:text-emerald-400 transition-colors flex items-center gap-1"
              >
                {t("pages.eventDetail.viewOnMap")}
                <Share2 className="w-3 h-3" />
              </button>
            </div>
          </motion.div>

          {/* Volunteer quota */}

          <motion.div
            variants={animation.item}
            whileHover={cardHover(reduceMotion)}
            className={`rounded-2xl p-5 border backdrop-blur-xl flex items-start gap-4 transition-all duration-300 ${theme.panel} ${theme.panelHover}`}
          >
            <div className="w-11 h-11 rounded-xl bg-amber-500/10 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5 text-amber-500" />
            </div>

            <div className="flex-1 min-w-0">
              <div className={`text-[10px] font-black uppercase tracking-wider mb-2 ${theme.muted}`}>
                {t("pages.eventDetail.volunteerQuota")}
              </div>

              <div className="flex items-center justify-between mb-2">
                <span className={`font-black text-sm tabular-nums ${theme.text}`}>
                  {filledQuota} / {quotaMax}
                </span>

                <span
                  className={`text-[10px] font-black ${
                    isFull ? "text-rose-500" : "text-emerald-500"
                  }`}
                >
                  {quotaPct}%
                </span>
              </div>

              <div
                className={`w-full h-2.5 rounded-full overflow-hidden ${
                  isDark ? "bg-white/10" : "bg-slate-200"
                }`}
              >
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${quotaPct}%` }}
                  transition={{
                    duration: reduceMotion ? 0 : 1,
                    delay: reduceMotion ? 0 : 0.2,
                    ease: "easeOut",
                  }}
                  className={`h-full rounded-full ${
                    isFull
                      ? "bg-gradient-to-r from-rose-500 to-orange-500"
                      : "bg-gradient-to-r from-emerald-500 to-teal-400"
                  }`}
                />
              </div>

              <div className={`text-[10px] mt-2 font-medium ${theme.muted}`}>
                {isFull
                  ? t("pages.eventDetail.spotsFilled")
                  : t("pages.eventDetail.spotsAvailable")}
              </div>
            </div>
          </motion.div>
        </motion.div>
      </motion.section>

      {/* --------------------------------------------------
          Pinned location
      -------------------------------------------------- */}

      <motion.section
        variants={animation.section}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.15 }}
        className={`rounded-3xl p-4 sm:p-6 shadow-xl border backdrop-blur-xl space-y-4 ${theme.panel}`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className={`text-base font-black flex items-center gap-2 ${theme.text}`}>
            <span className="w-9 h-9 rounded-xl bg-emerald-500/10 flex items-center justify-center">
              <MapPin className="w-4 h-4 text-emerald-500" />
            </span>

            {t("pages.eventDetail.pinnedLocation")}
          </h2>

          <span
            className={`text-[11px] font-mono font-bold px-3 py-2 rounded-lg ${
              isDark
                ? "text-slate-300 bg-white/5"
                : "text-slate-600 bg-slate-100"
            }`}
          >
            {event.lat?.toFixed(4)}, {event.lng?.toFixed(4)}
          </span>
        </div>

        <div className="rounded-2xl overflow-hidden border border-black/10 dark:border-white/15 shadow-lg">
          <LeafletMap
            events={[event]}
            center={[event.lat, event.lng]}
            zoom={14}
            height="300px"
            staticSingle={true}
          />
        </div>

        <p className={`text-xs flex items-start gap-2 font-medium leading-relaxed ${theme.muted}`}>
          <MapPin className="w-4 h-4 text-emerald-500 shrink-0" />

          {event.address ||
            "Meeting point at the pinned marker coordinates"}
        </p>
      </motion.section>

      {/* --------------------------------------------------
          Image viewer
      -------------------------------------------------- */}

      <AnimatePresence>
        {viewerOpen && event.gallery && (
          <motion.div
            key="image-viewer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/90 backdrop-blur-xl p-4"
            onClick={() => setViewerOpen(false)}
          >
            <MotionButton
              whileHover={reduceMotion ? {} : { scale: 1.1, rotate: 90 }}
              whileTap={{ scale: 0.9 }}
              onClick={() => setViewerOpen(false)}
              className="absolute top-5 right-5 text-white/80 hover:text-white z-20 w-11 h-11 rounded-full bg-white/10 flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </MotionButton>

            <MotionButton
              whileHover={reduceMotion ? {} : { scale: 1.1, x: -3 }}
              whileTap={{ scale: 0.9 }}
              onClick={(e) => {
                e.stopPropagation();
                setViewerIndex(
                  (i) =>
                    (i - 1 + event.gallery.length) %
                    event.gallery.length
                );
              }}
              className="absolute left-4 text-white z-20 w-11 h-11 rounded-full bg-white/10 flex items-center justify-center"
            >
              <ChevronLeft className="w-6 h-6" />
            </MotionButton>

            <AnimatePresence mode="wait">
              <motion.img
                key={viewerIndex}
                initial={
                  reduceMotion
                    ? { opacity: 1 }
                    : { opacity: 0, scale: 0.94 }
                }
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: reduceMotion ? 0 : 0.25 }}
                src={event.gallery[viewerIndex]}
                alt=""
                className="max-h-[85vh] max-w-[90vw] object-contain rounded-xl shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              />
            </AnimatePresence>

            <MotionButton
              whileHover={reduceMotion ? {} : { scale: 1.1, x: 3 }}
              whileTap={{ scale: 0.9 }}
              onClick={(e) => {
                e.stopPropagation();
                setViewerIndex(
                  (i) => (i + 1) % event.gallery.length
                );
              }}
              className="absolute right-4 text-white z-20 w-11 h-11 rounded-full bg-white/10 flex items-center justify-center"
            >
              <ChevronRight className="w-6 h-6" />
            </MotionButton>

            <div className="absolute bottom-6 text-white/70 text-xs font-bold">
              {viewerIndex + 1} / {event.gallery.length}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --------------------------------------------------
          Edit event modal
      -------------------------------------------------- */}

      <EditEventModal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        event={event}
        onSuccess={(updatedEvent) => setEvent(updatedEvent)}
      />

      {/* --------------------------------------------------
          Delete confirmation
      -------------------------------------------------- */}

      <AnimatePresence>
        {showDeleteConfirm && (
          <motion.div
            key="delete-confirm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className={`fixed inset-0 z-[1100] flex items-center justify-center p-4 ${theme.overlay}`}
            onClick={() => setShowDeleteConfirm(false)}
          >
            <motion.div
              variants={animation.modal}
              initial="hidden"
              animate="visible"
              exit="exit"
              className={`rounded-3xl max-w-sm w-full shadow-2xl overflow-hidden border backdrop-blur-2xl ${theme.modal}`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-7 text-center space-y-4">
                <motion.div
                  animate={
                    reduceMotion ? {} : { scale: [1, 1.08, 1] }
                  }
                  transition={{ duration: 2, repeat: Infinity }}
                  className="w-16 h-16 rounded-2xl bg-rose-500/10 flex items-center justify-center mx-auto"
                >
                  <AlertCircle className="w-8 h-8 text-rose-500" />
                </motion.div>

                <div>
                  <h3 className={`text-lg font-black ${theme.text}`}>
                    {t("pages.eventDetail.deleteEvent")}
                  </h3>

                  <p className={`text-xs mt-3 leading-relaxed ${theme.muted}`}>
                    Are you sure you want to cancel and delete this event?
                    This action cannot be undone.
                  </p>
                </div>
              </div>

              <div className="px-6 pb-6 flex items-center gap-3">
                <MotionButton
                  whileHover={reduceMotion ? {} : { scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setShowDeleteConfirm(false)}
                  className={`flex-1 px-4 py-3 rounded-xl text-xs font-bold transition-all border ${theme.modalSecondary} ${theme.text} ${theme.hover}`}
                >
                  Cancel
                </MotionButton>

                <MotionButton
                  whileHover={reduceMotion ? {} : { scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={handleDeleteEvent}
                  className="flex-1 px-4 py-3 rounded-xl text-xs font-black bg-rose-600 hover:bg-rose-700 text-white shadow-lg shadow-rose-600/20 transition-all"
                >
                  {t("pages.eventDetail.deleteEvent")}
                </MotionButton>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --------------------------------------------------
          Join confirmation
      -------------------------------------------------- */}

      <ConfirmModal
        isOpen={showJoinConfirm}
        onClose={() => setShowJoinConfirm(false)}
        onConfirm={confirmJoin}
        title={t("pages.confirmModal.joinTitle")}
        message={t("pages.confirmModal.joinMessage")}
        confirmText={t("pages.confirmModal.confirm")}
        cancelText={t("pages.confirmModal.cancel")}
        variant="info"
      />

      {/* --------------------------------------------------
          Leave confirmation
      -------------------------------------------------- */}

      <ConfirmModal
        isOpen={showLeaveConfirm}
        onClose={() => setShowLeaveConfirm(false)}
        onConfirm={confirmLeave}
        title={t("pages.confirmModal.leaveTitle")}
        message={t("pages.confirmModal.leaveMessage")}
        confirmText={t("pages.confirmModal.confirm")}
        cancelText={t("pages.confirmModal.cancel")}
        variant="danger"
      />

      {/* --------------------------------------------------
          User profile modal
      -------------------------------------------------- */}

      <AnimatePresence>
        {selectedProfile && (
          <motion.div
            key="profile-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className={`fixed inset-0 z-[1100] flex items-center justify-center p-4 ${theme.overlay}`}
            onClick={() => {
              setSelectedProfile(null);
              setProfileData(null);
            }}
          >
            <motion.div
              variants={animation.modal}
              initial="hidden"
              animate="visible"
              exit="exit"
              className={`rounded-3xl max-w-md w-full shadow-2xl overflow-hidden border backdrop-blur-2xl ${theme.modal}`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="relative bg-gradient-to-br from-emerald-800 via-emerald-700 to-teal-800 p-7 text-center overflow-hidden">
                <motion.div
                  animate={
                    reduceMotion
                      ? {}
                      : { scale: [1, 1.15, 1], rotate: [0, 10, 0] }
                  }
                  transition={{ duration: 8, repeat: Infinity }}
                  className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-white/5"
                />

                <div className="absolute -bottom-20 -left-16 w-48 h-48 rounded-full bg-black/5" />

                <div className="relative z-10">
                  {loadingProfile ? (
                    <div className="w-20 h-20 rounded-full bg-white/20 animate-pulse mx-auto" />
                  ) : (
                    <motion.img
                      initial={
                        reduceMotion
                          ? {}
                          : { scale: 0.8, opacity: 0 }
                      }
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ type: "spring", stiffness: 200 }}
                      src={
                        selectedProfile.avatarUrl ||
                        "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100"
                      }
                      alt={selectedProfile.name}
                      className="w-20 h-20 rounded-full object-cover border-4 border-white/80 shadow-xl mx-auto"
                    />
                  )}

                  <h3 className="text-lg font-black text-white mt-4">
                    {selectedProfile.name}
                  </h3>

                  <p className="text-emerald-100 text-xs font-medium mt-1">
                    {selectedProfile.email}
                  </p>

                  <span className="inline-block mt-3 px-3 py-1 rounded-full text-[10px] font-black bg-white/15 text-white uppercase tracking-wider border border-white/10">
                    {selectedProfile.role}
                  </span>
                </div>
              </div>

              <div className="p-6 space-y-4">
                {loadingProfile ? (
                  <p className={`text-xs text-center py-4 ${theme.muted}`}>
                    Loading profile...
                  </p>
                ) : profileData ? (
                  <>
                    <div className={`flex items-center justify-between text-xs p-3 rounded-xl border ${theme.modalSecondary}`}>
                      <span className={`font-medium ${theme.muted}`}>
                        Events Joined
                      </span>

                      <span className={`font-black ${theme.text}`}>
                        {profileData.eventsJoined}
                      </span>
                    </div>

                    {profileData.user.orgInfo?.orgName && (
                      <div className={`flex items-center justify-between text-xs p-3 rounded-xl border ${theme.modalSecondary}`}>
                        <span className={`font-medium ${theme.muted}`}>
                          Organization
                        </span>

                        <span className={`font-black ${theme.text}`}>
                          {profileData.user.orgInfo.orgName}
                        </span>
                      </div>
                    )}

                    {profileData.recentEvents &&
                      profileData.recentEvents.length > 0 && (
                        <div>
                          <p className={`text-[10px] font-black uppercase tracking-wider mb-3 ${theme.muted}`}>
                            Recent Events
                          </p>

                          <div className="space-y-2">
                            {profileData.recentEvents.map((evt) => (
                              <motion.div
                                key={evt._id}
                                whileHover={cardHover(reduceMotion)}
                                className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${theme.modalSecondary}`}
                              >
                                <div className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />

                                <span className={`text-xs font-medium truncate ${theme.subtle}`}>
                                  {evt.title}
                                </span>
                              </motion.div>
                            ))}
                          </div>
                        </div>
                      )}
                  </>
                ) : null}
              </div>

              <div className="px-6 pb-6">
                <MotionButton
                  whileHover={reduceMotion ? {} : { scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    setSelectedProfile(null);
                    setProfileData(null);
                  }}
                  className={`w-full py-3 rounded-xl text-xs font-black transition-all border ${theme.modalSecondary} ${theme.text} ${theme.hover}`}
                >
                  Close
                </MotionButton>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
