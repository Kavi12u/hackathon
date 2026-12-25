import { useNavigate } from "react-router-dom";
import React, { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import api, { uploadFiles, API_BASE } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import ConfirmModal from "../components/ConfirmModal";
import {
  ShieldCheck,
  Building2,
  Users,
  Calendar,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Trash2,
  Ban,
  RotateCcw,
  TreePine,
  ExternalLink,
  MessageSquare,
  Flame,
  Eye,
  X,
  Globe,
  Mail,
  User,
  FileText,
  CalendarDays,
  Image,
  Upload,
  Edit,
  Camera,
  PlusCircle,
  File,
} from "lucide-react";

export default function AdminPanel() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const onNavigate = navigate;
  const { user, isAuthenticated, isAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState("pending-orgs"); // 'pending-orgs' | 'users' | 'events' | 'posts'
  const [loading, setLoading] = useState(true);

  // Data states
  const [pendingOrgs, setPendingOrgs] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [eventsList, setEventsList] = useState([]);
  const [postsList, setPostsList] = useState([]);
  const [stats, setStats] = useState({ totalUsers: 0, pendingOrgs: 0, totalEvents: 0, totalPosts: 0 });
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [successNotice, setSuccessNotice] = useState("");
  const [errorNotice, setErrorNotice] = useState("");
  const [reviewModalOrg, setReviewModalOrg] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [lightboxSrc, setLightboxSrc] = useState(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const resolveImageUrl = (url) => {
    if (!url) return "";
    if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("blob:")) return url;
    return `${window.location.origin}${url}`;
  };

  const defaultSlide = () => ({
    mode: "custom",
    eventId: null,
    badgeEn: "ACTIVE EVENT",
    badgeMy: "ACTIVE EVENT",
    locationEn: "",
    locationMy: "",
    titleEn: "",
    titleMy: "",
    metaEn: "",
    metaMy: "",
    imageUrl: "",
    targetUrl: "/events",
    isActive: true,
  });

  const normalizeSlideForSave = (s, order) => ({
    mode: s.mode,
    eventId: s.mode === "event" ? s.eventId : null,
    badgeEn: s.badgeEn || "",
    badgeMy: s.badgeMy || "",
    locationEn: s.locationEn || "",
    locationMy: s.locationMy || "",
    titleEn: s.titleEn || "",
    titleMy: s.titleMy || "",
    metaEn: s.metaEn || "",
    metaMy: s.metaMy || "",
    imageUrl: s.imageUrl || "",
    targetUrl: s.mode === "event" ? (s.eventId ? `/events/${s.eventId}` : "/events") : (s.targetUrl || "/events"),
    isActive: s.isActive !== false,
    order,
  });

  // Hero Slider Manager state
  const [slides, setSlides] = useState(Array.from({ length: 4 }, () => defaultSlide()));
  const [slideSaving, setSlideSaving] = useState(false);
  const [slidePreviewUrls, setSlidePreviewUrls] = useState({});
  const [uploadErrors, setUploadErrors] = useState({});
  const inputRefs = useRef({});

  // Document preview state (resolved KYC blob URLs + errors)
  const [docUrls, setDocUrls] = useState({});
  const [docErrors, setDocErrors] = useState({});
  const [docBlobs, setDocBlobs] = useState({});

  // Edit Event Modal state
  const [editModalEvent, setEditModalEvent] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [editLoading, setEditLoading] = useState(false);
  const [editErrorMsg, setEditErrorMsg] = useState("");
  const [editSuccessMsg, setEditSuccessMsg] = useState("");
  const [editPreviewUrl, setEditPreviewUrl] = useState(null);
  const [editSelectedFile, setEditSelectedFile] = useState(null);

  // Post Modal state (null = closed, {} = create mode, post object = edit mode)
  const [editModalPost, setEditModalPost] = useState(null);
  const [postForm, setPostForm] = useState({ caption: "", photosUrls: "" });
  const [postLoading, setPostLoading] = useState(false);
  const [postErrorMsg, setPostErrorMsg] = useState("");
  const [postSuccessMsg, setPostSuccessMsg] = useState("");
  const [postPreviewUrls, setPostPreviewUrls] = useState([]);
  const [postSelectedFiles, setPostSelectedFiles] = useState([]);

  // Confirm modal state
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmConfig, setConfirmConfig] = useState({
    title: "",
    message: "",
    onConfirm: () => {},
    variant: "danger",
  });

  const fetchData = async () => {
    if (!isAuthenticated || !isAdmin) return;
    setLoading(true);
    setErrorNotice("");
    try {
      const [pendingRes, usersRes, eventsRes, postsRes, statsRes, heroRes] = await Promise.all([
        api.get("/admin/orgs/pending"),
        api.get("/admin/users"),
        api.get("/events"),
        api.get("/posts"),
        api.get("/admin/stats"),
        api.get("/hero-slides"),
      ]);

      setPendingOrgs(pendingRes.data.pendingOrgs || []);
      setUsersList(usersRes.data.users || []);
      setEventsList(eventsRes.data.events || []);
      setPostsList(postsRes.data.posts || []);
      setStats(statsRes.data || {});
      if (heroRes.data?.slides && heroRes.data.slides.length > 0) {
        const ordered = Array.from({ length: 4 }, () => defaultSlide());
        heroRes.data.slides.forEach((s) => {
          const idx = Math.max(0, Math.min(3, (s.order || 1) - 1));
          ordered[idx] = {
            mode: s.mode || "custom",
            eventId: s.eventId || null,
            badgeEn: s.badgeEn || "",
            badgeMy: s.badgeMy || "",
            locationEn: s.locationEn || "",
            locationMy: s.locationMy || "",
            titleEn: s.titleEn || "",
            titleMy: s.titleMy || "",
            metaEn: s.metaEn || "",
            metaMy: s.metaMy || "",
            imageUrl: s.imageUrl || "",
            targetUrl: s.targetUrl || "/events",
            isActive: s.isActive !== false,
          };
        });
        setSlides(ordered);
      }
    } catch (err) {
      console.error("Failed to load admin data:", err);
      setErrorNotice("Failed to load admin management tables.");
    } finally {
      setLoading(false);
    }
  };

  // Hero Slider handlers
  const handleSlideModeChange = (idx, mode) => {
    setSlides((prev) => {
      const next = prev.map((s, i) => (i === idx ? { ...defaultSlide(), mode, isActive: s.isActive } : s));
      return next;
    });
  };

  const handleSlideFieldChange = (idx, field, value) => {
    setSlides((prev) => prev.map((s, i) => (i === idx ? { ...s, [field]: value } : s)));
  };

  const handleSlideEventSelect = (idx, eventId) => {
    const evt = eventsList.find((e) => e.id === eventId || e._id === eventId);
    if (!evt) return;
    const imageUrl = evt.coverImage || "";
    const targetUrl = `/events/${evt.id || evt._id}`;
    setSlides((prev) =>
      prev.map((s, i) =>
        i === idx
          ? {
              ...defaultSlide(),
              mode: "event",
              eventId: evt.id || evt._id,
              titleEn: evt.title || "",
              titleMy: evt.title || "",
              locationEn: evt.location?.address || "",
              locationMy: evt.location?.address || "",
              metaEn: `Event by ${evt.orgName || ""}`,
              metaMy: `Event by ${evt.orgName || ""}`,
              imageUrl,
              targetUrl,
            }
          : s
      )
    );
  };

  const handleSlideUpload = async (idx) => {
    const input = inputRefs.current[idx];
    if (!input?.files?.[0]) return;
    setUploadErrors((prev) => ({ ...prev, [idx]: null }));
    try {
      const formData = new FormData();
      formData.append("image", input.files[0]);
      const res = await api.post("/hero-slides/upload", formData, { headers: { "Content-Type": "multipart/form-data" } });
      const url = res.data.imageUrl;
      const cacheBusted = `${url}?t=${Date.now()}`;
      const prev = slidePreviewUrls[idx];
      if (prev && prev.startsWith("blob:")) URL.revokeObjectURL(prev);
      setSlides((prev) => prev.map((s, i) => (i === idx ? { ...s, imageUrl: cacheBusted } : s)));
      setSlidePreviewUrls((prev) => ({ ...prev, [idx]: cacheBusted }));
      setUploadErrors((prev) => ({ ...prev, [idx]: null }));
      setSuccessNotice("Image uploaded.");
    } catch (err) {
      const msg = err.response?.data?.error?.message || "Failed to upload slide image";
      setUploadErrors((prev) => ({ ...prev, [idx]: msg }));
    }
  };

  const handleSlideMove = (idx, dir) => {
    setSlides((prev) => {
      const next = [...prev];
      const target = idx + dir;
      if (target < 0 || target >= 4) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const handleSlideToggleActive = (idx) => {
    setSlides((prev) => prev.map((s, i) => (i === idx ? { ...s, isActive: !s.isActive } : s)));
  };

  const handleSaveSlides = async () => {
    setSlideSaving(true);
    setErrorNotice("");
    setUploadErrors({});
    try {
      // Upload any pending blob images (custom slides whose file was picked but not yet server-uploaded)
      const uploadPromises = slides.map(async (s, idx) => {
        if (s.imageUrl && s.imageUrl.startsWith("blob:")) {
          const input = inputRefs.current[idx];
          if (!input?.files?.[0]) return s;
          const formData = new FormData();
          formData.append("image", input.files[0]);
          const res = await api.post("/hero-slides/upload", formData, {
            headers: { "Content-Type": "multipart/form-data" },
          });
          return { ...s, imageUrl: `${res.data.imageUrl}?t=${Date.now()}` };
        }
        return s;
      });
      const resolved = await Promise.all(uploadPromises);
      setSlides(resolved);
      const payload = resolved.map((s, i) => normalizeSlideForSave(s, i + 1));
      await api.put("/hero-slides", { slides: payload });
      setSuccessNotice("Slides saved.");
    } catch (err) {
      setErrorNotice(err.response?.data?.error?.message || "Failed to save hero slides");
    } finally {
      setSlideSaving(false);
    }
  };

  const handleResetSlides = () => {
    const isMy = i18n.language === "my";
    setConfirmConfig({
      title: isMy ? "ဆလိုက်ဒါများကို ပြန်ညှိမည်လား?" : "Reset all slides?",
      message: "This will reset all 4 slides to default showcase content and cannot be undone.",
      onConfirm: handleConfirmResetSlides,
      cancelText: "Cancel",
      confirmText: "Reset",
      variant: "danger",
    });
    setConfirmOpen(true);
  };

  const handleConfirmResetSlides = () => {
    setConfirmOpen(false);
    setSlides(Array.from({ length: 4 }, () => defaultSlide()));
  };

  // Resolve KYC document URLs via authenticated blob fetch (+ cleanup on unmount/change)
  useEffect(() => {
    const docs = [
      { key: "nrcFrontImage", url: reviewModalOrg?.orgInfo?.nrcFrontImage },
      { key: "nrcBackImage", url: reviewModalOrg?.orgInfo?.nrcBackImage },
      { key: "recommendationLetterImage", url: reviewModalOrg?.orgInfo?.recommendationLetterImage },
    ];
    const nextUrls = {};
    const nextErrors = {};
    const nextBlobs = {};

    const load = async () => {
      for (const doc of docs) {
        if (!doc.url) continue;
        let src = doc.url;
        if (String(doc.url).startsWith("/uploads/kyc/")) {
          try {
            const filename = String(doc.url).split("/uploads/kyc/")[1];
            const res = await api.get(`/uploads/kyc/${filename}`, { responseType: "blob" });
            const blob = new Blob([res.data], { type: res.headers["content-type"] || undefined });
            src = URL.createObjectURL(blob);
            nextBlobs[doc.key] = src;
          } catch (err) {
            nextErrors[doc.key] = {
              status: err.response?.status ?? "unknown",
              path: doc.url,
            };
            continue;
          }
        }
        nextUrls[doc.key] = src;
      }
      // Revoke previously resolved blob URLs for docs that no longer resolve (prevent leaks)
      const currentKeys = new Set(docs.map((d) => d.key).filter((k) => docs.find((d) => d.key === k)?.url));
      Object.keys(nextBlobs).forEach((k) => { if (!currentKeys.has(k)) URL.revokeObjectURL(nextBlobs[k]); });
      setDocUrls(nextUrls);
      setDocErrors(nextErrors);
      setDocBlobs(nextBlobs);
    };

    load();
  }, [reviewModalOrg]);

  useEffect(() => {
    return () => {
      Object.values(docBlobs).forEach((u) => URL.revokeObjectURL(u));
    };
  }, [docBlobs]);

  useEffect(() => {
    fetchData();
  }, [isAuthenticated, isAdmin]);

  // Handle Org Status Update (Approve / Reject)
  const handleOrgStatus = async (orgId, status, reason) => {
    setActionLoadingId(orgId);
    setSuccessNotice("");
    setErrorNotice("");
    try {
      if (status === "approved") {
        await api.patch(`/admin/orgs/${orgId}/approve`);
      } else {
        await api.patch(`/admin/orgs/${orgId}/reject`, { reason: reason || "Rejected by admin" });
      }
      setPendingOrgs((prev) => prev.filter((o) => o.id !== orgId));
      setReviewModalOrg(null);
      setRejectionReason("");
      setSuccessNotice(
        status === "approved"
          ? "Organization approved! They can now publish eco events."
          : "Organization application rejected."
      );
      fetchData();
    } catch (err) {
      setErrorNotice(err.response?.data?.error?.message || "Failed to update org status");
    } finally {
      setActionLoadingId(null);
    }
  };

  // Handle User Suspend / Unsuspend Toggle
  const handleToggleSuspend = async (targetUserId) => {
    setActionLoadingId(targetUserId);
    setSuccessNotice("");
    setErrorNotice("");
    try {
      const target = usersList.find((u) => u.id === targetUserId);
      const res = await api.patch(`/admin/users/${targetUserId}/suspend`, {
        suspended: !target?.suspended,
      });
      setUsersList((prev) =>
        prev.map((u) => (u.id === targetUserId ? res.data.user : u))
      );
      setSuccessNotice(
        `User account ${res.data.user.suspended ? "suspended" : "reinstated"}`
      );
    } catch (err) {
      setErrorNotice(err.response?.data?.error?.message || "Failed to update user status");
    } finally {
      setActionLoadingId(null);
    }
  };

  // Handle Delete Event
  const handleDeleteEvent = async (eventId, title) => {
    setConfirmConfig({
      title: t("pages.confirmModal.deleteEventTitle"),
      message: t("pages.confirmModal.deleteEventMessage"),
      variant: "danger",
      onConfirm: async () => {
        setActionLoadingId(eventId);
        setSuccessNotice("");
        setErrorNotice("");
        try {
          await api.delete(`/admin/moderation/events/${eventId}`);
          setEventsList((prev) => prev.filter((e) => e.id !== eventId));
          setSuccessNotice(`Event "${title}" has been deleted.`);
        } catch (err) {
          setErrorNotice(err.response?.data?.error?.message || "Failed to delete event");
        } finally {
          setActionLoadingId(null);
        }
      },
    });
    setConfirmOpen(true);
  };

  // Handle Delete Post
  const handleDeletePost = async (postId) => {
    setConfirmConfig({
      title: t("pages.confirmModal.deletePostTitle"),
      message: t("pages.confirmModal.deletePostMessage"),
      variant: "danger",
      onConfirm: async () => {
        setActionLoadingId(postId);
        setSuccessNotice("");
        setErrorNotice("");
        try {
          await api.delete(`/admin/moderation/posts/${postId}`);
          setPostsList((prev) => prev.filter((p) => p.id !== postId));
          setSuccessNotice("Post has been deleted.");
        } catch (err) {
          setErrorNotice(err.response?.data?.error?.message || "Failed to delete post");
        } finally {
          setActionLoadingId(null);
        }
      },
    });
    setConfirmOpen(true);
  };

  // Open Create Post Modal
  const openCreatePostModal = () => {
    setEditModalPost({});
    setPostForm({ caption: "", photosUrls: "" });
    setPostPreviewUrls([]);
    setPostSelectedFiles([]);
    setPostErrorMsg("");
    setPostSuccessMsg("");
  };

  // Open Edit Post Modal
  const openEditPostModal = (post) => {
    setEditModalPost(post);
    setPostForm({
      caption: post.caption || "",
      photosUrls: (post.photos || []).join("\n"),
    });
    setPostPreviewUrls([]);
    setPostSelectedFiles([]);
    setPostErrorMsg("");
    setPostSuccessMsg("");
  };

  // Close Post Modal
  const closePostModal = () => {
    postPreviewUrls.forEach((url) => URL.revokeObjectURL(url));
    setEditModalPost(null);
    setPostPreviewUrls([]);
    setPostSelectedFiles([]);
  };

  // Handle Save Post (Create or Update)
  const handleSavePost = async () => {
    if (!postForm.caption.trim()) {
      setPostErrorMsg("Caption is required");
      return;
    }
    setPostLoading(true);
    setPostErrorMsg("");
    setPostSuccessMsg("");
    try {
      let finalPhotos = postForm.photosUrls
        ? postForm.photosUrls.split("\n").map((u) => u.trim()).filter(Boolean)
        : [];

      if (postSelectedFiles.length > 0) {
        const uploaded = await uploadFiles(postSelectedFiles);
        finalPhotos = [...finalPhotos, ...uploaded];
      }

      const payload = {
        caption: postForm.caption.trim(),
        photosUrls: finalPhotos,
      };

      if (editModalPost?.id) {
        // Update existing post
        const res = await api.patch(`/admin/moderation/posts/${editModalPost.id}`, payload);
        setPostsList((prev) =>
          prev.map((p) => (p.id === editModalPost.id ? { ...p, ...res.data.post } : p))
        );
        setPostSuccessMsg("Post updated successfully!");
      } else {
        // Create new post
        const res = await api.post("/admin/moderation/posts", payload);
        setPostsList((prev) => [res.data.post, ...prev]);
        setPostSuccessMsg("Post created successfully!");
      }

      setTimeout(() => closePostModal(), 1200);
    } catch (err) {
      setPostErrorMsg(err.response?.data?.error?.message || "Failed to save post");
    } finally {
      setPostLoading(false);
    }
  };

  // Open Edit Event Modal
  const openEditModal = (evt) => {
    setEditForm({
      title: evt.title || "",
      description: evt.description || "",
      targetDate: evt.targetDate ? new Date(evt.targetDate).toISOString().slice(0, 16) : "",
      quota: evt.quota || 25,
      tags: (evt.tags || []).join(', '),
      metricType: evt.metricType || 'hours',
      coverImage: evt.coverImage || "",
    });
    setEditPreviewUrl(null);
    setEditSelectedFile(null);
    setEditErrorMsg("");
    setEditSuccessMsg("");
    setEditModalEvent(evt);
  };

  // Handle Edit Event Save
  const handleUpdateEvent = async () => {
    setEditLoading(true);
    setEditErrorMsg("");
    setEditSuccessMsg("");

    try {
      let finalCover = editForm.coverImage || "";

      if (editSelectedFile) {
        const uploaded = await uploadFiles([editSelectedFile]);
        if (uploaded.length > 0) {
          finalCover = uploaded[0];
        }
      }

      const payload = {
        title: editForm.title,
        description: editForm.description,
        targetDate: editForm.targetDate ? new Date(editForm.targetDate).toISOString() : undefined,
        quota: Number(editForm.quota),
        tags: editForm.tags ? editForm.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
        metricType: editForm.metricType,
        coverImage: finalCover,
      };

      await api.patch(`/admin/moderation/events/${editModalEvent.id}`, payload);

      setEventsList((prev) => prev.map((e) =>
        e.id === editModalEvent.id ? { ...e, ...payload } : e
      ));

      setEditSuccessMsg("Event updated successfully!");
      setTimeout(() => {
        setEditModalEvent(null);
        setEditSuccessMsg("");
      }, 1500);
    } catch (err) {
      setEditErrorMsg(err.response?.data?.error?.message || "Failed to update event");
    } finally {
      setEditLoading(false);
    }
  };

  if (!isAuthenticated || !isAdmin) {
    return (
      <div className="max-w-md mx-auto py-12 text-center glass-panel rounded-3xl p-8 space-y-4 shadow-2xl">
        <ShieldCheck className="w-12 h-12 text-rose-500 mx-auto" />
        <h2 className="text-base font-black text-primary">Admin Privileges Required</h2>
        <p className="text-xs text-muted leading-relaxed font-medium">
          This portal is restricted to authorized platform administrators.
        </p>
        <button
          onClick={() => onNavigate("/login")}
          className="w-full py-2.5 bg-gradient-to-r from-stone-900 to-stone-700 hover:from-emerald-700 hover:to-teal-700 text-white font-black text-xs rounded-xl transition-all shadow-md"
        >
          Log In as Admin
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-primary tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-emerald-400" />
            <span>{t("pages.adminPanel.title")}</span>
          </h1>
          <p className="text-xs text-muted mt-0.5 font-medium">
            {t("pages.adminPanel.subtitle")}
          </p>
        </div>

        {/* Quick Refresh */}
        <button
          onClick={fetchData}
          className="px-4 py-2 btn-pill text-muted rounded-xl text-xs font-black transition-all hover:bg-white/20 shadow-2xs"
        >
          Refresh Tables
        </button>
      </div>

      {/* Overview Metrics Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="glass-panel p-4 rounded-2xl text-center shadow-md">
          <div className="w-9 h-9 rounded-xl bg-emerald-900/20 text-emerald-400 flex items-center justify-center mx-auto mb-2 shadow-2xs">
            <Users className="w-4.5 h-4.5" />
          </div>
          <div className="text-2xl font-black text-primary">{stats.totalUsers}</div>
          <div className="text-[10px] font-black text-muted uppercase tracking-wide mt-0.5">Total Users</div>
        </div>

        <div className="glass-panel p-4 rounded-2xl text-center shadow-md">
          <div className="w-9 h-9 rounded-xl bg-amber-900/20 text-amber-400 flex items-center justify-center mx-auto mb-2 shadow-2xs">
            <Building2 className="w-4.5 h-4.5" />
          </div>
          <div className="text-2xl font-black text-primary">{stats.pendingOrgs}</div>
          <div className="text-[10px] font-black text-muted uppercase tracking-wide mt-0.5">Pending Orgs</div>
        </div>

        <div className="glass-panel p-4 rounded-2xl text-center shadow-md">
          <div className="w-9 h-9 rounded-xl bg-indigo-900/20 text-indigo-400 flex items-center justify-center mx-auto mb-2 shadow-2xs">
            <Calendar className="w-4.5 h-4.5" />
          </div>
          <div className="text-2xl font-black text-primary">{stats.totalEvents}</div>
          <div className="text-[10px] font-black text-muted uppercase tracking-wide mt-0.5">Total Events</div>
        </div>

        <div className="glass-panel p-4 rounded-2xl text-center shadow-md">
          <div className="w-9 h-9 rounded-xl bg-rose-900/20 text-rose-400 flex items-center justify-center mx-auto mb-2 shadow-2xs">
            <Flame className="w-4.5 h-4.5" />
          </div>
          <div className="text-2xl font-black text-primary">{stats.totalPosts}</div>
          <div className="text-[10px] font-black text-muted uppercase tracking-wide mt-0.5">Total Posts</div>
        </div>
      </div>

      {/* Notices */}
      {successNotice && (
        <div className="p-3.5 bg-emerald-900/20 backdrop-blur-md border border-emerald-500/40 text-emerald-200 rounded-2xl text-xs font-semibold flex items-center justify-between animate-in fade-in duration-150 shadow-xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{successNotice}</span>
          </div>
          <button onClick={() => setSuccessNotice("")} className="text-emerald-400 text-xs font-black">
            ✕
          </button>
        </div>
      )}

      {errorNotice && (
        <div className="p-3.5 bg-rose-900/20 backdrop-blur-md border border-rose-500/40 text-rose-200 rounded-2xl text-xs font-semibold flex items-center justify-between animate-in fade-in duration-150 shadow-xs">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{errorNotice}</span>
          </div>
          <button onClick={() => setErrorNotice("")} className="text-rose-400 text-xs font-black">
            ✕
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 glass-panel p-1.5 rounded-2xl shadow-md">
        {/* Tab 1: Pending Orgs */}
        <button
          id="admin-tab-pending-orgs"
          onClick={() => setActiveTab("pending-orgs")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all ${
            activeTab === "pending-orgs"
              ? "bg-white/10 text-primary shadow-md border border-white/20 border-t border-white/25 border-t border-white/25"
              : "text-muted hover:text-primary hover:bg-white/10"
          }`}
        >
          <Building2 className="w-4 h-4 text-amber-400" />
          <span>Pending Org Approvals</span>
          {pendingOrgs.length > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-900/20 text-amber-200 border border-amber-500/40">
              {pendingOrgs.length}
            </span>
          )}
        </button>

        {/* Tab 2: Users Management */}
        <button
          id="admin-tab-users"
          onClick={() => setActiveTab("users")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all ${
            activeTab === "users"
              ? "bg-white/10 text-primary shadow-md border border-white/20 border-t border-white/25 border-t border-white/25"
              : "text-muted hover:text-primary hover:bg-white/10"
          }`}
        >
          <Users className="w-4 h-4 text-emerald-400" />
          <span>Users & Accounts</span>
          <span className="text-muted font-semibold">({usersList.length})</span>
        </button>

        {/* Tab 3: Moderate Events */}
        <button
          id="admin-tab-events"
          onClick={() => setActiveTab("events")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all ${
            activeTab === "events"
              ? "bg-white/10 text-primary shadow-md border border-white/20 border-t border-white/25 border-t border-white/25"
              : "text-muted hover:text-primary hover:bg-white/10"
          }`}
        >
          <Calendar className="w-4 h-4 text-indigo-400" />
          <span>Moderate Events</span>
          <span className="text-muted font-semibold">({eventsList.length})</span>
        </button>

        {/* Tab 4: Moderate Posts */}
        <button
          id="admin-tab-posts"
          onClick={() => setActiveTab("posts")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all ${
            activeTab === "posts"
              ? "bg-white/10 text-primary shadow-md border border-white/20 border-t border-white/25 border-t border-white/25"
              : "text-muted hover:text-primary hover:bg-white/10"
          }`}
        >
          <MessageSquare className="w-4 h-4 text-rose-400" />
          <span>Moderate Posts</span>
          <span className="text-muted font-semibold">({postsList.length})</span>
        </button>

        {/* Tab 5: Hero Slider */}
        <button
          id="admin-tab-hero-slider"
          onClick={() => setActiveTab("hero-slider")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all ${
            activeTab === "hero-slider"
              ? "bg-white/10 text-primary shadow-md border border-white/20 border-t border-white/25 border-t border-white/25"
              : "text-muted hover:text-primary hover:bg-white/10"
          }`}
        >
          <Image className="w-4 h-4 text-indigo-400" />
          <span>{i18n.language === "my" ? "ဟီးရိုး ဆလိုက်ဒါ" : "Hero Slider"}</span>
        </button>
      </div>

      {/* SECTION 1: Pending Org Approvals */}
      {activeTab === "pending-orgs" && (
        <div className="glass-panel rounded-3xl shadow-2xl overflow-hidden border border-white/20 border-t border-white/25 border-t border-white/25">
          <div className="p-5 border-b border-white/20 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-black text-primary">
                Pending Organization Applications
              </h2>
              <p className="text-xs text-muted font-medium">
                Review submitted organization credentials before granting permission to publish
                public events.
              </p>
            </div>
            <span className="text-xs font-black text-amber-200 bg-amber-900/20 px-3 py-1 rounded-xl border border-amber-500/40">
              {pendingOrgs.length} awaiting review
            </span>
          </div>

          {loading ? (
            <div className="p-10 text-center text-xs text-muted font-bold">Loading applications...</div>
          ) : pendingOrgs.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
              <h3 className="text-xs font-black text-muted">All Organization Applications Reviewed</h3>
              <p className="text-[11px] text-muted font-medium">
                There are no organizations currently awaiting admin review.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/50">
              {pendingOrgs.map((org) => (
                <div
                  key={org.id}
                  className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-white/5 transition-colors"
                >
                  <div className="space-y-1.5 max-w-2xl">
                    <div className="flex items-center gap-2.5">
                      <span className="text-sm font-black text-primary">
                        {org.orgInfo?.organizationName || org.name}
                      </span>
                      <span className="px-2 py-0.5 rounded-lg text-[10px] font-black uppercase bg-amber-900/20 text-amber-200 border border-amber-500/40">
                        {org.orgInfo?.organizationType || "NGO"}
                      </span>
                    </div>

                    <p className="text-xs text-muted leading-relaxed font-medium">
                      {t("pages.adminPanel.township")}: {org.orgInfo?.township || "—"} • {t("pages.adminPanel.operatingLevel")}: {org.orgInfo?.operatingLevel || "—"}
                    </p>

                    <div className="flex items-center gap-3 text-[11px] text-muted font-medium pt-0.5">
                      <span>{t("pages.adminPanel.representative")}: {org.orgInfo?.representativeName || org.name}</span>
                      <span>•</span>
                      <span>{t("pages.adminPanel.email")}: {org.orgInfo?.officialEmail || org.email}</span>
                      <span>•</span>
                      <span>{t("pages.adminPanel.submittedOn")}: {new Date(org.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>

                  {/* Actions: Review Details */}
                  <div className="flex items-center gap-2.5 shrink-0">
                    <button
                      id={`btn-review-org-${org.id}`}
                      onClick={() => setReviewModalOrg(org)}
                      className="px-4 py-2 bg-gradient-to-r from-stone-800 to-stone-600 hover:from-stone-950 hover:to-stone-900 text-white rounded-xl text-xs font-black flex items-center gap-1.5 shadow-md shadow-stone-900/20 transition-all active:scale-98"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Review Details</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SECTION 2: Users Management */}
      {activeTab === "users" && (
        <div className="glass-panel rounded-3xl shadow-2xl overflow-hidden">
          <div className="p-5 border-b border-white/20 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-black text-primary">User Account Directory</h2>
              <p className="text-xs text-muted font-medium">
                Manage roles, active accounts, and enforce moderation suspensions.
              </p>
            </div>
            <span className="text-xs font-black text-muted">{usersList.length} users</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-white/10 text-muted uppercase tracking-wider font-black border-b border-white/20">
                <tr>
                  <th className="py-3 px-5">User</th>
                  <th className="py-3 px-4">Role Badge</th>
                  <th className="py-3 px-4">Org Status</th>
                  <th className="py-3 px-4">Account Status</th>
                  <th className="py-3 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/50 font-medium text-muted">
                {usersList.map((u) => {
                  const isSuspended = !!u.suspended;

                  return (
                    <tr key={u.id} className="hover:bg-white/10 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <img
                            src={
                              u.avatar ||
                              "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100"
                            }
                            alt={u.name}
                            className="w-8 h-8 rounded-full object-cover border border-white/20 border-t border-white/25 shadow-2xs"
                          />
                          <div>
                            <div className="font-black text-primary text-xs sm:text-sm">{u.name}</div>
                            <span className="text-[11px] text-muted font-medium">{u.email}</span>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider ${
                            u.role === "admin"
                              ? "bg-purple-900/20 text-purple-300 border border-purple-500/40"
                              : u.role === "organization"
                              ? "bg-emerald-950/25 text-emerald-200 border border-emerald-500/40"
                              : "bg-white/10 text-primary border border-white/20 border-t border-white/25 border-t border-white/25"
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap text-muted">
                        {u.orgInfo ? (
                          <span
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-black ${
                              u.orgInfo.status === "approved"
                                ? "bg-emerald-900/20 text-emerald-200 border border-emerald-500/40"
                                : "bg-amber-900/20 text-amber-200 border border-amber-500/40"
                            }`}
                          >
                            {u.orgInfo.status.toUpperCase()}
                          </span>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider ${
                            isSuspended
                              ? "bg-rose-900/20 text-rose-200 border border-rose-500/40"
                              : "bg-emerald-900/20 text-emerald-200 border border-emerald-500/40"
                          }`}
                        >
                          {isSuspended ? "suspended" : "active"}
                        </span>
                      </td>

                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        {u.role !== "admin" ? (
                          <button
                            id={`btn-suspend-user-${u.id}`}
                            onClick={() => handleToggleSuspend(u.id)}
                            disabled={actionLoadingId === u.id}
                            className={`px-3 py-1.5 rounded-xl font-black text-xs transition-all shadow-2xs ${
                              isSuspended
                                ? "bg-emerald-900/20 text-emerald-200 hover:bg-emerald-900/30 border border-emerald-500/40"
                                : "bg-rose-900/20 text-rose-200 hover:bg-rose-900/30 border border-rose-500/40"
                            }`}
                          >
                            {isSuspended ? "Unsuspend Account" : "Suspend User"}
                          </button>
                        ) : (
                          <span className="text-muted text-xs font-semibold italic">Protected</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SECTION 3: Moderate Events */}
      {activeTab === "events" && (
        <div className="glass-panel rounded-3xl shadow-2xl overflow-hidden">
          <div className="p-5 border-b border-white/20 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-black text-primary">Moderate Published Eco Events</h2>
              <p className="text-xs text-muted font-medium">
                Remove fraudulent, duplicate, or outdated community actions.
              </p>
            </div>
            <span className="text-xs font-black text-muted">{eventsList.length} events</span>
          </div>

          <div className="divide-y divide-white/50">
            {eventsList.map((evt) => (
              <div
                key={evt.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-white/10 transition-colors"
              >
                <div className="space-y-1 flex items-start gap-3">
                  {/* Event Thumbnail */}
                  {evt.coverImage ? (
                    <img
                      src={evt.coverImage}
                      alt={evt.title}
                      className="w-12 h-12 rounded-xl object-cover border border-white shadow-sm shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-emerald-900/20 flex items-center justify-center border border-emerald-500/40 shrink-0">
                      <Image className="w-5 h-5 text-emerald-400" />
                    </div>
                  )}
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <h3 className="text-xs sm:text-sm font-black text-primary">{evt.title}</h3>
                      <span className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase bg-white/10 text-muted border border-white/20 border-t border-white/25 border-t border-white/25">
                        {evt.status}
                      </span>
                    </div>
                    <p className="text-xs text-muted line-clamp-1 font-medium">{evt.description}</p>
                    <div className="text-[11px] text-muted flex items-center gap-2.5 font-medium">
                      <span>Org: {evt.orgName}</span>
                      <span>•</span>
                      <span>Date: {new Date(evt.targetDate).toLocaleDateString()}</span>
                      <span>•</span>
                      <span>Quota: {evt.participants?.length || 0} / {evt.quota}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => onNavigate(`/events/${evt.id}`)}
                    className="px-3 py-1.5 glass-pill hover:bg-white/10 text-muted rounded-xl text-xs font-black flex items-center gap-1.5 shadow-2xs"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>View</span>
                  </button>

                  <button
                    id={`btn-edit-event-${evt.id}`}
                    onClick={() => openEditModal(evt)}
                    className="px-3 py-1.5 bg-emerald-900/20 hover:bg-emerald-900/30 text-emerald-200 border border-emerald-500/40 rounded-xl text-xs font-black flex items-center gap-1.5 transition-colors shadow-2xs"
                  >
                    <Edit className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>

                  <button
                    id={`btn-delete-event-${evt.id}`}
                    onClick={() => handleDeleteEvent(evt.id, evt.title)}
                    disabled={actionLoadingId === evt.id}
                    className="px-3 py-1.5 bg-rose-900/20 hover:bg-rose-900/30 text-rose-200 border border-rose-500/40 rounded-xl text-xs font-black flex items-center gap-1.5 transition-colors shadow-2xs"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 4: Moderate Posts */}
      {activeTab === "posts" && (
        <div className="glass-panel rounded-3xl shadow-2xl overflow-hidden">
          <div className="p-5 border-b border-white/20 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-black text-primary">Moderate Community Feed Posts</h2>
              <p className="text-xs text-muted font-medium">
                Review and remove posts that violate community guidelines or contain inappropriate content.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-black text-muted">{postsList.length} posts</span>
              <button
                id="btn-create-post"
                onClick={openCreatePostModal}
                className="px-3.5 py-1.5 btn-forest text-white shadow-md shadow-emerald-600/20 border border-forest/40 transition-all active:scale-98"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Create Post</span>
              </button>
            </div>
          </div>

          {loading ? (
            <div className="p-10 text-center text-xs text-muted font-bold">Loading posts...</div>
          ) : postsList.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <MessageSquare className="w-10 h-10 text-muted mx-auto" />
              <h3 className="text-xs font-black text-muted">No Posts to Moderate</h3>
              <p className="text-[11px] text-muted font-medium">
                There are no community posts at this time.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/50">
              {postsList.map((post) => (
                <div
                  key={post.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 hover:bg-white/10 transition-colors"
                >
                  <div className="space-y-2 max-w-2xl">
                    <div className="flex items-center gap-3">
                      <img
                        src={
                          post.userAvatar ||
                          "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100"
                        }
                        alt={post.userName || "User"}
                        className="w-8 h-8 rounded-full object-cover border border-white/20 border-t border-white/25 shadow-2xs"
                      />
                      <div>
                        <span className="text-xs font-black text-primary">{post.userName || "Unknown User"}</span>
                        <span className="text-[11px] text-muted font-medium block">
                          {new Date(post.createdAt).toLocaleDateString()} at{" "}
                          {new Date(post.createdAt).toLocaleTimeString()}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-muted leading-relaxed font-medium line-clamp-3">
                      {post.caption}
                    </p>

                    {post.photos && post.photos.length > 0 && (
                      <div className="flex gap-2 overflow-x-auto py-0.5">
                        {post.photos.slice(0, 4).map((img, i) => (
                          <img
                            key={i}
                            src={img}
                            alt={`post-img-${i}`}
                            className="w-16 h-16 rounded-xl object-cover border border-white/20 border-t border-white/25 shadow-2xs"
                          />
                        ))}
                        {post.photos.length > 4 && (
                          <div className="w-16 h-16 rounded-xl bg-white/10 flex items-center justify-center text-xs font-black text-muted border border-white shadow-2xs">
                            +{post.photos.length - 4}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="flex items-center gap-3 text-[11px] text-muted font-medium">
                      <span className="flex items-center gap-1">
                        👍 {post.reactions?.like?.length || 0}
                      </span>
                      <span className="flex items-center gap-1">
                        🎉 {post.reactions?.celebrate?.length || 0}
                      </span>
                      <span className="flex items-center gap-1">
                        💡 {post.reactions?.insightful?.length || 0}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => onNavigate("/feed")}
                      className="px-3 py-1.5 glass-pill hover:bg-white/10 text-muted rounded-xl text-xs font-black flex items-center gap-1.5 shadow-2xs"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>View</span>
                    </button>

                    <button
                      id={`btn-edit-post-${post.id}`}
                      onClick={() => openEditPostModal(post)}
                      className="px-3 py-1.5 bg-emerald-900/20 hover:bg-emerald-900/30 text-emerald-200 border border-emerald-500/40 rounded-xl text-xs font-black flex items-center gap-1.5 transition-colors shadow-2xs"
                    >
                      <Edit className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>

                    <button
                      id={`btn-delete-post-${post.id}`}
                      onClick={() => handleDeletePost(post.id)}
                      disabled={actionLoadingId === post.id}
                      className="px-3 py-1.5 bg-rose-900/20 hover:bg-rose-900/30 text-rose-200 border border-rose-500/40 rounded-xl text-xs font-black flex items-center gap-1.5 transition-colors shadow-2xs"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SECTION 5: Hero Slider Manager */}
      {activeTab === "hero-slider" && (
        <div className="glass-panel rounded-3xl shadow-2xl overflow-hidden border border-white/20 border-t border-white/25 border-t border-white/25">
          <div className="p-5 border-b border-white/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-black text-primary">Hero Slider</h2>
              <p className="text-xs text-muted font-medium">
                {i18n.language === "my"
                  ? "ပ frontend က coexistence"
                  : "Select, upload, edit, and reorder the 4 showcase slides shown on the Home Hero section."}
              </p>
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                id="btn-reset-hero-slides"
                onClick={handleResetSlides}
                disabled={slideSaving}
                className="px-4 py-2 text-[11px] font-black text-rose-400 bg-rose-900/20 hover:bg-rose-900/30 border border-rose-500/40 rounded-xl transition-all disabled:opacity-50 whitespace-nowrap"
              >
                Reset
              </button>
              <button
                id="btn-save-hero-slides"
                onClick={handleSaveSlides}
                disabled={slideSaving}
                className="px-5 py-2 btn-forest text-white shadow-md shadow-emerald-600/25 transition-all disabled:opacity-50 flex items-center gap-2 whitespace-nowrap"
              >
                {slideSaving ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Saving…</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Save Slides</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-4">
            {slides.map((slot, idx) => {
              const isEventMode = slot.mode === "event";
              const preview = slidePreviewUrls[idx] || slot.imageUrl;
              return (
                <div
                  key={idx}
                  className="rounded-3xl p-4 sm:p-5 shadow-md border border-white/20 border-t border-white/25 transition-all flex flex-col"
                >
                  {/* Card header: Slide N + Active toggle */}
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[10px] font-black text-primary uppercase tracking-widest whitespace-nowrap truncate">
                      {i18n.language === "my" ? `ဆလိုက်ဒါ ${idx + 1}` : `Slide ${idx + 1}`}
                    </span>
                    <button
                      onClick={() => handleSlideToggleActive(idx)}
                      className={`px-2 py-0.5 rounded text-[9px] font-black transition-all whitespace-nowrap ${
                        slot.isActive
                          ? "bg-emerald-900/20 text-emerald-200 border border-emerald-500/40"
                          : "bg-rose-900/20 text-rose-200 border border-rose-500/40"
                      }`}
                    >
                      {slot.isActive ? "Active" : "Inactive"}
                    </button>
                  </div>

                  {/* Mode selection */}
                  <div className="grid grid-cols-2 gap-1.5 mb-3">
                    <button
                      onClick={() => handleSlideModeChange(idx, "custom")}
                      className={`px-2.5 py-1.5 rounded-xl text-[10px] font-bold transition-all whitespace-nowrap truncate ${
                        !isEventMode
                          ? "bg-emerald-900/20 text-emerald-200 border border-emerald-500/40"
                          : "bg-white/10 text-muted border-white/20"
                      }`}
                    >
                      Custom
                    </button>
                    <button
                      onClick={() => handleSlideModeChange(idx, "event")}
                      className={`px-2.5 py-1.5 rounded-xl text-[10px] font-bold transition-all whitespace-nowrap truncate ${
                        isEventMode
                          ? "bg-indigo-900/20 text-indigo-200 border border-indigo-500/40"
                          : "bg-white/10 text-muted border-white/20"
                      }`}
                    >
                      Event
                    </button>
                  </div>

                  {/* Image upload + preview */}
                  <div className="relative h-32 mb-3 rounded-xl overflow-hidden border border-white/20 bg-[#0F172A] flex items-center justify-center group shrink-0">
                    {preview ? (
                      <img
                        src={resolveImageUrl(preview)}
                        alt="Slide preview"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.currentTarget.src = "";
                        }}
                      />
                    ) : null}
                    {!preview && (
                      <div className="flex flex-col items-center gap-1.5 h-full w-full">
                        <Image className="w-6 h-6 text-muted/50" />
                        <span className="text-[10px] text-muted whitespace-nowrap truncate">No image</span>
                      </div>
                    )}
                    {/* Upload button + hidden file input */}
                    <button
                      id={`btn-upload-slide-${idx}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        inputRefs.current[idx]?.click();
                      }}
                      className="flex items-center justify-center gap-2 w-full py-2 bg-emerald-900/20 hover:bg-emerald-900/30 border border-emerald-500/40 rounded-xl text-xs font-black text-emerald-200 transition-all whitespace-nowrap truncate"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload</span>
                    </button>
                    <input
                      ref={(el) => {
                        inputRefs.current[idx] = el;
                      }}
                      id={`slide-image-${idx}`}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setUploadErrors((prev) => ({ ...prev, [idx]: null }));
                        if (!/\.(jpg|jpeg|png|webp)$/i.test(file.name)) {
                          setUploadErrors((prev) => ({ ...prev, [idx]: "Only jpg/png/webp allowed" }));
                          return;
                        }
                        if (file.size > 5 * 1024 * 1024) {
                          setUploadErrors((prev) => ({ ...prev, [idx]: "Image must be 5MB or smaller" }));
                          return;
                        }
                        const blobUrl = URL.createObjectURL(file);
                        // Revoke previous blob preview if any
                        const prevUrl = slidePreviewUrls[idx];
                        if (prevUrl && prevUrl.startsWith("blob:")) URL.revokeObjectURL(prevUrl);
                        setSlides((prev) =>
                          prev.map((s, i) => (i === idx ? { ...s, imageUrl: blobUrl } : s))
                        );
                        setSlidePreviewUrls((prev) => ({ ...prev, [idx]: blobUrl }));
                        handleSlideUpload(idx);
                      }}
                    />
                    {/* Per-card inline error banner */}
                    {uploadErrors[idx] && (
                      <div className="mb-2 p-2 bg-rose-900/30 border border-rose-500/40 rounded-lg">
                        <div className="flex items-center gap-1.5">
                          <AlertTriangle className="w-3 h-3 text-rose-400 shrink-0" />
                          <span className="text-[9px] text-rose-200 font-medium whitespace-nowrap truncate">
                            {uploadErrors[idx]}
                          </span>
                        </div>
                      </div>
                    )}
                    {/* Inline URL fallback input */}
                    <div className="mt-1">
                      <input
                        id={`slide-url-${idx}`}
                        type="text"
                        placeholder="Or paste image URL…"
                        className="w-full px-2.5 py-1.5 text-[10px] glass-input rounded-xl focus:bg-white/10 focus:outline-hidden font-medium text-primary shadow-2xs truncate whitespace-nowrap"
                        onChange={(e) => {
                          const val = e.target.value.trim();
                          setUploadErrors((prev) => ({ ...prev, [idx]: null }));
                          if (!val) return;
                          setSlides((prev) =>
                            prev.map((s, i) => (i === idx ? { ...s, imageUrl: val } : s))
                          );
                          setSlidePreviewUrls((prev) => ({ ...prev, [idx]: val }));
                        }}
                      />
                    </div>
                  </div>

                  {isEventMode ? (
                    <>
                      <div className="mb-3">
                        <label className="text-[10px] font-black text-muted uppercase mb-1 block whitespace-nowrap truncate">
                          {i18n.language === "my" ? "ပွဲရွေးချယ်ပါ" : "Choose an event"}
                        </label>
                        <select
                          value={slot.eventId || ""}
                          onChange={(e) => handleSlideEventSelect(idx, e.target.value)}
                          className="w-full px-3 py-2 text-xs glass-input rounded-xl focus:bg-white/10 focus:outline-hidden font-medium text-primary shadow-2xs"
                        >
                          <option value="">{i18n.language === "my" ? "ပွဲရွေးချယ်ပါ" : "Choose an event"}</option>
                          {eventsList.map((evt) => (
                            <option key={evt.id} value={evt.id}>
                              {evt.title}
                            </option>
                          ))}
                        </select>
                        {eventsList.length === 0 && (
                          <p className="text-[10px] text-rose-400 font-medium mt-1 whitespace-nowrap truncate">
                            {i18n.language === "my" ? "ပွဲမအိမ်နိုင်" : "No events available."}
                          </p>
                        )}
                      </div>
                      {slot.imageUrl && (
                        <div className="relative h-20 mb-2 rounded-xl overflow-hidden border border-white/20 bg-[#0F172A]">
                          <img
                            src={resolveImageUrl(slot.imageUrl)}
                            alt="Event"
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.currentTarget.src = "";
                            }}
                          />
                        </div>
                      )}
                      <p className="text-[10px] text-muted font-medium whitespace-nowrap truncate">
                        {slot.titleEn || "—"}{slot.locationEn ? ` • ${slot.locationEn}` : ""}
                      </p>
                    </>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-2">
                        <div>
                          <label className="text-[10px] font-black text-muted uppercase mb-1 block whitespace-nowrap truncate">
                            {i18n.language === "my" ? "လက်ဆ Burma" : "Title"}
                          </label>
                          <input
                            value={slot.titleEn}
                            onChange={(e) => handleSlideFieldChange(idx, "titleEn", e.target.value)}
                            placeholder="Title"
                            className="w-full px-3 py-2 text-xs glass-input rounded-xl focus:bg-white/10 focus:outline-hidden font-medium text-primary shadow-2xs truncate whitespace-nowrap"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-black text-muted uppercase mb-1 block whitespace-nowrap truncate">
                            Badge
                          </label>
                          <input
                            value={slot.badgeEn}
                            onChange={(e) => handleSlideFieldChange(idx, "badgeEn", e.target.value)}
                            placeholder="ACTIVE EVENT"
                            className="w-full px-3 py-2 text-xs glass-input rounded-xl focus:bg-white/10 focus:outline-hidden font-medium text-primary shadow-2xs truncate whitespace-nowrap"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-2">
                        <div>
                          <label className="text-[10px] font-black text-muted uppercase mb-1 block whitespace-nowrap truncate">
                            Location
                          </label>
                          <input
                            value={slot.locationEn}
                            onChange={(e) => handleSlideFieldChange(idx, "locationEn", e.target.value)}
                            className="w-full px-3 py-2 text-xs glass-input rounded-xl focus:bg-white/10 focus:outline-hidden font-medium text-primary shadow-2xs truncate whitespace-nowrap"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-black text-muted uppercase mb-1 block whitespace-nowrap truncate">
                            Meta
                          </label>
                          <input
                            value={slot.metaEn}
                            onChange={(e) => handleSlideFieldChange(idx, "metaEn", e.target.value)}
                            className="w-full px-3 py-2 text-xs glass-input rounded-xl focus:bg-white/10 focus:outline-hidden font-medium text-primary shadow-2xs truncate whitespace-nowrap"
                          />
                        </div>
                      </div>
                      <div className="mb-2">
                        <label className="text-[10px] font-black text-muted uppercase mb-1 block whitespace-nowrap truncate">
                          Link
                        </label>
                        <input
                          value={slot.targetUrl}
                          onChange={(e) => handleSlideFieldChange(idx, "targetUrl", e.target.value)}
                          placeholder="/events"
                          className="w-full px-3 py-2 text-xs glass-input rounded-xl focus:bg-white/10 focus:outline-hidden font-medium text-primary shadow-2xs truncate whitespace-nowrap"
                        />
                      </div>
                    </>
                  )}

                  {/* Move controls */}
                  <div className="mt-auto pt-3 border-t border-white/10 flex items-center gap-2">
                    <button
                      onClick={() => handleSlideMove(idx, -1)}
                      disabled={idx === 0 || slideSaving}
                      className="px-3 py-1.5 text-[10px] font-black text-muted bg-white/10 hover:bg-white/20 border border-white/20 rounded-lg disabled:opacity-50 transition-all whitespace-nowrap shrink-0"
                    >
                      Up
                    </button>
                    <button
                      onClick={() => handleSlideMove(idx, 1)}
                      disabled={idx === 3 || slideSaving}
                      className="px-3 py-1.5 text-[10px] font-black text-muted bg-white/10 hover:bg-white/20 border border-white/20 rounded-lg disabled:opacity-50 transition-all whitespace-nowrap shrink-0"
                    >
                      Down
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* APPLICATION REVIEW MODAL */}
      {reviewModalOrg && (
        <>
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setReviewModalOrg(null);
            }}
          >
            <div className="absolute inset-0 bg-emerald-950/40 backdrop-blur-sm" />

            <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto glass-panel rounded-3xl shadow-2xl">
              {/* Modal Header */}
              <div className="sticky top-0 bg-stone-950/90 backdrop-blur-md border-b border-white/20 p-5 flex items-start justify-between gap-4 rounded-t-3xl">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-amber-600 flex items-center justify-center text-white shadow-md">
                    <Building2 className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-primary">
                      {reviewModalOrg.orgInfo?.organizationName || reviewModalOrg.name}
                    </h3>
                    <span className="px-2 py-0.5 rounded-lg text-[10px] font-black uppercase bg-amber-900/20 text-amber-200 border border-amber-500/40">
                      {reviewModalOrg.orgInfo?.organizationType || "Organization"}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setReviewModalOrg(null);
                    setRejectionReason("");
                  }}
                  className="p-1.5 rounded-xl hover:bg-white/10 text-muted hover:text-primary transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Modal Body: two columns */}
              <div className="p-5 space-y-6">
                {/* Left: Organization Info + KYC details */}
                <div className="space-y-5">
                  <div className="space-y-3">
                    <h4 className="text-[11px] font-black text-muted uppercase tracking-wider flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5" />
                      {t("pages.adminPanel.orgInfo")}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="p-3 bg-white/10 rounded-xl border border-white/20 border-t border-white/25">
                        <div className="text-[10px] font-black text-muted uppercase mb-1">{t("pages.adminPanel.name")}</div>
                        <div className="text-xs font-bold text-primary line-clamp-2">
                          {reviewModalOrg.orgInfo?.organizationName || "—"}
                        </div>
                      </div>
                      <div className="p-3 bg-white/10 rounded-xl border border-white/20 border-t border-white/25">
                        <div className="text-[10px] font-black text-muted uppercase mb-1">{t("pages.adminPanel.type")}</div>
                        <div className="text-xs font-bold text-primary">
                          {reviewModalOrg.orgInfo?.organizationType || "—"}
                        </div>
                      </div>
                      <div className="p-3 bg-white/10 rounded-xl border border-white/20 border-t border-white/25">
                        <div className="text-[10px] font-black text-muted uppercase mb-1">{t("pages.adminPanel.operatingLevel")}</div>
                        <div className="text-xs font-bold text-primary">
                          {reviewModalOrg.orgInfo?.operatingLevel || "—"}
                        </div>
                      </div>
                      <div className="p-3 bg-white/10 rounded-xl border border-white/20 border-t border-white/25">
                        <div className="text-[10px] font-black text-muted uppercase mb-1">{t("pages.adminPanel.township")}</div>
                        <div className="text-xs font-bold text-primary">
                          {reviewModalOrg.orgInfo?.township || "—"}
                        </div>
                      </div>
                      <div className="p-3 bg-white/10 rounded-xl border border-white/20 border-t border-white/25">
                        <div className="text-[10px] font-black text-muted uppercase mb-1">{t("pages.adminPanel.officialEmail")}</div>
                        <div className="text-xs font-bold text-primary break-all">
                          {reviewModalOrg.orgInfo?.officialEmail || reviewModalOrg.email || "—"}
                        </div>
                      </div>
                      {reviewModalOrg.orgInfo?.websiteOrSocialUrl && (
                        <div className="p-3 bg-white/10 rounded-xl border border-white/20 border-t border-white/25">
                          <div className="text-[10px] font-black text-muted uppercase mb-1">{t("pages.adminPanel.websiteSocial")}</div>
                          <a
                            href={reviewModalOrg.orgInfo.websiteOrSocialUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-bold text-emerald-300 group-hover:underline break-all flex items-center gap-1.5"
                          >
                            {reviewModalOrg.orgInfo.websiteOrSocialUrl}
                            <ExternalLink className="w-3 h-3 text-emerald-400 shrink-0" />
                          </a>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h4 className="text-[11px] font-black text-muted uppercase tracking-wider flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5" />
                      {t("pages.adminPanel.representativeKyc")}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="p-3 bg-white/10 rounded-xl border border-white/20 border-t border-white/25">
                        <div className="text-[10px] font-black text-muted uppercase mb-1">{t("pages.adminPanel.name")}</div>
                        <div className="text-xs font-bold text-primary">
                          {reviewModalOrg.orgInfo?.representativeName || reviewModalOrg.name || "—"}
                        </div>
                      </div>
                      <div className="p-3 bg-white/10 rounded-xl border border-white/20 border-t border-white/25">
                        <div className="text-[10px] font-black text-muted uppercase mb-1">{t("pages.adminPanel.phone")}</div>
                        <div className="text-xs font-bold text-primary break-all">
                          {reviewModalOrg.orgInfo?.phoneNumber || "—"}
                        </div>
                      </div>
                      <div className="p-3 bg-white/10 rounded-xl border border-white/20 border-t border-white/25">
                        <div className="text-[10px] font-black text-muted uppercase mb-1">{t("pages.adminPanel.nrcNumber")}</div>
                        <div className="text-xs font-bold text-primary break-all font-mono">
                          {reviewModalOrg.orgInfo?.nrcNumber || "—"}
                        </div>
                      </div>
                      <div className="p-3 bg-white/10 rounded-xl border border-white/20 border-t border-white/25">
                        <div className="text-[10px] font-black text-muted uppercase mb-1">{t("pages.adminPanel.residentialAddress")}</div>
                        <div className="text-xs font-bold text-primary leading-relaxed">
                          {reviewModalOrg.orgInfo?.residentialAddress || "—"}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h4 className="text-[11px] font-black text-muted uppercase tracking-wider flex items-center gap-1.5">
                      <CalendarDays className="w-3.5 h-3.5" />
                      {t("pages.adminPanel.applicationMeta")}
                    </h4>
                    <div className="p-3 bg-white/10 rounded-xl border border-white/20 border-t border-white/25">
                      <div className="text-[10px] font-black text-muted uppercase mb-1">{t("pages.adminPanel.submittedOn")}</div>
                      <div className="text-xs font-bold text-primary">
                        {new Date(reviewModalOrg.createdAt).toLocaleDateString()} at{" "}
                        {new Date(reviewModalOrg.createdAt).toLocaleTimeString()}
                      </div>
                    </div>
                  </div>

                  {/* Rejection Reason input (shown when rejecting) */}
                  <div className="space-y-2">
                    <h4 className="text-[11px] font-black text-muted uppercase tracking-wider">
                      {t("pages.adminPanel.rejectionReason")}
                    </h4>
                    <textarea
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder="Enter a reason for rejection..."
                      rows={2}
                      className="w-full px-3.5 py-2.5 text-xs glass-input rounded-xl focus:bg-white/10 focus:outline-hidden font-medium text-primary shadow-2xs resize-none"
                    />
                  </div>
                </div>

                {/* Right: Document thumbnails */}
                <div className="space-y-5">
                  <h4 className="text-[11px] font-black text-muted uppercase tracking-wider flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5" />
                    {t("pages.adminPanel.documents")}
                  </h4>
                  <div className="grid grid-cols-1 gap-3">
                    {[
                    ].map((doc) => {
                      const resolved = docUrls[doc.key] || doc.url;
                      const err = docErrors[doc.key];
                      return (
                        <div
                          key={doc.key}
                          className="relative group cursor-pointer rounded-xl border border-white/20 border-t border-white/25 overflow-hidden hover:border-emerald-400/50 transition-colors"
                          onClick={() => {
                            if (resolved && !err) setLightboxSrc(resolved);
                          }}
                        >
                          {doc.url ? (
                            <>
                              <div className="relative h-32">
                                {err ? (
                                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-rose-900/20 border border-rose-500/30 rounded-lg p-2">
                                    <AlertTriangle className="w-6 h-6 text-rose-400 mb-1" />
                                    <span className="text-[9px] text-rose-200 text-center font-mono leading-tight">
                                      {err.status} {err.path}
                                    </span>
                                  </div>
                                ) : /\.pdf$/i.test(resolved) ? (
                                  <div className="absolute inset-0 flex items-center justify-center bg-white/10">
                                    <File className="w-10 h-10 text-emerald-400" />
                                  </div>
                                ) : (
                                  <img
                                    src={resolved}
                                    alt={doc.label}
                                    className="absolute inset-0 w-full h-full object-cover"
                                    onError={(e) => {
                                      e.currentTarget.src = "";
                                    }}
                                  />
                                )}
                              </div>
                              <div className="px-3 py-2 bg-white/5 border-b border-white/10 flex items-center justify-between">
                                <span className="text-xs font-bold text-primary">{doc.label}</span>
                                {err ? (
                                  <span className="text-[9px] text-rose-400 font-bold">error</span>
                                ) : (
                                  <span className="text-[10px] text-muted font-medium">{t("pages.adminPanel.clickToZoom")}</span>
                                )}
                              </div>
                            </>
                          ) : (
                            <div className="h-32 flex items-center justify-center border-2 border-dashed border-white/20 rounded-xl bg-white/5">
                              <Image className="w-6 h-6 text-muted" />
                              <span className="text-[10px] text-muted font-medium mt-1">{t("pages.adminPanel.notProvided")}</span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Modal Footer: Approve / Reject Actions */}
              <div className="sticky bottom-0 bg-stone-950/90 backdrop-blur-md border-t border-white/20 p-5 flex items-center justify-end gap-3 rounded-b-3xl">
                <button
                  onClick={() => {
                    setReviewModalOrg(null);
                    setRejectionReason("");
                  }}
                  className="px-4 py-2 btn-pill text-muted rounded-xl text-xs font-black transition-all hover:bg-white/10"
                >
                  {t("pages.adminPanel.cancel")}
                </button>

                <button
                  id="btn-reject-from-modal"
                  onClick={() => handleOrgStatus(reviewModalOrg.id, "rejected", rejectionReason)}
                  disabled={actionLoadingId === reviewModalOrg.id}
                  className="px-4 py-2 bg-rose-900/20 hover:bg-rose-900/30 text-rose-200 border border-rose-500/40 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all shadow-2xs disabled:opacity-50"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>{t("pages.adminPanel.rejectApplication")}</span>
                </button>

                <button
                  id="btn-approve-from-modal"
                  onClick={() => handleOrgStatus(reviewModalOrg.id, "approved")}
                  disabled={actionLoadingId === reviewModalOrg.id}
                  className="px-5 py-2 btn-forest text-white rounded-xl text-xs font-black shadow-md shadow-emerald-600/20 flex items-center gap-1.5 border border-forest/40 transition-all active:scale-98 disabled:opacity-50"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{t("pages.adminPanel.approveApplication")}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Lightbox */}
          {lightboxSrc && (
            <div
              className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm"
              onClick={(e) => {
                if (e.target === e.currentTarget) setLightboxSrc(null);
              }}
            >
              <button
                onClick={() => setLightboxSrc(null)}
                className="absolute top-4 right-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
              {/\.pdf$/i.test(lightboxSrc) ? (
                <div className="relative max-w-4xl max-h-[80vh] flex flex-col items-center gap-2">
                  <embed
                    src={lightboxSrc}
                    type="application/pdf"
                    className="w-full h-[80vh] rounded-xl border border-white/20"
                  />
                  <span className="text-xs text-muted font-medium">PDF — recommendation letter</span>
                </div>
              ) : (
                <img
                  src={lightboxSrc}
                  alt="KYC document zoom"
                  className="max-w-4xl max-h-[80vh] rounded-xl border border-white/20 shadow-2xl object-contain"
                />
              )}
            </div>
          )}
        </>
      )}

      {/* EDIT EVENT MODAL */}
      {editModalEvent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setEditModalEvent(null);
              if (editPreviewUrl) URL.revokeObjectURL(editPreviewUrl);
            }
          }}
        >
          <div className="absolute inset-0 bg-emerald-950/40 backdrop-blur-sm" />

          <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto glass-panel rounded-3xl shadow-2xl">
            {/* Modal Header */}
            <div className="sticky top-0 bg-stone-950/90 backdrop-blur-md border-b border-white/20 p-5 flex items-start justify-between gap-4 rounded-t-3xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-emerald-600 flex items-center justify-center text-white shadow-md">
                  <Edit className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-primary">Edit Event</h3>
                  <span className="text-[11px] text-muted font-medium">{editModalEvent.title}</span>
                </div>
              </div>
              <button
                onClick={() => {
                  setEditModalEvent(null);
                  if (editPreviewUrl) URL.revokeObjectURL(editPreviewUrl);
                }}
                className="p-1.5 rounded-xl hover:bg-white/10 text-muted hover:text-primary transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-5">
              {/* Success/Error Messages */}
              {editSuccessMsg && (
                <div className="p-3 bg-emerald-900/20 backdrop-blur-md border border-emerald-500/40 text-emerald-200 rounded-2xl text-xs font-semibold flex items-center gap-2 animate-in fade-in duration-150 shadow-xs">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{editSuccessMsg}</span>
                </div>
              )}

              {editErrorMsg && (
                <div className="p-3 bg-rose-900/20 backdrop-blur-md border border-rose-500/40 text-rose-200 rounded-2xl text-xs font-semibold flex items-center gap-2 animate-in fade-in duration-150 shadow-xs">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{editErrorMsg}</span>
                </div>
              )}

              {/* Event Image / Banner Section */}
              <div className="space-y-3">
                <h4 className="text-[11px] font-black text-muted uppercase tracking-wider flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5" />
                  Event Image / Banner
                </h4>

                {/* Current Image Preview */}
                {editForm.coverImage && !editSelectedFile ? (
                  <div className="relative rounded-xl overflow-hidden border-2 border-emerald-500/40 h-48">
                    <img src={editForm.coverImage} alt="Event cover" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => {
                        setEditForm({ ...editForm, coverImage: "" });
                      }}
                      className="absolute top-2 right-2 p-1.5 bg-white/10 hover:bg-stone-950/90 rounded-full shadow-sm transition-colors"
                    >
                      <X className="w-4 h-4 text-muted" />
                    </button>
                    <div className="absolute bottom-2 left-2 px-2 py-1 bg-white/10 rounded-lg text-[10px] font-black text-muted shadow-sm">
                      Current Cover Image
                    </div>
                  </div>
                ) : (
                  <div className="h-32 rounded-xl border-2 border-dashed border-white/20 bg-white/10/50 flex flex-col items-center justify-center gap-2">
                    <Image className="w-8 h-8 text-muted" />
                    <span className="text-xs text-muted font-medium">No image set</span>
                  </div>
                )}

                {/* New Image Preview */}
                {editPreviewUrl && (
                  <div className="relative rounded-xl overflow-hidden border-2 border-emerald-500/40 h-48">
                    <img src={editPreviewUrl} alt="New preview" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => {
                        URL.revokeObjectURL(editPreviewUrl);
                        setEditPreviewUrl(null);
                        setEditSelectedFile(null);
                      }}
                      className="absolute top-2 right-2 p-1.5 bg-white/10 hover:bg-stone-950/90 rounded-full shadow-sm transition-colors"
                    >
                      <X className="w-4 h-4 text-muted" />
                    </button>
                    <div className="absolute bottom-2 left-2 px-2 py-1 bg-emerald-950/90 rounded-lg text-[10px] font-black text-white shadow-sm">
                      New Image Selected
                    </div>
                  </div>
                )}

                {/* Upload Button */}
                <div className="flex items-center gap-2">
                  <label className="flex-1">
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => {
                        const file = e.target.files && e.target.files[0];
                        if (file) {
                          if (editPreviewUrl) URL.revokeObjectURL(editPreviewUrl);
                          setEditSelectedFile(file);
                          setEditPreviewUrl(URL.createObjectURL(file));
                        }
                      }}
                      className="hidden"
                    />
                    <div className="flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-900/20 hover:bg-emerald-950/25 border border-emerald-500/40 rounded-xl text-xs font-black text-emerald-200 cursor-pointer transition-colors">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{editForm.coverImage ? 'Update Image' : 'Add Image'}</span>
                    </div>
                  </label>
                </div>
              </div>

              {/* Title */}
              <div className="space-y-2">
                <h4 className="text-[11px] font-black text-muted uppercase tracking-wider">Title</h4>
                <input
                  type="text"
                  value={editForm.title || ""}
                  onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs glass-input rounded-xl focus:bg-white/10 focus:outline-hidden font-medium text-primary shadow-2xs"
                />
              </div>

              {/* Description */}
              <div className="space-y-2">
                <h4 className="text-[11px] font-black text-muted uppercase tracking-wider">Description</h4>
                <textarea
                  value={editForm.description || ""}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  rows={3}
                  className="w-full px-3.5 py-2.5 text-xs glass-input rounded-xl focus:bg-white/10 focus:outline-hidden font-medium text-primary shadow-2xs resize-none"
                />
              </div>

              {/* Date & Quota */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-2">
                  <h4 className="text-[11px] font-black text-muted uppercase tracking-wider">Target Date</h4>
                  <input
                    type="datetime-local"
                    value={editForm.targetDate || ""}
                    onChange={(e) => setEditForm({ ...editForm, targetDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs glass-input rounded-xl focus:bg-white/10 focus:outline-hidden font-medium text-primary shadow-2xs"
                  />
                </div>
                <div className="space-y-2">
                  <h4 className="text-[11px] font-black text-muted uppercase tracking-wider">Quota</h4>
                  <input
                    type="number"
                    min="1"
                    value={editForm.quota || ""}
                    onChange={(e) => setEditForm({ ...editForm, quota: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs glass-input rounded-xl focus:bg-white/10 focus:outline-hidden font-medium text-primary shadow-2xs"
                  />
                </div>
              </div>

              {/* Tags & Metric Type */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-2">
                  <h4 className="text-[11px] font-black text-muted uppercase tracking-wider">Tags</h4>
                  <input
                    type="text"
                    value={editForm.tags || ""}
                    onChange={(e) => setEditForm({ ...editForm, tags: e.target.value })}
                    placeholder="e.g. tree-planting, cleanup"
                    className="w-full px-3.5 py-2.5 text-xs glass-input rounded-xl focus:bg-white/10 focus:outline-hidden font-medium text-primary shadow-2xs"
                  />
                </div>
                <div className="space-y-2">
                  <h4 className="text-[11px] font-black text-muted uppercase tracking-wider">Metric Type</h4>
                  <select
                    value={editForm.metricType || "hours"}
                    onChange={(e) => setEditForm({ ...editForm, metricType: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs glass-input rounded-xl focus:bg-white/10 focus:outline-hidden font-medium text-primary shadow-2xs"
                  >
                    <option value="hours">Hours</option>
                    <option value="items">Items</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="sticky bottom-0 bg-white/10 backdrop-blur-md border-t border-white/20 p-5 flex items-center justify-end gap-3 rounded-b-3xl">
              <button
                onClick={() => {
                  setEditModalEvent(null);
                  if (editPreviewUrl) URL.revokeObjectURL(editPreviewUrl);
                }}
                className="px-4 py-2 glass-pill text-muted hover:bg-white/10 rounded-xl text-xs font-black transition-all"
              >
                Cancel
              </button>

              <button
                id="btn-save-edit-event"
                onClick={handleUpdateEvent}
                disabled={editLoading}
                className="px-5 py-2 btn-forest text-white rounded-xl text-xs font-black shadow-md shadow-emerald-600/20 flex items-center gap-1.5 border border-forest/40 transition-all active:scale-98 disabled:opacity-50"
              >
                {editLoading ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Save Changes</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* POST MODAL (Create / Edit) */}
      {editModalPost !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) closePostModal();
          }}
        >
          <div className="absolute inset-0 bg-emerald-950/40 backdrop-blur-sm" />

          <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto glass-panel rounded-3xl shadow-2xl">
            {/* Modal Header */}
            <div className="sticky top-0 bg-white/10 backdrop-blur-md border-b border-white/20 p-5 flex items-start justify-between gap-4 rounded-t-3xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-emerald-600 flex items-center justify-center text-white shadow-md">
                  {editModalPost?.id ? (
                    <Edit className="w-4.5 h-4.5" />
                  ) : (
                    <PlusCircle className="w-4.5 h-4.5" />
                  )}
                </div>
                <div>
                  <h3 className="text-base font-black text-primary">
                    {editModalPost?.id ? "Edit Post" : "Create New Post"}
                  </h3>
                  <span className="text-[11px] text-muted font-medium">
                    {editModalPost?.id ? "Modify post content and images" : "Share an update with the community"}
                  </span>
                </div>
              </div>
              <button
                onClick={closePostModal}
                className="p-1.5 rounded-xl hover:bg-white/10 text-muted hover:text-muted transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-5">
              {/* Success/Error Messages */}
              {postSuccessMsg && (
                <div className="p-3 bg-emerald-900/20 backdrop-blur-md border border-emerald-500/40 text-emerald-200 rounded-2xl text-xs font-semibold flex items-center gap-2 animate-in fade-in duration-150 shadow-xs">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{postSuccessMsg}</span>
                </div>
              )}

              {postErrorMsg && (
                <div className="p-3 bg-rose-900/20 backdrop-blur-md border border-rose-500/40 text-rose-200 rounded-2xl text-xs font-semibold flex items-center gap-2 animate-in fade-in duration-150 shadow-xs">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{postErrorMsg}</span>
                </div>
              )}

              {/* Caption */}
              <div className="space-y-2">
                <label className="text-[11px] font-black text-muted uppercase tracking-wider flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5" />
                  Caption *
                </label>
                <textarea
                  id="input-post-caption"
                  rows={4}
                  value={postForm.caption}
                  onChange={(e) => setPostForm({ ...postForm, caption: e.target.value })}
                  placeholder="What's happening in your eco-action?"
                  className="w-full p-3 text-xs glass-input rounded-xl focus:outline-hidden leading-relaxed font-medium text-primary resize-none"
                />
              </div>

              {/* Existing Photos (Edit Mode) */}
              {editModalPost?.id && postForm.photosUrls && (
                <div className="space-y-2">
                  <label className="text-[11px] font-black text-muted uppercase tracking-wider flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5" />
                    Current Images
                  </label>
                  <div className="flex gap-2 overflow-x-auto py-0.5">
                    {postForm.photosUrls.split("\n").filter(Boolean).map((url, i) => (
                      <div key={i} className="relative shrink-0">
                        <img src={url} alt={`img-${i}`} className="w-16 h-16 rounded-xl object-cover border border-white shadow-2xs" />
                        <button
                          type="button"
                          onClick={() => {
                            const urls = postForm.photosUrls.split("\n").filter(Boolean);
                            urls.splice(i, 1);
                            setPostForm({ ...postForm, photosUrls: urls.join("\n") });
                          }}
                          className="absolute -top-1.5 -right-1.5 p-0.5 bg-stone-950/90 rounded-full shadow-sm hover:bg-rose-50 transition-colors"
                        >
                          <X className="w-3 h-3 text-rose-500" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* New Image Previews */}
              {postPreviewUrls.length > 0 && (
                <div className="space-y-2">
                  <label className="text-[11px] font-black text-emerald-600 uppercase tracking-wider flex items-center gap-1.5">
                    <Image className="w-3.5 h-3.5" />
                    New Images
                  </label>
                  <div className="flex gap-2 overflow-x-auto py-0.5">
                    {postPreviewUrls.map((url, i) => (
                      <div key={i} className="relative shrink-0">
                        <img src={url} alt={`preview-${i}`} className="w-16 h-16 rounded-xl object-cover border-2 border-emerald-500/40 shadow-2xs" />
                        <button
                          type="button"
                          onClick={() => {
                            URL.revokeObjectURL(url);
                            setPostPreviewUrls((prev) => prev.filter((_, j) => j !== i));
                            setPostSelectedFiles((prev) => prev.filter((_, j) => j !== i));
                          }}
                          className="absolute -top-1.5 -right-1.5 p-0.5 bg-stone-950/90 rounded-full shadow-sm hover:bg-rose-50 transition-colors"
                        >
                          <X className="w-3 h-3 text-rose-500" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Image Upload */}
              <div className="space-y-2">
                <label className="text-[11px] font-black text-muted uppercase tracking-wider flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5" />
                  Add Images (Optional)
                </label>
                <label className="cursor-pointer flex items-center justify-center gap-2 px-4 py-3 bg-emerald-900/20 hover:bg-emerald-950/25 border border-emerald-500/40 rounded-xl text-xs font-black text-emerald-200 transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Choose Images (≤4 total)</span>
                  <input
                    type="file"
                    multiple
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => {
                      const files = Array.from(e.target.files || []).slice(0, 4 - postSelectedFiles.length);
                      if (files.length > 0) {
                        const newUrls = files.map((f) => URL.createObjectURL(f));
                        setPostPreviewUrls((prev) => [...prev, ...newUrls]);
                        setPostSelectedFiles((prev) => [...prev, ...files]);
                      }
                    }}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Image URL Input */}
              <div className="space-y-2">
                <label className="text-[11px] font-black text-muted uppercase tracking-wider flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5" />
                  Or Paste Image URLs (one per line)
                </label>
                <textarea
                  rows={2}
                  value={postForm.photosUrls}
                  onChange={(e) => setPostForm({ ...postForm, photosUrls: e.target.value })}
                  placeholder="https://example.com/photo1.jpg&#10;https://example.com/photo2.jpg"
                  className="w-full p-3 text-xs glass-input rounded-xl focus:outline-hidden leading-relaxed font-medium text-primary resize-none font-mono"
                />
              </div>
            </div>

            {/* Modal Footer */}
            <div className="sticky bottom-0 bg-white/10 backdrop-blur-md border-t border-white/20 p-5 flex items-center justify-end gap-3 rounded-b-3xl">
              <button
                onClick={closePostModal}
                className="px-4 py-2 glass-pill text-muted hover:bg-white/10 rounded-xl text-xs font-black transition-all"
              >
                Cancel
              </button>

              <button
                id="btn-save-post"
                onClick={handleSavePost}
                disabled={postLoading || !postForm.caption.trim()}
                className="px-5 py-2 btn-forest text-white rounded-xl text-xs font-black shadow-md shadow-emerald-600/20 flex items-center gap-1.5 border border-forest/40 transition-all active:scale-98 disabled:opacity-50"
              >
                {postLoading ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{editModalPost?.id ? "Save Changes" : "Create Post"}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Modal */}
      <ConfirmModal
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={confirmConfig.onConfirm}
        title={confirmConfig.title}
        message={confirmConfig.message}
        confirmText={t("pages.confirmModal.confirm")}
        cancelText={t("pages.confirmModal.cancel")}
        variant={confirmConfig.variant}
      />
    </div>
  );
}
