import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import api from "../lib/api";
import {
  TreePine,
  ExternalLink,
  MessageSquare,
  Send,
  Loader2,
} from "lucide-react";

function timeAgo(date) {
  const mins = Math.floor((Date.now() - new Date(date)) / 60000);
  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function PostCard({ post, user, onNavigate, onReact, onCommentAdded }) {
  const { t } = useTranslation();
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [comments, setComments] = useState(post.comments || []);

  const hasLiked = post.reactions?.like?.includes(user?.id);
  const hasCelebrated = post.reactions?.celebrate?.includes(user?.id);
  const hasInsight = post.reactions?.insightful?.includes(user?.id);

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim() || commentSubmitting) return;
    setCommentSubmitting(true);
    try {
      const res = await api.post(`/posts/${post.id}/comments`, {
        text: commentText.trim(),
      });
      setComments(res.data.post.comments || []);
      setCommentText("");
      if (onCommentAdded) onCommentAdded(post.id, res.data.post);
    } catch (err) {
      console.error("Failed to post comment:", err);
    } finally {
      setCommentSubmitting(false);
    }
  };

  return (
    <article
      id={`post-card-${post.id}`}
      className="glass-panel p-4 sm:p-5 rounded-2xl shadow-xl space-y-3.5 hover:bg-white/80 transition-all"
    >
      {/* Author Info */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <img
            src={
              post.userAvatar ||
              "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100"
            }
            alt={post.userName}
            className="w-9 h-9 rounded-full object-cover border border-white/80 shadow-2xs"
          />
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-black text-slate-900">{post.userName}</span>
              {post.userRole === "organization" && (
                <span className="px-2 py-0.5 rounded-full text-[8px] font-black bg-emerald-500/20 text-emerald-950 border border-emerald-500/30 uppercase">
                  Organization
                </span>
              )}
              {post.userRole === "admin" && (
                <span className="px-2 py-0.5 rounded-full text-[8px] font-black bg-purple-500/20 text-purple-950 border border-purple-500/30 uppercase">
                  Admin
                </span>
              )}
            </div>
            <span className="text-[10px] text-slate-400 font-medium">
              {new Date(post.createdAt).toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          </div>
        </div>
      </div>

      {/* Caption */}
      <p className="text-xs text-slate-800 leading-relaxed whitespace-pre-line font-medium">
        {post.caption}
      </p>

      {/* Linked Event Chip */}
      {post.linkedEventId && (
        <div>
          <button
            onClick={() => onNavigate(`/events/${post.linkedEventId}`)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black bg-emerald-500/10 text-emerald-950 hover:bg-emerald-500/20 border border-emerald-500/30 backdrop-blur-xs transition-colors shadow-2xs"
          >
            <TreePine className="w-3.5 h-3.5 text-emerald-600" />
            <span className="truncate max-w-xs">
              {post.linkedEventTitle || "View Linked Eco-Event"}
            </span>
            <ExternalLink className="w-3 h-3 text-emerald-600 ml-0.5" />
          </button>
        </div>
      )}

      {/* Photos Grid */}
      {post.photos && post.photos.length > 0 && (
        <div
          className={`grid gap-2 rounded-xl overflow-hidden ${
            post.photos.length === 1
              ? "grid-cols-1"
              : post.photos.length === 2
              ? "grid-cols-2"
              : post.photos.length === 3
              ? "grid-cols-3"
              : "grid-cols-2"
          }`}
        >
          {post.photos.map((imgUrl, idx) => (
            <div
              key={idx}
              className={`bg-slate-100/50 backdrop-blur-xs overflow-hidden rounded-xl border border-white/80 ${
                post.photos.length === 1 ? "h-64 sm:h-80" : "h-36 sm:h-44"
              }`}
            >
              <img
                src={imgUrl}
                alt={`Post photo ${idx + 1}`}
                className="w-full h-full object-cover hover:scale-105 transition-transform duration-300 cursor-pointer"
              />
            </div>
          ))}
        </div>
      )}

      {/* Reaction Bar + Comment Toggle */}
      <div className="pt-2.5 border-t border-white/60 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {/* Like */}
          <button
            id={`btn-react-like-${post.id}`}
            onClick={() => onReact(post.id, "like")}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all shadow-2xs ${
              hasLiked
                ? "bg-emerald-500/20 text-emerald-950 border border-emerald-500/40"
                : "bg-white/60 text-slate-700 hover:bg-white/90 border border-white/80"
            }`}
          >
            <span>👍</span>
            <span>{post.reactions?.like?.length || 0}</span>
          </button>

          {/* Celebrate */}
          <button
            id={`btn-react-celebrate-${post.id}`}
            onClick={() => onReact(post.id, "celebrate")}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all shadow-2xs ${
              hasCelebrated
                ? "bg-amber-500/20 text-amber-950 border border-amber-500/40"
                : "bg-white/60 text-slate-700 hover:bg-white/90 border border-white/80"
            }`}
          >
            <span>🎉</span>
            <span>{post.reactions?.celebrate?.length || 0}</span>
          </button>

          {/* Insightful */}
          <button
            id={`btn-react-insightful-${post.id}`}
            onClick={() => onReact(post.id, "insightful")}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all shadow-2xs ${
              hasInsight
                ? "bg-indigo-500/20 text-indigo-950 border border-indigo-500/40"
                : "bg-white/60 text-slate-700 hover:bg-white/90 border border-white/80"
            }`}
          >
            <span>💡</span>
            <span>{post.reactions?.insightful?.length || 0}</span>
          </button>

          {/* Comment Toggle */}
          <button
            id={`btn-toggle-comments-${post.id}`}
            onClick={() => setShowComments(!showComments)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all shadow-2xs ${
              showComments
                ? "bg-slate-500/20 text-slate-950 border border-slate-500/40"
                : "bg-white/60 text-slate-700 hover:bg-white/90 border border-white/80"
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>{comments.length}</span>
          </button>
        </div>

        <span className="text-[10px] text-slate-400 font-medium">
          {(post.reactions?.like?.length || 0) +
            (post.reactions?.celebrate?.length || 0) +
            (post.reactions?.insightful?.length || 0)}{" "}
          reactions
        </span>
      </div>

      {/* Comment Section */}
      {showComments && (
        <div className="pt-3 border-t border-white/60 space-y-3">
          {/* Comment Input */}
          {user ? (
            <form onSubmit={handlePostComment} className="flex items-start gap-2.5">
              <img
                src={
                  user.avatarUrl ||
                  user.avatar ||
                  "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100"
                }
                alt={user.name}
                className="w-7 h-7 rounded-full object-cover border border-white/80 shadow-2xs mt-0.5 shrink-0"
              />
              <div className="flex-1 flex items-center gap-2 bg-white/60 border border-white/80 rounded-xl px-3 py-1.5 focus-within:border-emerald-400/60 focus-within:bg-white/80 transition-all">
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder={t("pages.feed.commentPlaceholder")}
                  className="flex-1 bg-transparent text-xs text-slate-800 placeholder-slate-400 outline-none font-medium"
                  disabled={commentSubmitting}
                />
                <button
                  type="submit"
                  disabled={!commentText.trim() || commentSubmitting}
                  className="shrink-0 p-1 rounded-lg bg-emerald-500/20 text-emerald-700 hover:bg-emerald-500/30 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                >
                  {commentSubmitting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </form>
          ) : (
            <button
              onClick={() => onNavigate("/login")}
              className="text-[10px] text-emerald-600 hover:text-emerald-800 font-bold transition-colors"
            >
              {t("pages.feed.loginToComment")}
            </button>
          )}

          {/* Comment List */}
          {comments.length > 0 ? (
            <div className="space-y-2.5">
              {comments.map((comment) => (
                <div key={comment.id} className="flex items-start gap-2.5">
                  <img
                    src={
                      comment.userAvatar ||
                      "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100"
                    }
                    alt={comment.userName}
                    className="w-6 h-6 rounded-full object-cover border border-white/80 shadow-2xs mt-0.5 shrink-0"
                  />
                  <div className="flex-1 bg-white/50 border border-white/70 rounded-xl px-3 py-2">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span className="text-[10px] font-black text-slate-800">
                        {comment.userName}
                      </span>
                      <span className="text-[9px] text-slate-400 font-medium">
                        {timeAgo(comment.createdAt)}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-700 leading-relaxed font-medium">
                      {comment.text}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[10px] text-slate-400 text-center font-medium py-1">
              {t("pages.feed.noComments")}
            </p>
          )}
        </div>
      )}
    </article>
  );
}
