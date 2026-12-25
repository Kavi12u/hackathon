import { useNavigate } from "react-router-dom";
import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import api from "../lib/api";
import { useAuth } from "../context/AuthContext";
import {
  LayoutDashboard,
  PlusCircle,
  Clock,
  CheckCircle2,
  Calendar,
  Users,
  Award,
  AlertCircle,
  Eye,
  Settings,
  TreePine,
  Image as ImageIcon,
  Check,
  X,
  ExternalLink,
  Leaf,
} from "lucide-react";

export default function OrgDashboard() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const onNavigate = navigate;
  const { user, isAuthenticated, isOrg, isOrgApproved } = useAuth();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  // Manage Modal State
  const [managingEvent, setManagingEvent] = useState(null);
  const [progressEntries, setProgressEntries] = useState([]);
  const [loadingProgress, setLoadingProgress] = useState(false);
  const [verifyingUser, setVerifyingUser] = useState(null);
  const [verifySuccessMsg, setVerifySuccessMsg] = useState("");

  // Join Requests State
  const [joinRequests, setJoinRequests] = useState([]);
  const [loadingJoinRequests, setLoadingJoinRequests] = useState(false);
  const [approvingUser, setApprovingUser] = useState(null);
  const [joinRequestMsg, setJoinRequestMsg] = useState("");

  const rawUserId = (u) => (u && typeof u === "object" ? String(u._id || u.id) : String(u));

  const fetchOrgEvents = async () => {
    if (!isAuthenticated || !isOrg) return;
    try {
      setLoading(true);
      const res = await api.get("/events");
      // Filter events owned by this organization
      const myEvents = (res.data.events || []).filter((e) => e.createdBy === user?.id);
      setEvents(myEvents);
    } catch (err) {
      console.error("Failed to load org events:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrgEvents();
  }, [isAuthenticated, user?.id]);

  // Open Manage Modal & fetch progress submissions + join requests
  const handleOpenManage = async (eventItem) => {
    setManagingEvent(eventItem);
    setLoadingProgress(true);
    setLoadingJoinRequests(true);
    setVerifySuccessMsg("");
    setJoinRequestMsg("");
    try {
      const [progRes, partRes] = await Promise.all([
        api.get(`/events/${eventItem.id}/progress`),
        api.get(`/events/${eventItem.id}/participants`),
      ]);
      setProgressEntries(progRes.data.progress || []);
      setJoinRequests((partRes.data.participants || []).filter((p) => p.status === "pending").map((p) => ({ ...p, userId: rawUserId(p.user) })));
    } catch (err) {
      console.error("Failed to load event data:", err);
    } finally {
      setLoadingProgress(false);
      setLoadingJoinRequests(false);
    }
  };

  // Approve a pending join request -> PATCH /events/:eventId/participants/:userId/approve
  const handleApproveRequest = async (userId) => {
    const uid = rawUserId(userId);
    if (!managingEvent) return;
    setApprovingUser(uid);
    setJoinRequestMsg("");
    try {
      await api.patch(`/events/${managingEvent.id}/participants/${uid}/approve`);
      // Immediate UI update: remove from pending list
      setJoinRequests((prev) => prev.filter((p) => rawUserId(p.userId || p.user) !== uid));
      // Sync counts: refresh org events (volCount/quotaMax in table)
      await fetchOrgEvents();
      setJoinRequestMsg("Volunteer request approved.");
    } catch (err) {
      console.error("Failed to approve request:", err);
      setJoinRequestMsg(err.response?.data?.error?.message || "Failed to approve request.");
    } finally {
      setApprovingUser(null);
    }
  };

  // Reject a pending join request -> PATCH /events/:eventId/participants/:userId/reject
  const handleRejectRequest = async (userId) => {
    const uid = rawUserId(userId);
    if (!managingEvent) return;
    setApprovingUser(uid);
    setJoinRequestMsg("");
    try {
      await api.patch(`/events/${managingEvent.id}/participants/${uid}/reject`);
      setJoinRequests((prev) => prev.filter((p) => rawUserId(p.userId || p.user) !== uid));
      await fetchOrgEvents();
      setJoinRequestMsg("Volunteer request rejected.");
    } catch (err) {
      console.error("Failed to reject request:", err);
      setJoinRequestMsg(err.response?.data?.error?.message || "Failed to reject request.");
    } finally {
      setApprovingUser(null);
    }
  };

  // Verify volunteer progress -> PATCH /events/participations/:eventId/:userId/status { status: 'completed' }
  const handleVerify = async (userId) => {
    if (!managingEvent) return;
    setVerifyingUser(userId);
    setVerifySuccessMsg("");
    try {
      await api.patch(`/events/participations/${managingEvent.id}/${userId}/status`, {
        status: "completed",
      });

      // Update local state
      setProgressEntries((prev) =>
        prev.map((entry) =>
          entry.userId === userId ? { ...entry, status: "completed" } : entry
        )
      );

      setVerifySuccessMsg("Volunteer participation verified and marked as completed!");
    } catch (err) {
      console.error("Failed to verify progress:", err);
    } finally {
      setVerifyingUser(null);
    }
  };

  // Guard for Non-Org Visitors
  if (!isAuthenticated || !isOrg) {
    return (
      <div className="max-w-md mx-auto py-12 text-center glass-panel rounded-3xl p-8 space-y-4 shadow-2xl border border-white/20 border-t border-white/25 border-t border-white/25">
        <LayoutDashboard className="w-12 h-12 text-muted mx-auto" />
        <h2 className="text-base font-black text-primary">{t("pages.orgDashboard.orgRoleRequired")}</h2>
        <p className="text-xs text-muted font-medium">
          {t("pages.orgDashboard.orgRoleDesc")}
        </p>
        <button
          onClick={() => onNavigate("/login")}
          className="w-full py-2.5 btn-forest text-white shadow-md shadow-emerald-600/20"
        >
          {t("pages.orgDashboard.loginAsOrg")}
        </button>
      </div>
    );
  }

  const isPending = !isOrgApproved;

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-primary tracking-tight flex items-center gap-2">
            <LayoutDashboard className="w-6 h-6 text-emerald-400" />
            <span>{t("pages.orgDashboard.title")}</span>
          </h1>
          <p className="text-xs text-muted mt-0.5 font-medium">
            {user?.orgInfo?.orgName || user?.name} • {user?.orgInfo?.orgType || "Organization"}
          </p>
        </div>

        {/* Create Event Button (always links, page will block if pending) */}
        <button
          id="btn-org-create-event"
          onClick={() => onNavigate("/create-event")}
          className="flex items-center justify-center gap-2 px-5 py-2.5 btn-forest shadow-md shadow-emerald-600/20 active:scale-98 transition-all border border-forest/40"
        >
          <PlusCircle className="w-4 h-4" />
          <span>{t("pages.orgDashboard.publishNewEvent")}</span>
        </button>
      </div>

      {/* Approval-Status Banner for Pending Organizations */}
      {isPending && (
        <div
          id="banner-org-pending"
          className="glass-panel border border-amber-500/40 p-5 rounded-2xl flex items-start gap-3.5 shadow-lg animate-in fade-in duration-150"
        >
          <Clock className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="flex-1 text-xs text-amber-200 leading-relaxed">
            <div className="font-black text-xs text-amber-200 flex items-center gap-2 mb-1">
              <span>{t("pages.orgDashboard.approvalPendingTitle")}</span>
              <span className="px-2 py-0.5 rounded-md bg-amber-900/20 text-amber-200 border border-amber-500/40 text-[10px] uppercase font-black">
                {user?.orgInfo?.status || "Pending"}
              </span>
            </div>
            <p className="text-[11px] font-medium text-muted">
              {t("pages.orgDashboard.approvalPendingDesc")}
            </p>
          </div>
        </div>
      )}

      {/* Overview Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-panel p-5 rounded-2xl shadow-xl space-y-1 border border-white/20 border-t border-white/25 border-t border-white/25">
          <div className="text-[11px] font-black text-muted uppercase tracking-wider">
            {t("pages.orgDashboard.totalHostedEvents")}
          </div>
          <div className="text-3xl font-black text-primary">{events.length}</div>
        </div>

        <div className="glass-panel p-5 rounded-2xl shadow-xl space-y-1 border border-white/20 border-t border-white/25 border-t border-white/25">
          <div className="text-[11px] font-black text-muted uppercase tracking-wider">
            {t("pages.orgDashboard.activeVolunteers")}
          </div>
          <div className="text-3xl font-black text-emerald-300">
            {events.reduce((acc, e) => acc + (e.participants ? e.participants.length : 0), 0)}
          </div>
        </div>

        <div className="glass-panel p-5 rounded-2xl shadow-xl space-y-1 border border-white/20 border-t border-white/25 border-t border-white/25">
          <div className="text-[11px] font-black text-muted uppercase tracking-wider">
            {t("pages.orgDashboard.orgStanding")}
          </div>
          <div className="text-base font-black text-primary flex items-center gap-1.5 mt-1">
            {isOrgApproved ? (
              <span className="text-emerald-300 flex items-center gap-1.5 font-black">
                <CheckCircle2 className="w-4.5 h-4.5 text-emerald-400" />
                <span>{t("pages.orgDashboard.verifiedApproved")}</span>
              </span>
            ) : (
              <span className="text-amber-300 flex items-center gap-1.5 font-black">
                <Clock className="w-4.5 h-4.5 text-amber-400" />
                <span>{t("pages.orgDashboard.pendingApproval")}</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Table of Own Events */}
      <div className="glass-panel rounded-3xl shadow-2xl overflow-hidden border border-white/20 border-t border-white/25 border-t border-white/25">
        <div className="p-5 border-b border-white/20 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-black text-primary">{t("pages.orgDashboard.yourManagedEvents")}</h2>
            <span className="text-xs text-muted font-medium">
              {t("pages.orgDashboard.manageSubtitle")}
            </span>
          </div>
          <span className="text-xs font-black text-muted">{events.length} events</span>
        </div>

        {loading ? (
          <div className="p-10 text-center text-xs text-muted font-bold">
            {t("pages.orgDashboard.loadingEvents")}
          </div>
        ) : events.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <TreePine className="w-10 h-10 text-emerald-400/50 mx-auto" />
            <h3 className="text-xs font-black text-primary">{t("pages.orgDashboard.noEventsYet")}</h3>
            <p className="text-xs text-muted max-w-sm mx-auto font-medium">
              {t("pages.orgDashboard.noEventsDesc")}
            </p>
            {isOrgApproved && (
              <button
                onClick={() => onNavigate("/create-event")}
                className="mt-2 px-4 py-2 btn-forest text-white shadow-md shadow-emerald-600/20"
              >
                {t("pages.orgDashboard.createFirstEvent")}
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-white/10 text-muted uppercase tracking-wider font-black border-b border-white/20">
                <tr>
                  <th className="py-3 px-5">{t("pages.orgDashboard.eventTitle")}</th>
                  <th className="py-3 px-4">{t("pages.orgDashboard.targetDate")}</th>
                  <th className="py-3 px-4">{t("pages.orgDashboard.status")}</th>
                  <th className="py-3 px-4">{t("pages.orgDashboard.volunteers")}</th>
                  <th className="py-3 px-5 text-right">{t("pages.orgDashboard.actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 font-medium text-muted">
                {events.map((evt) => {
                  const volCount = evt.participants ? evt.participants.length : 0;
                  const quotaMax = evt.quota || 20;

                  return (
                    <tr key={evt.id} className="hover:bg-white/5 transition-colors border-b border-white/5 last:border-0">
                      <td className="py-3.5 px-5">
                        <div className="font-black text-primary text-xs sm:text-sm line-clamp-1">
                          {evt.title}
                        </div>
                        <span className="text-[11px] text-muted font-medium">{evt.address}</span>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 text-primary font-bold text-xs">
                          <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                          <span>{new Date(evt.targetDate).toLocaleDateString()}</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] font-medium shrink-0 backdrop-blur-xs ${
                            evt.status === "upcoming"
                              ? "bg-emerald-900/20 text-emerald-200 border border-emerald-500/40"
                              : evt.status === "ongoing"
                              ? "bg-amber-900/20 text-amber-200 border border-amber-500/40"
                              : "bg-stone-700/20 text-primary border border-stone-600/40"
                        }`}
                        >
                          {evt.status === "upcoming"
                            ? t("pages.orgDashboard.upcoming")
                            : evt.status === "ongoing"
                            ? t("pages.orgDashboard.ongoing")
                            : t("pages.orgDashboard.completedStatus")}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 font-black text-primary text-xs">
                          <Users className="w-3.5 h-3.5 text-emerald-400" />
                          <span>
                            {volCount} / {quotaMax}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => onNavigate(`/events/${evt.id}`)}
                            className="p-2 text-muted hover:text-primary rounded-xl glass-card-subtle hover:bg-white/10"
                            title="View Public Page"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>

                          {/* Manage Action */}
                          <button
                            id={`btn-manage-event-${evt.id}`}
                            onClick={() => handleOpenManage(evt)}
                            className="px-3 py-1.5 bg-gradient-to-r from-stone-800 to-stone-700 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl font-black text-xs flex items-center gap-1.5 transition-all shadow-md shadow-stone-900/10"
                          >
                            <Award className="w-3.5 h-3.5" />
                            <span>{t("pages.orgDashboard.manageLogs")}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Manage Progress Modal */}
      {managingEvent && (
        <div
          id="modal-manage-progress"
          className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150"
        >
          <div className="glass-panel-elevated rounded-3xl max-w-2xl w-full border border-white/20 border-t border-white/25 shadow-2xl p-6 sm:p-7 space-y-4 my-8">
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-3 border-b border-white/20 pb-3.5">
              <div>
                <span className="text-[10px] font-black uppercase text-emerald-400 tracking-wider">
                  {t("pages.orgDashboard.eventVerificationPanel")}
                </span>
                <h3 className="text-base font-black text-primary">{managingEvent.title}</h3>
                <p className="text-xs text-muted mt-0.5 font-medium">
                  {t("pages.orgDashboard.reviewSubmissions")}
                </p>
              </div>

              <button
                onClick={() => setManagingEvent(null)}
                className="p-2 rounded-xl text-muted hover:text-primary glass-card-subtle hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {verifySuccessMsg && (
              <div className="p-3 bg-emerald-900/20 backdrop-blur-md border border-emerald-500/40 text-emerald-200 rounded-2xl text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{verifySuccessMsg}</span>
              </div>
            )}

            {joinRequestMsg && (
              <div className="p-3 bg-amber-900/20 backdrop-blur-md border border-amber-500/40 text-amber-200 rounded-2xl text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>{joinRequestMsg}</span>
              </div>
            )}

            {/* Join Requests (separate from progress logs) */}
            <div className="space-y-3.5 max-h-[60vh] overflow-y-auto pr-1">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-black uppercase text-amber-400 tracking-wider">
                  {t("pages.eventDetail.manageApplicants")}
                </span>
                <span className="text-[10px] font-bold text-muted">
                  {joinRequests.length} pending
                </span>
              </div>
              {loadingJoinRequests ? (
                <div className="py-10 text-center text-xs text-muted font-bold">
                  {t("pages.orgDashboard.loadingSubmissions")}
                </div>
              ) : joinRequests.length === 0 ? (
                <div className="text-center py-10 glass-panel rounded-2xl p-6 space-y-1.5 shadow-sm border border-white/20 border-t border-white/25 border-t border-white/25">
                  <AlertCircle className="w-8 h-8 text-amber-400/50 mx-auto mb-1.5" />
                  <p className="text-xs font-black text-primary">{t("pages.eventDetail.noApplicants")}</p>
                  <p className="text-[11px] text-muted font-medium">
                    Pending volunteer join requests will appear here.
                  </p>
                </div>
              ) : (
                joinRequests.map((p) => (
                  <div
                    key={rawUserId(p.user)}
                    className="p-4 rounded-2xl border border-amber-500/40 bg-amber-900/10 shadow-sm space-y-2"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={
                          p.user.avatarUrl ||
                          "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100"
                        }
                        alt={p.user.name}
                        className="w-8 h-8 rounded-full object-cover border border-white/30 shadow-2xs"
                      />
                      <div>
                        <div className="text-xs font-black text-primary">{p.user.name}</div>
                        <div className="text-[10px] text-muted font-medium">
                          {p.user.email || t("pages.eventDetail.pending")}
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-black bg-white/10 border border-white/20 ml-1.5">
                            {t("pages.eventDetail.pending")}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        disabled={approvingUser === rawUserId(p.user)}
                        onClick={() => handleApproveRequest(rawUserId(p.user))}
                        className="px-3 py-1.5 bg-emerald-600/20 text-emerald-400 border border-emerald-500/40 rounded-xl text-xs font-bold hover:bg-emerald-600 hover:text-white transition-all disabled:opacity-50"
                      >
                        {approvingUser === rawUserId(p.user) ? "Approving..." : t("pages.eventDetail.approve")}
                      </button>
                      <button
                        disabled={approvingUser === rawUserId(p.user)}
                        onClick={() => handleRejectRequest(rawUserId(p.user))}
                        className="px-3 py-1.5 bg-rose-600/20 text-rose-400 border border-rose-500/40 rounded-xl text-xs font-bold hover:bg-rose-600 hover:text-white transition-all disabled:opacity-50"
                      >
                        {approvingUser === rawUserId(p.user) ? "Rejecting..." : t("pages.eventDetail.reject")}
                      </button>
                    </div>
                  </div>
                ))
              )}
              </div>

            {/* Submissions List */}
            <div className="space-y-3.5 max-h-[60vh] overflow-y-auto pr-1">
              {loadingProgress ? (
                <div className="py-10 text-center text-xs text-muted font-bold">
                  {t("pages.orgDashboard.loadingSubmissions")}
                </div>
              ) : progressEntries.length === 0 ? (
                <div className="text-center py-10 glass-panel rounded-2xl p-6 space-y-1.5 shadow-sm border border-white/20 border-t border-white/25 border-t border-white/25">
                  <Leaf className="w-8 h-8 text-emerald-400/50 mx-auto mb-1.5" />
                  <p className="text-xs font-black text-primary">{t("pages.orgDashboard.noLogsYet")}</p>
                  <p className="text-[11px] text-muted font-medium">
                    {t("pages.orgDashboard.noLogsDesc")}
                  </p>
                </div>
              ) : (
                progressEntries.map((entry) => {
                  const isVerified = entry.status === "completed";

                  return (
                    <div
                      key={entry.id}
                      className={`p-4 rounded-2xl border transition-all space-y-3 ${
                        isVerified
                          ? "bg-emerald-900/20 border-emerald-500/40 backdrop-blur-xs"
                          : "glass-panel shadow-md"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={
                              entry.userAvatar ||
                              "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100"
                            }
                            alt={entry.userName}
                            className="w-8 h-8 rounded-full object-cover border border-white/30 shadow-2xs"
                          />
                          <div>
                            <div className="text-xs font-black text-primary">{entry.userName}</div>
                            <span className="text-[10px] text-muted font-medium">
                              Submitted {new Date(entry.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider ${
                              isVerified
                                ? "bg-emerald-900/20 text-emerald-200 border border-emerald-500/40"
                                : "bg-amber-900/20 text-amber-200 border border-amber-500/40"
                            }`}
                          >
                            {isVerified ? "✓ Verified" : "Pending"}
                          </span>
                        </div>
                      </div>

                      {/* Log details */}
                      <div className="bg-white/10 backdrop-blur-xs p-3 rounded-xl border border-white/20 border-t border-white/25 text-xs space-y-1 font-medium">
                        <div className="flex justify-between font-bold">
                          <span className="text-muted">{t("pages.orgDashboard.metricContributed")}</span>
                          <span className="text-emerald-200 font-black">
                            {entry.metricValue} {managingEvent.metricType}
                          </span>
                        </div>
                        {entry.note && (
                          <p className="text-muted leading-relaxed pt-1">{entry.note}</p>
                        )}
                      </div>

                      {/* Attached Photos */}
                      {entry.photos && entry.photos.length > 0 && (
                        <div className="grid grid-cols-3 gap-2">
                          {entry.photos.map((ph, idx) => (
                            <img
                              key={idx}
                              src={ph}
                              alt="Evidence thumbnail"
                              className="h-20 w-full object-cover rounded-xl border border-white/20 border-t border-white/25 shadow-xs"
                            />
                          ))}
                        </div>
                      )}

                      {/* Action Button: Verify */}
                      <div className="pt-1 flex justify-end">
                        {!isVerified ? (
                          <button
                            id={`btn-verify-user-${entry.userId}`}
                            onClick={() => handleVerify(entry.userId)}
                            disabled={verifyingUser === entry.userId}
                            className="px-4 py-2 btn-forest text-white rounded-xl text-xs font-black flex items-center gap-1.5 shadow-md shadow-emerald-600/20 active:scale-98 transition-all disabled:opacity-50"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>
                              {verifyingUser === entry.userId ? t("pages.orgDashboard.verifying") : t("pages.orgDashboard.verifyComplete")}
                            </span>
                          </button>
                        ) : (
                          <span className="text-xs font-black text-emerald-200 flex items-center gap-1.5">
                            <Check className="w-4 h-4 text-emerald-400" />
                            <span>{t("pages.orgDashboard.approvedVerified")}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Modal Footer */}
            <div className="border-t border-white/20 pt-3 flex justify-end">
              <button
                onClick={() => setManagingEvent(null)}
                className="px-4 py-2 btn-pill text-muted rounded-xl text-xs font-black transition-all hover:bg-white/20"
              >
                {t("pages.orgDashboard.close")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
