import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import api, { uploadFiles } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import LeafletMap from "../components/LeafletMap";
import {
  Calendar,
  MapPin,
  Users,
  CheckCircle2,
  AlertCircle,
  MessageSquare,
  Clock,
  Sparkles,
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
} from "lucide-react";

export default function EventDetail() {
  const { t, i18n } = useTranslation();
  const { eventId } = useParams();
  const navigate = useNavigate();
  const onNavigate = navigate;
  const { user, isAuthenticated, isVolunteer, refreshUser } = useAuth();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("about"); // 'about' | 'discussion' | 'progress'
  const [actionLoading, setActionLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Applicant management state
  const [applicants, setApplicants] = useState([]);
  const [loadingApplicants, setLoadingApplicants] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [profileData, setProfileData] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(false);

  // Derived state (safe to call before event loads)
  const isHost = user?.id && event?.createdBy && String(user.id) === String(event.createdBy);

  // Discussion state
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [replyingToId, setReplyingToId] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [commentSubmitting, setCommentSubmitting] = useState(false);

  // Progress form state
  const [progressNote, setProgressNote] = useState("");
  const [progressMetric, setProgressMetric] = useState(1);
  const [progressPhotos, setProgressPhotos] = useState([]);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [uploadingProgress, setUploadingProgress] = useState(false);
  const [eventProgressList, setEventProgressList] = useState([]);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(0);

  // Edit/Delete modal state
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [editSaving, setEditSaving] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Fetch Event details
  const fetchEventData = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/events/${eventId}`);
      setEvent(res.data.event);
    } catch (err) {
      console.error("Failed to load event:", err);
      setErrorMsg(err.response?.data?.error?.message || "Failed to load event details");
    } finally {
      setLoading(false);
    }
  };

  // Fetch Comments
  const fetchComments = async () => {
    try {
      const res = await api.get(`/events/${eventId}/comments`);
      setComments(res.data.comments || []);
    } catch (err) {
      console.warn("Failed to fetch comments:", err);
    }
  };

  // Fetch Progress entries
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
      setApplicants((prev) => prev.map((p) => p.user._id === userId ? { ...p, status: 'joined' } : p));
      setEvent((prev) => ({ ...prev, participantCount: (prev.participantCount || 0) + 1 }));
    } catch (err) {
      setErrorMsg(err.response?.data?.error?.message || "Failed to approve");
    }
  };

  const handleReject = async (userId) => {
    try {
      await api.patch(`/events/${eventId}/participants/${userId}/reject`);
      setApplicants((prev) => prev.filter((p) => p.user._id !== userId));
    } catch (err) {
      setErrorMsg(err.response?.data?.error?.message || "Failed to reject");
    }
  };

  // Edit Event handlers
  const openEditModal = () => {
    setEditForm({
      title: event.title || "",
      description: event.description || "",
      targetDate: event.targetDate ? new Date(event.targetDate).toISOString().slice(0, 16) : "",
      quota: event.quota || 20,
      address: event.location?.address || "",
      lat: event.location?.lat || "",
      lng: event.location?.lng || "",
      coverImage: event.coverImage || "",
      tags: event.tags?.join(", ") || "",
    });
    setShowEditModal(true);
  };

  const handleSaveEdit = async () => {
    setEditSaving(true);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      const payload = {
        title: editForm.title,
        description: editForm.description,
        targetDate: new Date(editForm.targetDate).toISOString(),
        quota: Number(editForm.quota),
        location: {
          lat: Number(editForm.lat),
          lng: Number(editForm.lng),
          address: editForm.address,
        },
        coverImage: editForm.coverImage,
        tags: editForm.tags.split(",").map((tag) => tag.trim()).filter(Boolean),
      };
      const res = await api.patch(`/events/${eventId}`, payload);
      setEvent(res.data.event);
      setShowEditModal(false);
      setSuccessMsg("Event updated successfully!");
    } catch (err) {
      setErrorMsg(err.response?.data?.error?.message || "Failed to update event");
    } finally {
      setEditSaving(false);
    }
  };

  // Delete Event handler
  const handleDeleteEvent = async () => {
    try {
      await api.delete(`/events/${eventId}`);
      onNavigate("/events");
    } catch (err) {
      setErrorMsg(err.response?.data?.error?.message || "Failed to delete event");
    }
  };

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

  // Handle Join Event
  const handleJoin = async () => {
    if (!isAuthenticated) {
      onNavigate("/login");
      return;
    }
    if (!window.confirm("Are you sure you want to join this event as a volunteer?")) return;
    setActionLoading(true);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      const res = await api.post(`/events/${eventId}/join`);
      setEvent((prev) => ({
        ...prev,
        isJoined: true,
        participantCount: res.data.participantCount,
        userParticipationStatus: res.data.userParticipationStatus || "joined",
      }));
      setSuccessMsg("You've joined this eco-action! See you there.");
      fetchProgress();
    } catch (err) {
      setErrorMsg(err.response?.data?.error?.message || "Failed to join event");
    } finally {
      setActionLoading(false);
    }
  };

  // Handle Leave Event
  const handleLeave = async () => {
    if (!window.confirm("Are you sure you want to leave this event?")) return;
    setActionLoading(true);
    setErrorMsg("");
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
      setErrorMsg(err.response?.data?.error?.message || "Failed to leave event");
    } finally {
      setActionLoading(false);
    }
  };

  // Post Top-Level Comment
  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    if (!isAuthenticated) {
      onNavigate("/login");
      return;
    }
    setCommentSubmitting(true);
    try {
      const res = await api.post(`/events/${eventId}/comments`, {
        content: commentText.trim(),
        parentId: null,
      });
      setComments((prev) => [...prev, res.data.comment]);
      setCommentText("");
    } catch (err) {
      console.error("Failed to post comment:", err);
    } finally {
      setCommentSubmitting(false);
    }
  };

  // Post Reply Comment
  const handlePostReply = async (parentId) => {
    if (!replyText.trim()) return;
    if (!isAuthenticated) {
      onNavigate("/login");
      return;
    }
    setCommentSubmitting(true);
    try {
      const res = await api.post(`/events/${eventId}/comments`, {
        content: replyText.trim(),
        parentId,
      });
      setComments((prev) => [...prev, res.data.comment]);
      setReplyText("");
      setReplyingToId(null);
    } catch (err) {
      console.error("Failed to post reply:", err);
    } finally {
      setCommentSubmitting(false);
    }
  };

  // Handle Comment Reaction (like / celebrate / insightful)
  const handleCommentReact = async (commentId, type) => {
    if (!isAuthenticated) {
      onNavigate("/login");
      return;
    }
    try {
      const res = await api.post(`/comments/${commentId}/react`, { type });
      setComments((prev) =>
        prev.map((c) => (c.id === commentId ? { ...c, reactions: res.data.reactions } : c))
      );
    } catch (err) {
      console.error("Failed to react to comment:", err);
    }
  };

  // Handle Progress Photo Selection
  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []).slice(0, 4);
    setSelectedFiles(files);
  };

  // Submit Progress Form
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

      const res = await api.post(`/events/${eventId}/progress`, {
        note: progressNote,
        metricValue: Number(progressMetric),
        photos: uploadedUrls,
      });

      setEventProgressList((prev) => [res.data.progress, ...prev]);
      setEvent((prev) => ({
        ...prev,
        userParticipationStatus: "in_progress",
      }));
      setSuccessMsg("Progress logged successfully! Your organizer will review and verify it.");
      setProgressNote("");
      setProgressMetric(1);
      setSelectedFiles([]);
    } catch (err) {
      setErrorMsg(err.response?.data?.error?.message || "Failed to submit progress");
    } finally {
      setUploadingProgress(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto py-12 text-center glass-panel rounded-2xl p-8 space-y-3">
        <div className="w-10 h-10 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-slate-600 text-xs font-bold">{t("pages.eventDetail.loadingDetails")}</p>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="max-w-xl mx-auto py-12 text-center glass-panel rounded-2xl p-8 space-y-3 shadow-xl">
        <AlertCircle className="w-9 h-9 text-rose-500 mx-auto" />
        <h2 className="text-sm font-black text-slate-900">{t("pages.eventDetail.eventNotFound")}</h2>
        <p className="text-xs text-slate-500">{errorMsg || t("pages.eventDetail.eventRemoved")}</p>
        <button
          onClick={() => onNavigate("/")}
          className="mt-2 px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-xl text-xs font-extrabold shadow-md shadow-emerald-600/20"
        >
          {t("pages.eventDetail.backToEventsMap")}
        </button>
      </div>
    );
  }

  const filledQuota = event.participantCount ?? 0;
  const quotaMax = event.quota || 20;
  const quotaPct = Math.min(100, Math.round((filledQuota / quotaMax) * 100));
  const isFull = filledQuota >= quotaMax;
  const isUpcoming = event.status === "upcoming";
  const isJoined = event.isJoined;

  // Organize comments into parent and children threads (1-level reply)
  const rootComments = comments.filter((c) => !c.parentId);
  const getReplies = (parentId) => comments.filter((c) => c.parentId === parentId);

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Back Button */}
      <button
        id="btn-back-to-map"
        onClick={() => onNavigate("/")}
        className="inline-flex items-center gap-2 px-3 py-1.5 glass-pill rounded-xl text-xs font-extrabold text-slate-700 hover:text-emerald-800 transition-all shadow-2xs hover:bg-white/90"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>{t("pages.eventDetail.backToEventsMap")}</span>
      </button>

      {/* Banner Messages */}
      {successMsg && (
        <div className="p-3.5 bg-emerald-500/15 backdrop-blur-md border border-emerald-500/30 text-emerald-950 rounded-2xl text-xs font-semibold flex items-center justify-between animate-in fade-in duration-150 shadow-xs">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg("")} className="text-emerald-800 hover:text-emerald-950 font-bold">
            ✕
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 bg-rose-500/15 backdrop-blur-md border border-rose-500/30 text-rose-950 rounded-2xl text-xs font-semibold flex items-center justify-between animate-in fade-in duration-150 shadow-xs">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button onClick={() => setErrorMsg("")} className="text-rose-800 hover:text-rose-950 font-bold">
            ✕
          </button>
        </div>
      )}

      {/* Main Header Card (Glass Panel) */}
      <div className="glass-panel-elevated rounded-3xl shadow-2xl overflow-hidden">
        {/* Cover Photo */}
        <div className="relative h-60 sm:h-80 w-full bg-slate-100">
          <img
            src={
              event.coverImage ||
              "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=1200&auto=format&fit=crop&q=80"
            }
            alt={event.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent" />

          {/* Status & Org Header overlay */}
          <div className="absolute top-4 left-4 flex items-center gap-2">
            <span
              className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider backdrop-blur-md shadow-sm border ${
                event.status === "upcoming"
                  ? "bg-emerald-600/85 text-white border-emerald-400/40"
                  : event.status === "ongoing"
                  ? "bg-amber-600/85 text-white border-amber-400/40"
                  : "bg-slate-800/85 text-white border-slate-600/40"
              }`}
            >
              {event.status === "upcoming"
                ? t("pages.eventDetail.statusUpcoming")
                : event.status === "ongoing"
                ? t("pages.eventDetail.statusOngoing")
                : t("pages.eventDetail.statusCompleted")}
            </span>
          </div>

          <div className="absolute bottom-4.5 left-4.5 right-4.5 text-white">
            <span className="text-[11px] font-extrabold tracking-widest text-emerald-300 uppercase block mb-1 drop-shadow-xs">
              {t("pages.eventDetail.organizedBy")} {event.orgName}
            </span>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-black leading-tight tracking-tight drop-shadow-sm">
              {event.title}
            </h1>
          </div>
        </div>

        {/* Action & Info Strip */}
        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            {/* Meta tags */}
            <div className="space-y-1.5 text-xs text-slate-600 font-medium">
              <div className="flex items-center gap-2 font-bold text-slate-900">
                <Calendar className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  {t("pages.eventDetail.dateTime")}:{" "}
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
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onNavigate(`/map?eventId=${event.id}&lat=${event.lat}&lng=${event.lng}`)}
                  className="flex items-center gap-2 text-teal-600 hover:text-teal-800 transition-colors group"
                  title={t("pages.eventDetail.viewOnMap")}
                >
                  <MapPin className="w-4 h-4 shrink-0 group-hover:scale-110 transition-transform" />
                  <span className="underline decoration-teal-300 underline-offset-2 group-hover:decoration-teal-600">
                    {event.address || t("pages.eventDetail.locationPinned")}
                  </span>
                </button>
              </div>
            </div>

            {/* Volunteer Join/Leave Actions */}
            <div className="flex items-center gap-2 shrink-0">
              {isHost ? (
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1.5 bg-emerald-500/15 text-emerald-900 rounded-xl text-xs font-black border border-emerald-500/30 flex items-center gap-1.5 backdrop-blur-xs">
                    <Check className="w-3.5 h-3.5" />
                    {t("pages.eventDetail.youAreHost")}
                  </span>
                  <button
                    onClick={openEditModal}
                    className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-emerald-700 hover:bg-emerald-500/15 border border-emerald-300 transition-all"
                  >
                    {t("pages.eventDetail.editEvent")}
                  </button>
                  <button
                    onClick={() => setShowDeleteConfirm(true)}
                    className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-rose-700 hover:bg-rose-500/15 border border-rose-300 transition-all"
                  >
                    {t("pages.eventDetail.deleteEvent")}
                  </button>
                </div>
              ) : isUpcoming ? (
                event.userParticipationStatus === 'pending' ? (
                  <span className="px-3 py-1.5 bg-amber-500/15 text-amber-900 rounded-xl text-xs font-black border border-amber-500/30 flex items-center gap-1.5 backdrop-blur-xs">
                    <Clock className="w-3.5 h-3.5" />
                    {t("pages.eventDetail.requestSent")}
                  </span>
                ) : isJoined ? (
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1.5 bg-emerald-500/15 text-emerald-900 rounded-xl text-xs font-black border border-emerald-500/30 flex items-center gap-1.5 backdrop-blur-xs">
                      <Check className="w-3.5 h-3.5" />
                      {t("pages.eventDetail.joined")}
                    </span>
                    <button
                      id="btn-leave-event"
                      onClick={handleLeave}
                      disabled={actionLoading}
                      className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-rose-700 hover:bg-rose-500/15 border border-rose-300 transition-all"
                    >
                      {t("pages.eventDetail.leave")}
                    </button>
                  </div>
                ) : (
                  <button
                    id="btn-join-event"
                    onClick={handleJoin}
                    disabled={actionLoading || isFull}
                    className={`px-5 py-2.5 rounded-xl text-xs font-black shadow-md transition-all active:scale-98 ${
                      isFull
                        ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                        : "bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-emerald-600/25 border border-emerald-400/40"
                    }`}
                  >
                    {isFull ? t("pages.eventDetail.eventFull") : t("pages.eventDetail.joinAsVolunteer")}
                  </button>
                )
              ) : (
                <span className="px-3 py-1.5 rounded-xl glass-pill text-slate-700 text-xs font-extrabold">
                  {t("pages.eventDetail.registrationClosed")} ({event.status})
                </span>
              )}
            </div>
          </div>

          {/* Quota Progress Bar */}
          <div className="bg-white/50 backdrop-blur-md p-3.5 rounded-2xl border border-white/70 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-extrabold text-slate-800 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-emerald-600" />
                <span>{t("pages.eventDetail.volunteerQuota")}</span>
              </span>
              <span className="font-black text-slate-900 text-xs">
                {filledQuota} / {quotaMax}{" "}
                <span className={isFull ? "text-rose-600" : "text-emerald-700"}>
                  {isFull ? t("pages.eventDetail.spotsFilled") : t("pages.eventDetail.spotsAvailable")} ({quotaPct}%)
                </span>
              </span>
            </div>

            <div className="w-full h-2.5 bg-slate-200/60 rounded-full overflow-hidden p-0.5 backdrop-blur-xs">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isFull ? "bg-rose-500" : "bg-gradient-to-r from-emerald-500 to-teal-500"
                }`}
                style={{ width: `${quotaPct}%` }}
              />
            </div>
            </div>
          </div>

          {/* Applicant Management Panel (Host Only) */}
          {isHost && (
            <div className="bg-white/50 backdrop-blur-md p-3.5 rounded-2xl border border-white/70 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-emerald-600" />
                  {t("pages.eventDetail.manageApplicants")}
                </h3>
                <span className="text-[10px] font-bold text-slate-500">
                  {applicants.filter((p) => p.status === 'pending').length} {t("pages.eventDetail.pending")}
                </span>
              </div>
              {loadingApplicants ? (
                <p className="text-xs text-slate-500">Loading...</p>
              ) : applicants.filter((p) => p.status === 'pending').length === 0 ? (
                <p className="text-xs text-slate-500">{t("pages.eventDetail.noApplicants")}</p>
              ) : (
                <div className="space-y-2">
                  {applicants.filter((p) => p.status === 'pending').map((p) => (
                    <div key={p.user._id} className="flex items-center gap-3 p-2.5 bg-white/60 rounded-xl border border-white/80">
                      <button
                        onClick={() => { setSelectedProfile(p.user); fetchUserProfile(p.user._id); }}
                        className="shrink-0"
                      >
                        <img
                          src={p.user.avatarUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100"}
                          alt={p.user.name}
                          className="w-9 h-9 rounded-full object-cover border border-white/80 shadow-2xs hover:ring-2 hover:ring-emerald-400 transition-all cursor-pointer"
                        />
                      </button>
                      <div className="flex-1 min-w-0">
                        <button
                          onClick={() => { setSelectedProfile(p.user); fetchUserProfile(p.user._id); }}
                          className="text-xs font-bold text-slate-900 hover:text-emerald-700 transition-colors text-left truncate block"
                        >
                          {p.user.name}
                        </button>
                        <span className="text-[10px] text-slate-400 font-medium">
                          {new Date(p.joinedAt).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => handleApprove(p.user._id)}
                          className="px-2.5 py-1 rounded-lg text-[10px] font-black bg-emerald-500/15 text-emerald-800 border border-emerald-500/30 hover:bg-emerald-500/25 transition-all"
                        >
                          {t("pages.eventDetail.approve")}
                        </button>
                        <button
                          onClick={() => handleReject(p.user._id)}
                          className="px-2.5 py-1 rounded-lg text-[10px] font-black bg-rose-500/15 text-rose-800 border border-rose-500/30 hover:bg-rose-500/25 transition-all"
                        >
                          {t("pages.eventDetail.reject")}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

        {/* Tab Navigation */}
        <div className="border-t border-white/60 bg-white/40 backdrop-blur-md px-4 sm:px-6 flex items-center gap-1.5">
          <button
            id="tab-about"
            onClick={() => setActiveTab("about")}
            className={`py-3 px-3.5 text-xs font-black border-b-2 transition-all ${
              activeTab === "about"
                ? "border-emerald-600 text-emerald-900"
                : "border-transparent text-slate-500 hover:text-slate-900"
            }`}
          >
            {t("pages.eventDetail.aboutMap")}
          </button>

          <button
            id="tab-discussion"
            onClick={() => setActiveTab("discussion")}
            className={`py-3 px-3.5 text-xs font-black border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === "discussion"
                ? "border-emerald-600 text-emerald-900"
                : "border-transparent text-slate-500 hover:text-slate-900"
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>{t("pages.eventDetail.discussion")} ({comments.length})</span>
          </button>

          {/* Progress tab is visible to joined volunteers or org creator */}
          {(isJoined || event.createdBy === user?.id || user?.role === "admin") && (
            <button
              id="tab-progress"
              onClick={() => setActiveTab("progress")}
              className={`py-3 px-3.5 text-xs font-black border-b-2 transition-all flex items-center gap-1.5 ${
                activeTab === "progress"
                  ? "border-emerald-600 text-emerald-900"
                  : "border-transparent text-slate-500 hover:text-slate-900"
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              <span>{t("pages.eventDetail.logProgress")} {eventProgressList.length > 0 && `(${eventProgressList.length})`}</span>
            </button>
          )}
        </div>
      </div>

      {/* Tab 1: About & Location */}
      {activeTab === "about" && (
        <div className="space-y-5 animate-in fade-in duration-150">
          <div className="glass-panel p-5 sm:p-6 rounded-2xl space-y-4 shadow-xl">
            <h2 className="text-sm font-black text-slate-900">{t("pages.eventDetail.eventOverview")}</h2>
            <p className="text-slate-700 text-xs sm:text-sm leading-relaxed whitespace-pre-line font-medium">
              {event.description}
            </p>

            {/* Impact Metric & Target */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 backdrop-blur-xs flex items-start gap-3">
                <Sparkles className="w-4.5 h-4.5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <div className="text-[10px] font-black text-emerald-900 uppercase tracking-wide">
                    {t("pages.eventDetail.actionMetric")}
                  </div>
                  <div className="text-xs font-black text-slate-900 capitalize mt-0.5">
                    {event.metricLabel || (event.metricType === "items" ? t("pages.eventDetail.itemsCollected") : t("pages.eventDetail.hoursContributed"))}
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-white/50 border border-white/80 backdrop-blur-xs flex items-start gap-3">
                <Tag className="w-4.5 h-4.5 text-teal-600 shrink-0 mt-0.5" />
                <div>
                  <div className="text-[10px] font-black text-slate-600 uppercase tracking-wide">
                    {t("pages.eventDetail.tagsCategory")}
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {event.tags?.map((tag, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 bg-white/80 border border-white rounded-md text-[9px] font-bold text-slate-800 shadow-2xs"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Static Leaflet Location Map */}
          <div className="glass-panel p-5 sm:p-6 rounded-2xl space-y-3 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-emerald-600" />
                <span>{t("pages.eventDetail.pinnedLocation")}</span>
              </h2>
              <span className="text-[11px] text-slate-500 font-mono font-bold">
                {event.lat?.toFixed(4)}, {event.lng?.toFixed(4)}
              </span>
            </div>

            <div className="rounded-2xl overflow-hidden border border-white/80 shadow-md">
              <LeafletMap
                events={[event]}
                center={[event.lat, event.lng]}
                zoom={14}
                height="300px"
                staticSingle={true}
              />
            </div>

            <p className="text-xs text-slate-700 flex items-center gap-1.5 pt-1 font-medium">
              <span>📍 {event.address || "Meeting point at the pinned marker coordinates"}</span>
            </p>
          </div>

          {/* Photo Gallery */}
          {event.gallery && event.gallery.length > 0 && (
            <div className="glass-panel p-5 sm:p-6 rounded-2xl space-y-3 shadow-xl">
              <h2 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-emerald-600" />
                <span>{t("pages.eventDetail.photoGallery")}</span>
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                {t("pages.eventDetail.galleryDescription")}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {event.gallery.map((src, idx) => (
                  <button
                    key={idx}
                    onClick={() => { setViewerIndex(idx); setViewerOpen(true); }}
                    className="relative h-32 sm:h-40 rounded-xl overflow-hidden group cursor-pointer"
                  >
                    <img
                      src={src}
                      alt=""
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Discussion Thread */}
      {activeTab === "discussion" && (
        <div className="space-y-4 animate-in fade-in duration-150">
          {/* Post New Comment */}
          <div className="glass-panel p-5 sm:p-6 rounded-2xl space-y-3 shadow-xl">
            <h2 className="text-xs font-black text-slate-900 flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
              <span>{t("pages.eventDetail.askQuestion")}</span>
            </h2>

            <form onSubmit={handlePostComment} className="space-y-3">
              <textarea
                id="input-event-comment"
                rows={3}
                placeholder={
                  isAuthenticated
                    ? t("pages.eventDetail.commentPlaceholder")
                    : t("pages.eventDetail.loginToComment")
                }
                disabled={!isAuthenticated || commentSubmitting}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                className="w-full p-3 text-xs glass-input rounded-xl focus:outline-hidden leading-relaxed font-medium text-slate-900"
              />

              <div className="flex items-center justify-between">
                <span className="text-[10px] text-slate-500 font-medium">
                  {t("pages.eventDetail.beKind")}
                </span>
                <button
                  id="btn-post-comment"
                  type="submit"
                  disabled={!commentText.trim() || commentSubmitting}
                  className="px-4 py-2 rounded-xl text-xs font-black bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white disabled:opacity-50 flex items-center gap-1.5 shadow-md shadow-emerald-600/20 border border-emerald-400/30 active:scale-98 transition-all"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{t("pages.eventDetail.postComment")}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Comments List */}
          <div className="space-y-3.5">
            {rootComments.length === 0 ? (
              <div className="text-center py-10 glass-panel rounded-2xl p-6 shadow-md">
                <MessageSquare className="w-8 h-8 text-emerald-400/60 mx-auto mb-1.5" />
                <p className="text-xs text-slate-600 font-bold">
                  {t("pages.eventDetail.noComments")}
                </p>
              </div>
            ) : (
              rootComments.map((cmt) => {
                const replies = getReplies(cmt.id);
                const hasLiked = cmt.reactions?.like?.includes(user?.id);
                const hasCelebrated = cmt.reactions?.celebrate?.includes(user?.id);
                const hasInsight = cmt.reactions?.insightful?.includes(user?.id);

                return (
                  <div
                    key={cmt.id}
                    className="glass-panel p-4 sm:p-5 rounded-2xl shadow-md space-y-3 hover:bg-white/80 transition-colors"
                  >
                    {/* Author & Header */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={
                            cmt.userAvatar ||
                            "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100"
                          }
                          alt={cmt.userName}
                          className="w-8 h-8 rounded-full object-cover border border-white/80 shadow-2xs"
                        />
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-black text-slate-900">{cmt.userName}</span>
                            {cmt.userRole === "organization" && (
                              <span className="px-2 py-0.5 rounded-full text-[8px] font-black bg-emerald-500/20 text-emerald-950 border border-emerald-500/30">
                                ORGANIZER
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-400 font-medium">
                            {new Date(cmt.createdAt).toLocaleString(undefined, {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Content */}
                    <p className="text-xs text-slate-700 leading-relaxed pl-10 font-medium">
                      {cmt.content}
                    </p>

                    {/* Reaction Bar & Reply Button */}
                    <div className="pl-10 flex flex-wrap items-center gap-2 pt-2 border-t border-white/60">
                      {/* Like 👍 */}
                      <button
                        onClick={() => handleCommentReact(cmt.id, "like")}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all shadow-2xs ${
                          hasLiked
                            ? "bg-emerald-500/20 text-emerald-950 border border-emerald-500/40"
                            : "bg-white/60 text-slate-700 hover:bg-white/90 border border-white/80"
                        }`}
                      >
                        <span>👍</span>
                        <span>{cmt.reactions?.like?.length || 0}</span>
                      </button>

                      {/* Celebrate 🎉 */}
                      <button
                        onClick={() => handleCommentReact(cmt.id, "celebrate")}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all shadow-2xs ${
                          hasCelebrated
                            ? "bg-amber-500/20 text-amber-950 border border-amber-500/40"
                            : "bg-white/60 text-slate-700 hover:bg-white/90 border border-white/80"
                        }`}
                      >
                        <span>🎉</span>
                        <span>{cmt.reactions?.celebrate?.length || 0}</span>
                      </button>

                      {/* Insightful 💡 */}
                      <button
                        onClick={() => handleCommentReact(cmt.id, "insightful")}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all shadow-2xs ${
                          hasInsight
                            ? "bg-indigo-500/20 text-indigo-950 border border-indigo-500/40"
                            : "bg-white/60 text-slate-700 hover:bg-white/90 border border-white/80"
                        }`}
                      >
                        <span>💡</span>
                        <span>{cmt.reactions?.insightful?.length || 0}</span>
                      </button>

                      {/* Reply Toggle */}
                      <button
                        onClick={() =>
                          setReplyingToId(replyingToId === cmt.id ? null : cmt.id)
                        }
                        className="text-xs font-extrabold text-slate-600 hover:text-emerald-800 ml-2"
                      >
                        {t("pages.eventDetail.reply")}
                      </button>
                    </div>

                    {/* Inline Reply Form */}
                    {replyingToId === cmt.id && (
                      <div className="pl-10 pt-2 flex items-center gap-2">
                        <input
                          type="text"
                          placeholder={`Reply to ${cmt.userName}...`}
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          className="flex-1 px-3 py-1.5 text-xs glass-input rounded-xl font-medium text-slate-900"
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handlePostReply(cmt.id);
                          }}
                        />
                        <button
                          onClick={() => handlePostReply(cmt.id)}
                          disabled={!replyText.trim() || commentSubmitting}
                          className="px-3.5 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-xl text-xs font-black shadow-xs disabled:opacity-50"
                        >
                          {t("pages.eventDetail.send")}
                        </button>
                      </div>
                    )}

                    {/* Replies List (One-Level) */}
                    {replies.length > 0 && (
                      <div className="pl-10 space-y-2 pt-2">
                        {replies.map((reply) => {
                          const rHasLiked = reply.reactions?.like?.includes(user?.id);
                          const rHasCel = reply.reactions?.celebrate?.includes(user?.id);
                          const rHasIns = reply.reactions?.insightful?.includes(user?.id);

                          return (
                            <div
                              key={reply.id}
                              className="p-3 bg-white/50 backdrop-blur-xs rounded-xl border border-white/80 space-y-1.5"
                            >
                              <div className="flex items-center gap-2">
                                <CornerDownRight className="w-3 h-3 text-slate-400 shrink-0" />
                                <img
                                  src={
                                    reply.userAvatar ||
                                    "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100"
                                  }
                                  alt={reply.userName}
                                  className="w-5 h-5 rounded-full object-cover"
                                />
                                <span className="text-xs font-black text-slate-900">
                                  {reply.userName}
                                </span>
                                {reply.userRole === "organization" && (
                                  <span className="px-1.5 py-0.2 rounded text-[8px] font-black bg-emerald-500/20 text-emerald-950">
                                    ORGANIZER
                                  </span>
                                )}
                                <span className="text-[10px] text-slate-400 ml-auto font-medium">
                                  {new Date(reply.createdAt).toLocaleTimeString([], {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </span>
                              </div>

                              <p className="text-xs text-slate-700 leading-relaxed pl-5 font-medium">
                                {reply.content}
                              </p>

                              {/* Reaction buttons on replies */}
                              <div className="pl-5 flex items-center gap-1.5 pt-1">
                                <button
                                  onClick={() => handleCommentReact(reply.id, "like")}
                                  className={`text-[10px] px-2 py-0.5 rounded-md font-bold ${
                                    rHasLiked ? "bg-emerald-500/20 text-emerald-950" : "text-slate-600 bg-white/60"
                                  }`}
                                >
                                  👍 {reply.reactions?.like?.length || 0}
                                </button>
                                <button
                                  onClick={() => handleCommentReact(reply.id, "celebrate")}
                                  className={`text-[10px] px-2 py-0.5 rounded-md font-bold ${
                                    rHasCel ? "bg-amber-500/20 text-amber-950" : "text-slate-600 bg-white/60"
                                  }`}
                                >
                                  🎉 {reply.reactions?.celebrate?.length || 0}
                                </button>
                                <button
                                  onClick={() => handleCommentReact(reply.id, "insightful")}
                                  className={`text-[10px] px-2 py-0.5 rounded-md font-bold ${
                                    rHasIns ? "bg-indigo-500/20 text-indigo-950" : "text-slate-600 bg-white/60"
                                  }`}
                                >
                                  💡 {reply.reactions?.insightful?.length || 0}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Progress Logging (Gated to Joined Volunteers / Org) */}
      {activeTab === "progress" && (
        <div className="space-y-5 animate-in fade-in duration-150">
          {/* Progress Submission Form */}
          {isJoined && (
            <div className="glass-panel p-5 sm:p-6 rounded-2xl space-y-4 shadow-xl">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-emerald-600" />
                    <span>{t("pages.eventDetail.logYourImpact")}</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5 font-medium">
                    {t("pages.eventDetail.submitDescription")}
                  </p>
                </div>

                <span className="px-2.5 py-1 rounded-lg text-[10px] font-black bg-emerald-500/15 text-emerald-950 border border-emerald-500/30">
                  {event.metricLabel || "Metric"}
                </span>
              </div>

              <form onSubmit={handleSubmitProgress} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  {/* Metric number input */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {event.metricType === "items" ? t("pages.eventDetail.itemsCollected") : t("pages.eventDetail.hoursContributed")}
                    </label>
                    <input
                      id="input-progress-metric"
                      type="number"
                      min="0.5"
                      step="0.5"
                      required
                      value={progressMetric}
                      onChange={(e) => setProgressMetric(e.target.value)}
                      className="w-full px-3 py-2 glass-input rounded-xl text-xs font-black text-slate-900"
                    />
                  </div>

                  {/* Notes input */}
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {t("pages.eventDetail.contributionNotes")}
                    </label>
                    <input
                      id="input-progress-notes"
                      type="text"
                      placeholder="e.g. Cleared 2 trash bags of plastics from north dunes"
                      value={progressNote}
                      onChange={(e) => setProgressNote(e.target.value)}
                      className="w-full px-3 py-2 glass-input rounded-xl text-xs text-slate-900 font-medium"
                    />
                  </div>
                </div>

                {/* Photo Upload */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t("pages.eventDetail.uploadPhotos")}
                  </label>
                  <input
                    id="input-progress-photos"
                    type="file"
                    multiple
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleFileChange}
                    className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-black file:bg-emerald-500/15 file:text-emerald-950 hover:file:bg-emerald-500/25 cursor-pointer glass-input rounded-xl p-1"
                  />
                  {selectedFiles.length > 0 && (
                    <div className="mt-2 text-xs text-emerald-800 font-bold flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>{selectedFiles.length} file(s) selected for upload</span>
                    </div>
                  )}
                </div>

                <div className="flex justify-end">
                  <button
                    id="btn-submit-progress"
                    type="submit"
                    disabled={uploadingProgress}
                    className="px-5 py-2.5 rounded-xl text-xs font-black bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white disabled:opacity-50 flex items-center gap-2 shadow-md shadow-emerald-600/20 border border-emerald-400/30 transition-all active:scale-98"
                  >
                    {uploadingProgress ? (
                      <span>{t("pages.eventDetail.uploading")}</span>
                    ) : (
                      <>
                        <Upload className="w-3.5 h-3.5" />
                        <span>{t("pages.eventDetail.submitProgress")}</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Existing Progress Logs */}
          <div className="space-y-3">
            <h3 className="text-xs font-black text-slate-900">
              {t("pages.eventDetail.communityLogs")} ({eventProgressList.length})
            </h3>

            {eventProgressList.length === 0 ? (
              <div className="text-center py-8 glass-panel rounded-2xl text-xs text-slate-500 font-semibold">
                {t("pages.eventDetail.noProgress")}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {eventProgressList.map((prog) => (
                  <div
                    key={prog.id}
                    className="glass-panel p-4 rounded-2xl shadow-md space-y-3 hover:bg-white/80 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={
                            prog.userAvatar ||
                            "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100"
                          }
                          alt={prog.userName}
                          className="w-7 h-7 rounded-full object-cover border border-white/80 shadow-2xs"
                        />
                        <div>
                          <div className="text-xs font-black text-slate-900">{prog.userName}</div>
                          <span className="text-[10px] text-slate-400 font-medium">
                            {new Date(prog.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>

                      <span
                        className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${
                          prog.status === "completed"
                            ? "bg-teal-500/20 text-teal-950 border border-teal-500/30"
                            : "bg-amber-500/20 text-amber-950 border border-amber-500/30"
                        }`}
                      >
                        {prog.status === "completed" ? t("pages.eventDetail.verified") : t("pages.eventDetail.pendingVerification")}
                      </span>
                    </div>

                    <div className="bg-emerald-500/10 backdrop-blur-xs p-2.5 rounded-xl border border-emerald-500/20 flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-700">{t("pages.eventDetail.impactLogged")}</span>
                      <span className="font-black text-emerald-950">
                        {prog.metricValue} {event.metricType}
                      </span>
                    </div>

                    {prog.note && (
                      <p className="text-xs text-slate-700 leading-relaxed font-medium">{prog.note}</p>
                    )}

                    {prog.photos && prog.photos.length > 0 && (
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        {prog.photos.map((ph, idx) => (
                          <img
                            key={idx}
                            src={ph}
                            alt="Progress evidence"
                            className="h-28 w-full object-cover rounded-xl border border-white/80 shadow-xs"
                          />
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Image Viewer Modal */}
      {viewerOpen && event.gallery && (
        <div
          className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          onClick={() => setViewerOpen(false)}
        >
          <button
            onClick={() => setViewerOpen(false)}
            className="absolute top-4 right-4 text-white/80 hover:text-white z-10"
          >
            <X className="w-6 h-6" />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); setViewerIndex((i) => (i - 1 + event.gallery.length) % event.gallery.length); }}
            className="absolute left-4 text-white/80 hover:text-white z-10"
          >
            <ChevronLeft className="w-8 h-8" />
          </button>
          <img
            src={event.gallery[viewerIndex]}
            alt=""
            className="max-h-[85vh] max-w-[90vw] object-contain rounded-lg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
          <button
            onClick={(e) => { e.stopPropagation(); setViewerIndex((i) => (i + 1) % event.gallery.length); }}
            className="absolute right-4 text-white/80 hover:text-white z-10"
          >
            <ChevronRight className="w-8 h-8" />
          </button>
          <div className="absolute bottom-4 text-white/60 text-xs font-bold">
            {viewerIndex + 1} / {event.gallery.length}
          </div>
        </div>
      )}

      {/* Edit Event Modal */}
      {showEditModal && (
        <div
          className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          onClick={() => setShowEditModal(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="sticky top-0 bg-white px-6 py-4 border-b border-slate-100 flex items-center justify-between z-10">
              <h3 className="text-base font-black text-slate-900">{t("pages.eventDetail.editEvent")}</h3>
              <button
                onClick={() => setShowEditModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4">
              {/* Title */}
              <div>
                <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1.5">
                  {t("pages.eventDetail.eventTitle")}
                </label>
                <input
                  type="text"
                  value={editForm.title || ""}
                  onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs glass-input rounded-xl focus:bg-white focus:outline-hidden font-medium text-slate-900"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1.5">
                  {t("pages.eventDetail.description")}
                </label>
                <textarea
                  rows={4}
                  value={editForm.description || ""}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs glass-input rounded-xl focus:bg-white focus:outline-hidden font-medium text-slate-900 resize-none"
                />
              </div>

              {/* Date & Time */}
              <div>
                <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1.5">
                  {t("pages.eventDetail.dateTime")}
                </label>
                <input
                  type="datetime-local"
                  value={editForm.targetDate || ""}
                  onChange={(e) => setEditForm({ ...editForm, targetDate: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs glass-input rounded-xl focus:bg-white focus:outline-hidden font-medium text-slate-900"
                />
              </div>

              {/* Quota */}
              <div>
                <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1.5">
                  {t("pages.eventDetail.volunteerQuota")}
                </label>
                <input
                  type="number"
                  min="1"
                  value={editForm.quota || ""}
                  onChange={(e) => setEditForm({ ...editForm, quota: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs glass-input rounded-xl focus:bg-white focus:outline-hidden font-medium text-slate-900"
                />
              </div>

              {/* Address */}
              <div>
                <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1.5">
                  {t("pages.eventDetail.location")}
                </label>
                <input
                  type="text"
                  value={editForm.address || ""}
                  onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs glass-input rounded-xl focus:bg-white focus:outline-hidden font-medium text-slate-900"
                />
              </div>

              {/* Cover Image URL */}
              <div>
                <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1.5">
                  Cover Image URL
                </label>
                <input
                  type="url"
                  value={editForm.coverImage || ""}
                  onChange={(e) => setEditForm({ ...editForm, coverImage: e.target.value })}
                  placeholder="https://example.com/image.jpg"
                  className="w-full px-3.5 py-2.5 text-xs glass-input rounded-xl focus:bg-white focus:outline-hidden font-medium text-slate-900"
                />
              </div>

              {/* Tags */}
              <div>
                <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1.5">
                  Tags (comma separated)
                </label>
                <input
                  type="text"
                  value={editForm.tags || ""}
                  onChange={(e) => setEditForm({ ...editForm, tags: e.target.value })}
                  placeholder="e.g. environment, cleanup, volunteer"
                  className="w-full px-3.5 py-2.5 text-xs glass-input rounded-xl focus:bg-white focus:outline-hidden font-medium text-slate-900"
                />
              </div>
            </div>

            {/* Modal Footer */}
            <div className="sticky bottom-0 bg-white px-6 py-4 border-t border-slate-100 flex items-center justify-end gap-3">
              <button
                onClick={() => setShowEditModal(false)}
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveEdit}
                disabled={editSaving}
                className="px-5 py-2.5 rounded-xl text-xs font-black bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-md shadow-emerald-600/20 disabled:opacity-50 flex items-center gap-2 transition-all"
              >
                {editSaving ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save Changes"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div
          className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          onClick={() => setShowDeleteConfirm(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-sm w-full shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-rose-100 flex items-center justify-center mx-auto">
                <AlertCircle className="w-7 h-7 text-rose-600" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">{t("pages.eventDetail.deleteEvent")}</h3>
                <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                  Are you sure you want to cancel and delete this event? This action cannot be undone.
                </p>
              </div>
            </div>
            <div className="px-6 pb-6 flex items-center gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 px-4 py-2.5 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteEvent}
                className="flex-1 px-4 py-2.5 rounded-xl text-xs font-black bg-rose-600 hover:bg-rose-700 text-white shadow-md shadow-rose-600/20 transition-all"
              >
                {t("pages.eventDetail.deleteEvent")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* User Profile Modal */}
      {selectedProfile && (
        <div
          className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          onClick={() => { setSelectedProfile(null); setProfileData(null); }}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Profile Header */}
            <div className="bg-gradient-to-r from-emerald-600 to-teal-500 p-6 text-center">
              {loadingProfile ? (
                <div className="w-20 h-20 rounded-full bg-white/20 animate-pulse mx-auto" />
              ) : (
                <img
                  src={selectedProfile.avatarUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100"}
                  alt={selectedProfile.name}
                  className="w-20 h-20 rounded-full object-cover border-4 border-white shadow-lg mx-auto"
                />
              )}
              <h3 className="text-lg font-black text-white mt-3">{selectedProfile.name}</h3>
              <p className="text-emerald-100 text-xs font-medium">{selectedProfile.email}</p>
              <span className="inline-block mt-2 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-white/20 text-white uppercase">
                {selectedProfile.role}
              </span>
            </div>

            {/* Profile Body */}
            <div className="p-5 space-y-4">
              {loadingProfile ? (
                <p className="text-xs text-slate-500 text-center">Loading profile...</p>
              ) : profileData ? (
                <>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-medium">Events Joined</span>
                    <span className="font-black text-slate-900">{profileData.eventsJoined}</span>
                  </div>
                  {profileData.user.orgInfo?.orgName && (
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 font-medium">Organization</span>
                      <span className="font-black text-slate-900">{profileData.user.orgInfo.orgName}</span>
                    </div>
                  )}
                  {profileData.recentEvents && profileData.recentEvents.length > 0 && (
                    <div>
                      <p className="text-[10px] font-black text-slate-500 uppercase tracking-wider mb-2">Recent Events</p>
                      <div className="space-y-1.5">
                        {profileData.recentEvents.map((evt) => (
                          <div key={evt._id} className="flex items-center gap-2 p-2 bg-slate-50 rounded-lg">
                            <div className="w-2 h-2 rounded-full bg-emerald-500" />
                            <span className="text-xs font-medium text-slate-700 truncate">{evt.title}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              ) : null}
            </div>

            {/* Close Button */}
            <div className="px-5 pb-5">
              <button
                onClick={() => { setSelectedProfile(null); setProfileData(null); }}
                className="w-full py-2.5 rounded-xl text-xs font-black bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
