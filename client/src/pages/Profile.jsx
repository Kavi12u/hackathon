import { useNavigate } from "react-router-dom";
import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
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
  Sparkles,
  Building2,
  AlertCircle,
} from "lucide-react";

export default function Profile() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const onNavigate = navigate;
  const { user, isAuthenticated, isAdmin } = useAuth();
  const [events, setEvents] = useState([]);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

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

      // Filter events user has joined or created
      const userEvents = allEvents.filter(
        (e) => e.isJoined || e.createdBy === user?.id || e.userParticipationStatus
      );

      // Filter posts created by user
      const userPosts = allPosts.filter((p) => String(p.userId) === String(user?.id));

      setEvents(userEvents);
      setPosts(userPosts);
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
    if (isAdmin) {
      onNavigate("/admin");
    }
  }, [isAdmin]);

  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto py-12 text-center glass-panel rounded-3xl p-8 space-y-4 shadow-2xl">
        <User className="w-12 h-12 text-slate-400 mx-auto" />
        <h2 className="text-base font-black text-slate-900">Sign in to view your Eco Profile</h2>
        <p className="text-xs text-slate-500 font-medium">
          Track your volunteer hours, verified impact milestones, and community posts.
        </p>
        <button
          onClick={() => onNavigate("/login")}
          className="w-full py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black text-xs rounded-xl transition-all shadow-md shadow-emerald-600/20"
        >
          Log In
        </button>
      </div>
    );
  }

  if (isAdmin) {
    return (
      <div className="max-w-md mx-auto py-12 text-center glass-panel rounded-3xl p-8">
        <div className="animate-spin w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full mx-auto" />
        <p className="text-xs text-slate-500 font-medium mt-3">Redirecting to Admin Panel...</p>
      </div>
    );
  }

  // Client-Side Computed Stats
  const eventsJoinedCount = events.length;
  const completedCount = events.filter(
    (e) => e.userParticipationStatus === "completed"
  ).length;
  const postsSharedCount = posts.length;
  const totalReactionsReceived = posts.reduce((acc, p) => {
    const r = p.reactions || {};
    return acc + (r.like?.length || 0) + (r.celebrate?.length || 0) + (r.insightful?.length || 0);
  }, 0);

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Profile Header Card */}
      <div className="glass-panel rounded-3xl shadow-2xl p-6 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img
              src={
                user?.avatar ||
                "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150"
              }
              alt={user?.name}
              className="w-14 h-14 rounded-2xl object-cover border-2 border-white shadow-md"
            />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg sm:text-xl font-black text-slate-900">{user?.name}</h1>
                <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase bg-emerald-500/20 text-emerald-950 border border-emerald-500/30">
                  {user?.role}
                </span>
                {user?.orgInfo?.approvalStatus === "pending" && (
                  <span className="px-2 py-0.5 rounded-lg text-[9px] font-black uppercase bg-amber-500/20 text-amber-950 border border-amber-500/30 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    Org Pending
                  </span>
                )}
                {user?.orgInfo?.approvalStatus === "rejected" && (
                  <span className="px-2 py-0.5 rounded-lg text-[9px] font-black uppercase bg-rose-500/20 text-rose-950 border border-rose-500/30 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    Org Rejected
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 font-medium mt-0.5">{user?.email}</p>
              {user?.orgInfo && (
                <div className="mt-1 text-xs text-emerald-900 font-bold flex items-center gap-1.5">
                  <TreePine className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{user.orgInfo.orgName} ({user.orgInfo.orgType})</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3.5 py-1.5 rounded-xl text-xs font-black glass-pill text-emerald-950 shadow-2xs">
              🌱 {t("pages.profile.activeSteward")}
            </span>
          </div>
        </div>

        {/* Client-Side Computed Stats Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          {/* Events Joined */}
          <div className="glass-card-subtle p-3.5 rounded-2xl text-center shadow-xs">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-800 flex items-center justify-center mx-auto mb-1.5 shadow-2xs">
              <Calendar className="w-4 h-4" />
            </div>
            <div className="text-2xl font-black text-slate-900">{eventsJoinedCount}</div>
            <div className="text-[10px] font-black text-slate-500 uppercase tracking-wide">
              Events Joined
            </div>
          </div>

          {/* Completed Participations */}
          <div className="glass-card-subtle p-3.5 rounded-2xl text-center shadow-xs">
            <div className="w-8 h-8 rounded-xl bg-teal-500/15 text-teal-800 flex items-center justify-center mx-auto mb-1.5 shadow-2xs">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div className="text-2xl font-black text-slate-900">{completedCount}</div>
            <div className="text-[10px] font-black text-slate-500 uppercase tracking-wide">
              Completed & Verified
            </div>
          </div>

          {/* Posts Shared */}
          <div className="glass-card-subtle p-3.5 rounded-2xl text-center shadow-xs">
            <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-800 flex items-center justify-center mx-auto mb-1.5 shadow-2xs">
              <Flame className="w-4 h-4" />
            </div>
            <div className="text-2xl font-black text-slate-900">{postsSharedCount}</div>
            <div className="text-[10px] font-black text-slate-500 uppercase tracking-wide">
              Posts Shared
            </div>
          </div>

          {/* Community Reactions */}
          <div className="glass-card-subtle p-3.5 rounded-2xl text-center shadow-xs">
            <div className="w-8 h-8 rounded-xl bg-indigo-500/15 text-indigo-800 flex items-center justify-center mx-auto mb-1.5 shadow-2xs">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="text-2xl font-black text-slate-900">{totalReactionsReceived}</div>
            <div className="text-[10px] font-black text-slate-500 uppercase tracking-wide">
              Total Reactions
            </div>
          </div>
        </div>
      </div>

      {/* Organization Application / Status Section — only shown to volunteers */}
      {user?.role === "volunteer" && (
        <div className="glass-panel rounded-3xl p-5 sm:p-6 shadow-xl space-y-3">
          {!user?.orgInfo ? (
            // No orgInfo at all — show apply CTA
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-md border border-white/30">
                  <Building2 className="w-4.5 h-4.5" />
                </div>
                <div>
                  <p className="text-sm font-black text-slate-900">{t("pages.applyOrg.title")}</p>
                  <p className="text-[11px] text-slate-500 font-medium">
                    {t("pages.applyOrg.subtitle")}
                  </p>
                </div>
              </div>
              <button
                id="btn-apply-org-from-profile"
                onClick={() => onNavigate("/apply-org")}
                className="shrink-0 flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl text-xs font-extrabold shadow-md shadow-emerald-600/20 transition-all"
              >
                <span>Apply Now</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : user.orgInfo.approvalStatus === "pending" ? (
            // Application pending — show pending banner
            <div className="flex items-start gap-3 p-3 bg-amber-500/15 border border-amber-500/30 rounded-2xl">
              <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-black text-amber-950">Organization Application Pending</p>
                <p className="text-[11px] text-amber-900 mt-0.5 leading-relaxed font-medium">
                  Your organization application is under review. You'll be notified once an admin decides.
                </p>
              </div>
            </div>
          ) : user.orgInfo.approvalStatus === "rejected" ? (
            // Application rejected — show rejected banner with re-apply
            <div className="flex items-start gap-3 p-3 bg-rose-500/15 border border-rose-500/30 rounded-2xl">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-xs font-black text-rose-950">Organization Application Rejected</p>
                <p className="text-[11px] text-rose-900 mt-0.5 leading-relaxed font-medium">
                  {user.orgInfo.rejectionReason
                    ? `Reason: ${user.orgInfo.rejectionReason}`
                    : "Your application was not approved."}{" "}
                  You may re-apply with updated details.
                </p>
              </div>
              <button
                onClick={() => onNavigate("/apply-org")}
                className="shrink-0 px-3 py-1.5 bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-950 text-[11px] font-black rounded-xl transition-all"
              >
                Re-apply
              </button>
            </div>
          ) : (
            // approvalStatus === 'approved' but role still volunteer — edge case; offer refresh
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-md border border-white/30">
                  <Building2 className="w-4.5 h-4.5" />
                </div>
                <div>
                  <p className="text-sm font-black text-slate-900">Organization Status Active</p>
                  <p className="text-[11px] text-slate-500 font-medium">
                    Your organization is approved. Refresh to unlock org features.
                  </p>
                </div>
              </div>
              <button
                onClick={() => window.location.reload()}
                className="shrink-0 px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl text-xs font-extrabold shadow-md shadow-emerald-600/20 transition-all"
              >
                Refresh
              </button>
            </div>
          )}
        </div>
      )}

      {/* Two Column Section: My Events & My Posts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* My Events List */}
        <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4 shadow-xl">
          <div className="flex items-center justify-between border-b border-white/60 pb-3">
            <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-600" />
              <span>My Eco Events</span>
            </h2>
            <span className="text-xs font-bold text-slate-500">{events.length} total</span>
          </div>

          {events.length === 0 ? (
            <div className="text-center py-8 text-slate-500 text-xs font-medium">
              You haven't joined any events yet. Check the Map to find one!
            </div>
          ) : (
            <div className="space-y-2.5">
              {events.map((evt) => {
                const status = evt.userParticipationStatus || (evt.isJoined ? "joined" : "in_progress");

                return (
                  <div
                    key={evt.id}
                    className="p-3.5 rounded-2xl glass-card-subtle hover:bg-white/90 transition-all space-y-2 shadow-2xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-black text-slate-900 line-clamp-1">{evt.title}</h4>
                        <span className="text-[10px] text-slate-500 font-medium block mt-0.5">
                          📅 {new Date(evt.targetDate).toLocaleDateString()} • {evt.orgName}
                        </span>
                      </div>

                      {/* Participation Status Badge */}
                      <span
                        className={`px-2 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-wider shrink-0 backdrop-blur-xs ${
                          status === "completed"
                            ? "bg-teal-500/20 text-teal-950 border border-teal-500/30"
                            : status === "in_progress"
                            ? "bg-amber-500/20 text-amber-950 border border-amber-500/30"
                            : "bg-emerald-500/20 text-emerald-950 border border-emerald-500/30"
                        }`}
                      >
                        {status === "completed"
                          ? "Completed"
                          : status === "in_progress"
                          ? "In Progress"
                          : "Joined"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-1.5 border-t border-white/60">
                      <span className="text-[10px] font-bold text-slate-500">
                        {evt.metricLabel || "Hours/Items metric"}
                      </span>
                      <button
                        onClick={() => onNavigate(`/events/${evt.id}`)}
                        className="text-[11px] font-black text-emerald-800 hover:text-emerald-950 flex items-center gap-1 transition-colors"
                      >
                        <span>View Event</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* My Posts List */}
        <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4 shadow-xl">
          <div className="flex items-center justify-between border-b border-white/60 pb-3">
            <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <Flame className="w-4 h-4 text-emerald-600" />
              <span>My Shared Updates</span>
            </h2>
            <span className="text-xs font-bold text-slate-500">{posts.length} total</span>
          </div>

          {posts.length === 0 ? (
            <div className="text-center py-8 text-slate-500 text-xs font-medium">
              No posts shared yet. Go to Feed to publish an update!
            </div>
          ) : (
            <div className="space-y-2.5">
              {posts.map((post) => (
                <div
                  key={post.id}
                  className="p-3.5 rounded-2xl glass-card-subtle space-y-2 shadow-2xs"
                >
                  <p className="text-xs text-slate-800 line-clamp-2 leading-relaxed font-medium">
                    {post.caption}
                  </p>

                  {post.photos && post.photos.length > 0 && (
                    <div className="flex gap-2 overflow-x-auto py-0.5">
                      {post.photos.map((img, i) => (
                        <img
                          key={i}
                          src={img}
                          alt="post thumbnail"
                          className="w-14 h-14 rounded-xl object-cover border border-white shadow-2xs"
                        />
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1.5 border-t border-white/60 font-medium">
                    <span>{new Date(post.createdAt).toLocaleDateString()}</span>
                    <div className="flex items-center gap-2 font-black text-slate-700 text-[11px]">
                      <span>👍 {post.reactions?.like?.length || 0}</span>
                      <span>🎉 {post.reactions?.celebrate?.length || 0}</span>
                      <span>💡 {post.reactions?.insightful?.length || 0}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
