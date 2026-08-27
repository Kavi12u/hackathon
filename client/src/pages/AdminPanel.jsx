import { useNavigate } from "react-router-dom";
import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import api, { uploadFiles } from "../lib/api";
import { useAuth } from "../context/AuthContext";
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
  Sparkles,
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
} from "lucide-react";

export default function AdminPanel() {
  const { t } = useTranslation();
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

  const fetchData = async () => {
    if (!isAuthenticated || !isAdmin) return;
    setLoading(true);
    setErrorNotice("");
    try {
      const [pendingRes, usersRes, eventsRes, postsRes, statsRes] = await Promise.all([
        api.get("/admin/orgs/pending"),
        api.get("/admin/users"),
        api.get("/events"),
        api.get("/posts"),
        api.get("/admin/stats"),
      ]);

      setPendingOrgs(pendingRes.data.pendingOrgs || []);
      setUsersList(usersRes.data.users || []);
      setEventsList(eventsRes.data.events || []);
      setPostsList(postsRes.data.posts || []);
      setStats(statsRes.data || {});
    } catch (err) {
      console.error("Failed to load admin data:", err);
      setErrorNotice("Failed to load admin management tables.");
    } finally {
      setLoading(false);
    }
  };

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
    if (!window.confirm(`Are you sure you want to permanently delete event "${title}"?`)) return;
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
  };

  // Handle Delete Post
  const handleDeletePost = async (postId) => {
    if (!window.confirm("Are you sure you want to permanently delete this post?")) return;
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
        <h2 className="text-base font-black text-slate-900">Admin Privileges Required</h2>
        <p className="text-xs text-slate-500 leading-relaxed font-medium">
          This portal is restricted to authorized platform administrators.
        </p>
        <button
          onClick={() => onNavigate("/login")}
          className="w-full py-2.5 bg-gradient-to-r from-slate-900 to-slate-800 hover:from-emerald-700 hover:to-teal-700 text-white font-black text-xs rounded-xl transition-all shadow-md"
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
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-emerald-600" />
            <span>{t("pages.adminPanel.title")}</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5 font-medium">
            {t("pages.adminPanel.subtitle")}
          </p>
        </div>

        {/* Quick Refresh */}
        <button
          onClick={fetchData}
          className="px-4 py-2 glass-pill text-slate-700 rounded-xl text-xs font-black transition-all hover:bg-white/90 shadow-2xs"
        >
          Refresh Tables
        </button>
      </div>

      {/* Overview Metrics Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="glass-panel p-4 rounded-2xl text-center shadow-md">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-800 flex items-center justify-center mx-auto mb-2 shadow-2xs">
            <Users className="w-4.5 h-4.5" />
          </div>
          <div className="text-2xl font-black text-slate-900">{stats.totalUsers}</div>
          <div className="text-[10px] font-black text-slate-500 uppercase tracking-wide mt-0.5">Total Users</div>
        </div>

        <div className="glass-panel p-4 rounded-2xl text-center shadow-md">
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-800 flex items-center justify-center mx-auto mb-2 shadow-2xs">
            <Building2 className="w-4.5 h-4.5" />
          </div>
          <div className="text-2xl font-black text-slate-900">{stats.pendingOrgs}</div>
          <div className="text-[10px] font-black text-slate-500 uppercase tracking-wide mt-0.5">Pending Orgs</div>
        </div>

        <div className="glass-panel p-4 rounded-2xl text-center shadow-md">
          <div className="w-9 h-9 rounded-xl bg-indigo-500/15 text-indigo-800 flex items-center justify-center mx-auto mb-2 shadow-2xs">
            <Calendar className="w-4.5 h-4.5" />
          </div>
          <div className="text-2xl font-black text-slate-900">{stats.totalEvents}</div>
          <div className="text-[10px] font-black text-slate-500 uppercase tracking-wide mt-0.5">Total Events</div>
        </div>

        <div className="glass-panel p-4 rounded-2xl text-center shadow-md">
          <div className="w-9 h-9 rounded-xl bg-rose-500/15 text-rose-800 flex items-center justify-center mx-auto mb-2 shadow-2xs">
            <Flame className="w-4.5 h-4.5" />
          </div>
          <div className="text-2xl font-black text-slate-900">{stats.totalPosts}</div>
          <div className="text-[10px] font-black text-slate-500 uppercase tracking-wide mt-0.5">Total Posts</div>
        </div>
      </div>

      {/* Notices */}
      {successNotice && (
        <div className="p-3.5 bg-emerald-500/15 backdrop-blur-md border border-emerald-500/30 text-emerald-950 rounded-2xl text-xs font-semibold flex items-center justify-between animate-in fade-in duration-150 shadow-xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successNotice}</span>
          </div>
          <button onClick={() => setSuccessNotice("")} className="text-emerald-800 text-xs font-black">
            ✕
          </button>
        </div>
      )}

      {errorNotice && (
        <div className="p-3.5 bg-rose-500/15 backdrop-blur-md border border-rose-500/30 text-rose-950 rounded-2xl text-xs font-semibold flex items-center justify-between animate-in fade-in duration-150 shadow-xs">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorNotice}</span>
          </div>
          <button onClick={() => setErrorNotice("")} className="text-rose-800 text-xs font-black">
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
              ? "bg-white text-slate-900 shadow-md border border-white/80"
              : "text-slate-600 hover:text-slate-900 hover:bg-white/40"
          }`}
        >
          <Building2 className="w-4 h-4 text-amber-600" />
          <span>Pending Org Approvals</span>
          {pendingOrgs.length > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500/20 text-amber-950 border border-amber-500/30">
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
              ? "bg-white text-slate-900 shadow-md border border-white/80"
              : "text-slate-600 hover:text-slate-900 hover:bg-white/40"
          }`}
        >
          <Users className="w-4 h-4 text-emerald-600" />
          <span>Users & Accounts</span>
          <span className="text-slate-400 font-semibold">({usersList.length})</span>
        </button>

        {/* Tab 3: Moderate Events */}
        <button
          id="admin-tab-events"
          onClick={() => setActiveTab("events")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all ${
            activeTab === "events"
              ? "bg-white text-slate-900 shadow-md border border-white/80"
              : "text-slate-600 hover:text-slate-900 hover:bg-white/40"
          }`}
        >
          <Calendar className="w-4 h-4 text-indigo-600" />
          <span>Moderate Events</span>
          <span className="text-slate-400 font-semibold">({eventsList.length})</span>
        </button>

        {/* Tab 4: Moderate Posts */}
        <button
          id="admin-tab-posts"
          onClick={() => setActiveTab("posts")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all ${
            activeTab === "posts"
              ? "bg-white text-slate-900 shadow-md border border-white/80"
              : "text-slate-600 hover:text-slate-900 hover:bg-white/40"
          }`}
        >
          <MessageSquare className="w-4 h-4 text-rose-600" />
          <span>Moderate Posts</span>
          <span className="text-slate-400 font-semibold">({postsList.length})</span>
        </button>
      </div>

      {/* SECTION 1: Pending Org Approvals */}
      {activeTab === "pending-orgs" && (
        <div className="glass-panel rounded-3xl shadow-2xl overflow-hidden">
          <div className="p-5 border-b border-white/60 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-black text-slate-900">
                Pending Organization Applications
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Review submitted organization credentials before granting permission to publish
                public events.
              </p>
            </div>
            <span className="text-xs font-black text-amber-950 bg-amber-500/15 px-3 py-1 rounded-xl border border-amber-500/30">
              {pendingOrgs.length} awaiting review
            </span>
          </div>

          {loading ? (
            <div className="p-10 text-center text-xs text-slate-500 font-bold">Loading applications...</div>
          ) : pendingOrgs.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
              <h3 className="text-xs font-black text-slate-800">All Organization Applications Reviewed</h3>
              <p className="text-[11px] text-slate-500 font-medium">
                There are no organizations currently awaiting admin review.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/50">
              {pendingOrgs.map((org) => (
                <div
                  key={org.id}
                  className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-white/50 transition-colors"
                >
                  <div className="space-y-1.5 max-w-2xl">
                    <div className="flex items-center gap-2.5">
                      <span className="text-sm font-black text-slate-900">
                        {org.orgInfo?.orgName || org.name}
                      </span>
                      <span className="px-2 py-0.5 rounded-lg text-[10px] font-black uppercase bg-amber-500/20 text-amber-950 border border-amber-500/30">
                        {org.orgInfo?.orgType || "NGO"}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed font-medium">
                      {org.orgInfo?.description || "No description provided."}
                    </p>

                    <div className="flex items-center gap-3 text-[11px] text-slate-400 font-medium pt-0.5">
                      <span>Primary Contact: {org.name}</span>
                      <span>•</span>
                      <span>Email: {org.email}</span>
                      <span>•</span>
                      <span>Applied: {new Date(org.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>

                  {/* Actions: Review Details */}
                  <div className="flex items-center gap-2.5 shrink-0">
                    <button
                      id={`btn-review-org-${org.id}`}
                      onClick={() => setReviewModalOrg(org)}
                      className="px-4 py-2 bg-gradient-to-r from-slate-800 to-slate-700 hover:from-slate-900 hover:to-slate-800 text-white rounded-xl text-xs font-black flex items-center gap-1.5 shadow-md shadow-slate-800/20 transition-all active:scale-98"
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
          <div className="p-5 border-b border-white/60 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-black text-slate-900">User Account Directory</h2>
              <p className="text-xs text-slate-500 font-medium">
                Manage roles, active accounts, and enforce moderation suspensions.
              </p>
            </div>
            <span className="text-xs font-black text-slate-500">{usersList.length} users</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-white/40 text-slate-600 uppercase tracking-wider font-black border-b border-white/60">
                <tr>
                  <th className="py-3 px-5">User</th>
                  <th className="py-3 px-4">Role Badge</th>
                  <th className="py-3 px-4">Org Status</th>
                  <th className="py-3 px-4">Account Status</th>
                  <th className="py-3 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/50 font-medium text-slate-700">
                {usersList.map((u) => {
                  const isSuspended = !!u.suspended;

                  return (
                    <tr key={u.id} className="hover:bg-white/60 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <img
                            src={
                              u.avatar ||
                              "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100"
                            }
                            alt={u.name}
                            className="w-8 h-8 rounded-full object-cover border border-white/80 shadow-2xs"
                          />
                          <div>
                            <div className="font-black text-slate-900 text-xs sm:text-sm">{u.name}</div>
                            <span className="text-[11px] text-slate-400 font-medium">{u.email}</span>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider ${
                            u.role === "admin"
                              ? "bg-purple-500/20 text-purple-950 border border-purple-500/30"
                              : u.role === "organization"
                              ? "bg-emerald-500/20 text-emerald-950 border border-emerald-500/30"
                              : "bg-slate-500/15 text-slate-900 border border-slate-400/30"
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap text-slate-500">
                        {u.orgInfo ? (
                          <span
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-black ${
                              u.orgInfo.approvalStatus === "approved"
                                ? "bg-emerald-500/20 text-emerald-950 border border-emerald-500/30"
                                : "bg-amber-500/20 text-amber-950 border border-amber-500/30"
                            }`}
                          >
                            {u.orgInfo.approvalStatus.toUpperCase()}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider ${
                            isSuspended
                              ? "bg-rose-500/20 text-rose-950 border border-rose-500/30"
                              : "bg-emerald-500/20 text-emerald-950 border border-emerald-500/30"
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
                                ? "bg-emerald-500/15 text-emerald-950 hover:bg-emerald-500/25 border border-emerald-500/30"
                                : "bg-rose-500/15 text-rose-950 hover:bg-rose-500/25 border border-rose-500/30"
                            }`}
                          >
                            {isSuspended ? "Unsuspend Account" : "Suspend User"}
                          </button>
                        ) : (
                          <span className="text-slate-400 text-xs font-semibold italic">Protected</span>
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
          <div className="p-5 border-b border-white/60 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-black text-slate-900">Moderate Published Eco Events</h2>
              <p className="text-xs text-slate-500 font-medium">
                Remove fraudulent, duplicate, or outdated community actions.
              </p>
            </div>
            <span className="text-xs font-black text-slate-500">{eventsList.length} events</span>
          </div>

          <div className="divide-y divide-white/50">
            {eventsList.map((evt) => (
              <div
                key={evt.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-white/50 transition-colors"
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
                    <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center border border-emerald-100 shrink-0">
                      <Image className="w-5 h-5 text-emerald-400" />
                    </div>
                  )}
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <h3 className="text-xs sm:text-sm font-black text-slate-900">{evt.title}</h3>
                      <span className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase bg-white/60 text-slate-700 border border-white/80">
                        {evt.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 line-clamp-1 font-medium">{evt.description}</p>
                    <div className="text-[11px] text-slate-400 flex items-center gap-2.5 font-medium">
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
                    className="px-3 py-1.5 glass-pill hover:bg-white/90 text-slate-700 rounded-xl text-xs font-black flex items-center gap-1.5 shadow-2xs"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>View</span>
                  </button>

                  <button
                    id={`btn-edit-event-${evt.id}`}
                    onClick={() => openEditModal(evt)}
                    className="px-3 py-1.5 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-950 border border-emerald-500/30 rounded-xl text-xs font-black flex items-center gap-1.5 transition-colors shadow-2xs"
                  >
                    <Edit className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>

                  <button
                    id={`btn-delete-event-${evt.id}`}
                    onClick={() => handleDeleteEvent(evt.id, evt.title)}
                    disabled={actionLoadingId === evt.id}
                    className="px-3 py-1.5 bg-rose-500/15 hover:bg-rose-500/25 text-rose-950 border border-rose-500/30 rounded-xl text-xs font-black flex items-center gap-1.5 transition-colors shadow-2xs"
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
          <div className="p-5 border-b border-white/60 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-black text-slate-900">Moderate Community Feed Posts</h2>
              <p className="text-xs text-slate-500 font-medium">
                Review and remove posts that violate community guidelines or contain inappropriate content.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-black text-slate-500">{postsList.length} posts</span>
              <button
                id="btn-create-post"
                onClick={openCreatePostModal}
                className="px-3.5 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 shadow-md shadow-emerald-600/20 border border-emerald-400/30 transition-all active:scale-98"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Create Post</span>
              </button>
            </div>
          </div>

          {loading ? (
            <div className="p-10 text-center text-xs text-slate-500 font-bold">Loading posts...</div>
          ) : postsList.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <MessageSquare className="w-10 h-10 text-slate-400 mx-auto" />
              <h3 className="text-xs font-black text-slate-800">No Posts to Moderate</h3>
              <p className="text-[11px] text-slate-500 font-medium">
                There are no community posts at this time.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/50">
              {postsList.map((post) => (
                <div
                  key={post.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 hover:bg-white/50 transition-colors"
                >
                  <div className="space-y-2 max-w-2xl">
                    <div className="flex items-center gap-3">
                      <img
                        src={
                          post.userAvatar ||
                          "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100"
                        }
                        alt={post.userName || "User"}
                        className="w-8 h-8 rounded-full object-cover border border-white/80 shadow-2xs"
                      />
                      <div>
                        <span className="text-xs font-black text-slate-900">{post.userName || "Unknown User"}</span>
                        <span className="text-[11px] text-slate-400 font-medium block">
                          {new Date(post.createdAt).toLocaleDateString()} at{" "}
                          {new Date(post.createdAt).toLocaleTimeString()}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-700 leading-relaxed font-medium line-clamp-3">
                      {post.caption}
                    </p>

                    {post.photos && post.photos.length > 0 && (
                      <div className="flex gap-2 overflow-x-auto py-0.5">
                        {post.photos.slice(0, 4).map((img, i) => (
                          <img
                            key={i}
                            src={img}
                            alt={`post-img-${i}`}
                            className="w-16 h-16 rounded-xl object-cover border border-white shadow-2xs"
                          />
                        ))}
                        {post.photos.length > 4 && (
                          <div className="w-16 h-16 rounded-xl bg-slate-200 flex items-center justify-center text-xs font-black text-slate-500 border border-white shadow-2xs">
                            +{post.photos.length - 4}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="flex items-center gap-3 text-[11px] text-slate-500 font-medium">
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
                      className="px-3 py-1.5 glass-pill hover:bg-white/90 text-slate-700 rounded-xl text-xs font-black flex items-center gap-1.5 shadow-2xs"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>View</span>
                    </button>

                    <button
                      id={`btn-edit-post-${post.id}`}
                      onClick={() => openEditPostModal(post)}
                      className="px-3 py-1.5 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-950 border border-emerald-500/30 rounded-xl text-xs font-black flex items-center gap-1.5 transition-colors shadow-2xs"
                    >
                      <Edit className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>

                    <button
                      id={`btn-delete-post-${post.id}`}
                      onClick={() => handleDeletePost(post.id)}
                      disabled={actionLoadingId === post.id}
                      className="px-3 py-1.5 bg-rose-500/15 hover:bg-rose-500/25 text-rose-950 border border-rose-500/30 rounded-xl text-xs font-black flex items-center gap-1.5 transition-colors shadow-2xs"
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

      {/* APPLICATION REVIEW MODAL */}
      {reviewModalOrg && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setReviewModalOrg(null);
          }}
        >
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" />

          <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto glass-panel rounded-3xl shadow-2xl">
            {/* Modal Header */}
            <div className="sticky top-0 bg-white/80 backdrop-blur-md border-b border-white/60 p-5 flex items-start justify-between gap-4 rounded-t-3xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-amber-600 flex items-center justify-center text-white shadow-md">
                  <Building2 className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    {reviewModalOrg.orgInfo?.orgName || reviewModalOrg.name}
                  </h3>
                  <span className="px-2 py-0.5 rounded-lg text-[10px] font-black uppercase bg-amber-500/20 text-amber-950 border border-amber-500/30">
                    {reviewModalOrg.orgInfo?.orgType || "Organization"}
                  </span>
                </div>
              </div>
              <button
                onClick={() => {
                  setReviewModalOrg(null);
                  setRejectionReason("");
                }}
                className="p-1.5 rounded-xl hover:bg-slate-200/60 text-slate-500 hover:text-slate-700 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-5">
              {/* Organization Details */}
              <div className="space-y-3">
                <h4 className="text-[11px] font-black text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5" />
                  Mission & Description
                </h4>
                <div className="p-4 bg-slate-50/80 rounded-2xl border border-slate-200/60">
                  <p className="text-xs text-slate-700 leading-relaxed font-medium">
                    {reviewModalOrg.orgInfo?.description || "No description provided."}
                  </p>
                </div>
              </div>

              {/* Contact Information */}
              <div className="space-y-3">
                <h4 className="text-[11px] font-black text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5" />
                  Representative Contact
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200/60">
                    <div className="text-[10px] font-black text-slate-400 uppercase mb-1">Name</div>
                    <div className="text-xs font-bold text-slate-900">
                      {reviewModalOrg.orgInfo?.contactName || reviewModalOrg.name || "—"}
                    </div>
                  </div>
                  <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200/60">
                    <div className="text-[10px] font-black text-slate-400 uppercase mb-1 flex items-center gap-1">
                      <Mail className="w-3 h-3" />
                      Email
                    </div>
                    <div className="text-xs font-bold text-slate-900">
                      {reviewModalOrg.orgInfo?.contactEmail || reviewModalOrg.email || "—"}
                    </div>
                  </div>
                </div>
              </div>

              {/* Verification / Website */}
              {reviewModalOrg.orgInfo?.website && (
                <div className="space-y-3">
                  <h4 className="text-[11px] font-black text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5" />
                    Proof / Verification Document
                  </h4>
                  <a
                    href={reviewModalOrg.orgInfo.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 p-3 bg-emerald-50/80 rounded-xl border border-emerald-200/60 hover:bg-emerald-100/80 transition-colors group"
                  >
                    <Globe className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="text-xs font-bold text-emerald-800 group-hover:underline break-all">
                      {reviewModalOrg.orgInfo.website}
                    </span>
                    <ExternalLink className="w-3 h-3 text-emerald-600 shrink-0 ml-auto" />
                  </a>
                </div>
              )}

              {/* Application Meta */}
              <div className="space-y-3">
                <h4 className="text-[11px] font-black text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                  <CalendarDays className="w-3.5 h-3.5" />
                  Application Details
                </h4>
                <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200/60">
                  <div className="text-[10px] font-black text-slate-400 uppercase mb-1">Submitted On</div>
                  <div className="text-xs font-bold text-slate-900">
                    {new Date(reviewModalOrg.createdAt).toLocaleDateString()} at{" "}
                    {new Date(reviewModalOrg.createdAt).toLocaleTimeString()}
                  </div>
                </div>
              </div>

              {/* Rejection Reason Textarea */}
              <div className="space-y-2">
                <h4 className="text-[11px] font-black text-slate-500 uppercase tracking-wider">
                  Rejection Reason{" "}
                  <span className="font-normal text-slate-400">(optional)</span>
                </h4>
                <textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Enter a reason for rejection if applicable..."
                  rows={2}
                  className="w-full px-3.5 py-2.5 text-xs glass-input rounded-xl focus:bg-white focus:outline-hidden font-medium text-slate-900 shadow-2xs resize-none"
                />
              </div>
            </div>

            {/* Modal Footer: Approve / Reject Actions */}
            <div className="sticky bottom-0 bg-white/80 backdrop-blur-md border-t border-white/60 p-5 flex items-center justify-end gap-3 rounded-b-3xl">
              <button
                onClick={() => {
                  setReviewModalOrg(null);
                  setRejectionReason("");
                }}
                className="px-4 py-2 glass-pill text-slate-700 hover:bg-slate-200/60 rounded-xl text-xs font-black transition-all"
              >
                Cancel
              </button>

              <button
                id="btn-reject-from-modal"
                onClick={() => handleOrgStatus(reviewModalOrg.id, "rejected", rejectionReason)}
                disabled={actionLoadingId === reviewModalOrg.id}
                className="px-4 py-2 bg-rose-500/15 hover:bg-rose-500/25 text-rose-950 border border-rose-500/30 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all shadow-2xs disabled:opacity-50"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Reject Application</span>
              </button>

              <button
                id="btn-approve-from-modal"
                onClick={() => handleOrgStatus(reviewModalOrg.id, "approved")}
                disabled={actionLoadingId === reviewModalOrg.id}
                className="px-5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 shadow-md shadow-emerald-600/20 transition-all active:scale-98 disabled:opacity-50"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Approve Application</span>
              </button>
            </div>
          </div>
        </div>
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
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" />

          <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto glass-panel rounded-3xl shadow-2xl">
            {/* Modal Header */}
            <div className="sticky top-0 bg-white/80 backdrop-blur-md border-b border-white/60 p-5 flex items-start justify-between gap-4 rounded-t-3xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-emerald-600 flex items-center justify-center text-white shadow-md">
                  <Edit className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">Edit Event</h3>
                  <span className="text-[11px] text-slate-500 font-medium">{editModalEvent.title}</span>
                </div>
              </div>
              <button
                onClick={() => {
                  setEditModalEvent(null);
                  if (editPreviewUrl) URL.revokeObjectURL(editPreviewUrl);
                }}
                className="p-1.5 rounded-xl hover:bg-slate-200/60 text-slate-500 hover:text-slate-700 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-5">
              {/* Success/Error Messages */}
              {editSuccessMsg && (
                <div className="p-3 bg-emerald-500/15 backdrop-blur-md border border-emerald-500/30 text-emerald-950 rounded-2xl text-xs font-semibold flex items-center gap-2 animate-in fade-in duration-150 shadow-xs">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{editSuccessMsg}</span>
                </div>
              )}

              {editErrorMsg && (
                <div className="p-3 bg-rose-500/15 backdrop-blur-md border border-rose-500/30 text-rose-950 rounded-2xl text-xs font-semibold flex items-center gap-2 animate-in fade-in duration-150 shadow-xs">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{editErrorMsg}</span>
                </div>
              )}

              {/* Event Image / Banner Section */}
              <div className="space-y-3">
                <h4 className="text-[11px] font-black text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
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
                      className="absolute top-2 right-2 p-1.5 bg-white/90 hover:bg-white rounded-full shadow-sm transition-colors"
                    >
                      <X className="w-4 h-4 text-slate-600" />
                    </button>
                    <div className="absolute bottom-2 left-2 px-2 py-1 bg-white/90 rounded-lg text-[10px] font-black text-slate-700 shadow-sm">
                      Current Cover Image
                    </div>
                  </div>
                ) : (
                  <div className="h-32 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/50 flex flex-col items-center justify-center gap-2">
                    <Image className="w-8 h-8 text-slate-300" />
                    <span className="text-xs text-slate-400 font-medium">No image set</span>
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
                      className="absolute top-2 right-2 p-1.5 bg-white/90 hover:bg-white rounded-full shadow-sm transition-colors"
                    >
                      <X className="w-4 h-4 text-slate-600" />
                    </button>
                    <div className="absolute bottom-2 left-2 px-2 py-1 bg-emerald-500/90 rounded-lg text-[10px] font-black text-white shadow-sm">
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
                    <div className="flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 rounded-xl text-xs font-black text-emerald-950 cursor-pointer transition-colors">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{editForm.coverImage ? 'Update Image' : 'Add Image'}</span>
                    </div>
                  </label>
                </div>
              </div>

              {/* Title */}
              <div className="space-y-2">
                <h4 className="text-[11px] font-black text-slate-500 uppercase tracking-wider">Title</h4>
                <input
                  type="text"
                  value={editForm.title || ""}
                  onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs glass-input rounded-xl focus:bg-white focus:outline-hidden font-medium text-slate-900 shadow-2xs"
                />
              </div>

              {/* Description */}
              <div className="space-y-2">
                <h4 className="text-[11px] font-black text-slate-500 uppercase tracking-wider">Description</h4>
                <textarea
                  value={editForm.description || ""}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  rows={3}
                  className="w-full px-3.5 py-2.5 text-xs glass-input rounded-xl focus:bg-white focus:outline-hidden font-medium text-slate-900 shadow-2xs resize-none"
                />
              </div>

              {/* Date & Quota */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-2">
                  <h4 className="text-[11px] font-black text-slate-500 uppercase tracking-wider">Target Date</h4>
                  <input
                    type="datetime-local"
                    value={editForm.targetDate || ""}
                    onChange={(e) => setEditForm({ ...editForm, targetDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs glass-input rounded-xl focus:bg-white focus:outline-hidden font-medium text-slate-900 shadow-2xs"
                  />
                </div>
                <div className="space-y-2">
                  <h4 className="text-[11px] font-black text-slate-500 uppercase tracking-wider">Quota</h4>
                  <input
                    type="number"
                    min="1"
                    value={editForm.quota || ""}
                    onChange={(e) => setEditForm({ ...editForm, quota: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs glass-input rounded-xl focus:bg-white focus:outline-hidden font-medium text-slate-900 shadow-2xs"
                  />
                </div>
              </div>

              {/* Tags & Metric Type */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-2">
                  <h4 className="text-[11px] font-black text-slate-500 uppercase tracking-wider">Tags</h4>
                  <input
                    type="text"
                    value={editForm.tags || ""}
                    onChange={(e) => setEditForm({ ...editForm, tags: e.target.value })}
                    placeholder="e.g. tree-planting, cleanup"
                    className="w-full px-3.5 py-2.5 text-xs glass-input rounded-xl focus:bg-white focus:outline-hidden font-medium text-slate-900 shadow-2xs"
                  />
                </div>
                <div className="space-y-2">
                  <h4 className="text-[11px] font-black text-slate-500 uppercase tracking-wider">Metric Type</h4>
                  <select
                    value={editForm.metricType || "hours"}
                    onChange={(e) => setEditForm({ ...editForm, metricType: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs glass-input rounded-xl focus:bg-white focus:outline-hidden font-medium text-slate-900 shadow-2xs"
                  >
                    <option value="hours">Hours</option>
                    <option value="items">Items</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="sticky bottom-0 bg-white/80 backdrop-blur-md border-t border-white/60 p-5 flex items-center justify-end gap-3 rounded-b-3xl">
              <button
                onClick={() => {
                  setEditModalEvent(null);
                  if (editPreviewUrl) URL.revokeObjectURL(editPreviewUrl);
                }}
                className="px-4 py-2 glass-pill text-slate-700 hover:bg-slate-200/60 rounded-xl text-xs font-black transition-all"
              >
                Cancel
              </button>

              <button
                id="btn-save-edit-event"
                onClick={handleUpdateEvent}
                disabled={editLoading}
                className="px-5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 shadow-md shadow-emerald-600/20 transition-all active:scale-98 disabled:opacity-50"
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
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" />

          <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto glass-panel rounded-3xl shadow-2xl">
            {/* Modal Header */}
            <div className="sticky top-0 bg-white/80 backdrop-blur-md border-b border-white/60 p-5 flex items-start justify-between gap-4 rounded-t-3xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-emerald-600 flex items-center justify-center text-white shadow-md">
                  {editModalPost?.id ? (
                    <Edit className="w-4.5 h-4.5" />
                  ) : (
                    <PlusCircle className="w-4.5 h-4.5" />
                  )}
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    {editModalPost?.id ? "Edit Post" : "Create New Post"}
                  </h3>
                  <span className="text-[11px] text-slate-500 font-medium">
                    {editModalPost?.id ? "Modify post content and images" : "Share an update with the community"}
                  </span>
                </div>
              </div>
              <button
                onClick={closePostModal}
                className="p-1.5 rounded-xl hover:bg-slate-200/60 text-slate-500 hover:text-slate-700 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-5">
              {/* Success/Error Messages */}
              {postSuccessMsg && (
                <div className="p-3 bg-emerald-500/15 backdrop-blur-md border border-emerald-500/30 text-emerald-950 rounded-2xl text-xs font-semibold flex items-center gap-2 animate-in fade-in duration-150 shadow-xs">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{postSuccessMsg}</span>
                </div>
              )}

              {postErrorMsg && (
                <div className="p-3 bg-rose-500/15 backdrop-blur-md border border-rose-500/30 text-rose-950 rounded-2xl text-xs font-semibold flex items-center gap-2 animate-in fade-in duration-150 shadow-xs">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{postErrorMsg}</span>
                </div>
              )}

              {/* Caption */}
              <div className="space-y-2">
                <label className="text-[11px] font-black text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5" />
                  Caption *
                </label>
                <textarea
                  id="input-post-caption"
                  rows={4}
                  value={postForm.caption}
                  onChange={(e) => setPostForm({ ...postForm, caption: e.target.value })}
                  placeholder="What's happening in your eco-action?"
                  className="w-full p-3 text-xs glass-input rounded-xl focus:outline-hidden leading-relaxed font-medium text-slate-900 resize-none"
                />
              </div>

              {/* Existing Photos (Edit Mode) */}
              {editModalPost?.id && postForm.photosUrls && (
                <div className="space-y-2">
                  <label className="text-[11px] font-black text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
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
                          className="absolute -top-1.5 -right-1.5 p-0.5 bg-white rounded-full shadow-sm hover:bg-rose-50 transition-colors"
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
                          className="absolute -top-1.5 -right-1.5 p-0.5 bg-white rounded-full shadow-sm hover:bg-rose-50 transition-colors"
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
                <label className="text-[11px] font-black text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5" />
                  Add Images (Optional)
                </label>
                <label className="cursor-pointer flex items-center justify-center gap-2 px-4 py-3 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 rounded-xl text-xs font-black text-emerald-950 transition-colors">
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
                <label className="text-[11px] font-black text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5" />
                  Or Paste Image URLs (one per line)
                </label>
                <textarea
                  rows={2}
                  value={postForm.photosUrls}
                  onChange={(e) => setPostForm({ ...postForm, photosUrls: e.target.value })}
                  placeholder="https://example.com/photo1.jpg&#10;https://example.com/photo2.jpg"
                  className="w-full p-3 text-xs glass-input rounded-xl focus:outline-hidden leading-relaxed font-medium text-slate-900 resize-none font-mono"
                />
              </div>
            </div>

            {/* Modal Footer */}
            <div className="sticky bottom-0 bg-white/80 backdrop-blur-md border-t border-white/60 p-5 flex items-center justify-end gap-3 rounded-b-3xl">
              <button
                onClick={closePostModal}
                className="px-4 py-2 glass-pill text-slate-700 hover:bg-slate-200/60 rounded-xl text-xs font-black transition-all"
              >
                Cancel
              </button>

              <button
                id="btn-save-post"
                onClick={handleSavePost}
                disabled={postLoading || !postForm.caption.trim()}
                className="px-5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 shadow-md shadow-emerald-600/20 transition-all active:scale-98 disabled:opacity-50"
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
    </div>
  );
}
