
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useTheme } from "../context/ThemeContext";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import api from "../lib/api";

import {
  TreePine,
  ExternalLink,
  MessageSquare,
  Send,
  Loader2,
  Pencil,
  Trash2,
  X,
  Image as ImageIcon,
  Heart,
  Sparkles,
  Lightbulb,
  MoreHorizontal,
  CalendarDays,
  Check,
  Maximize2,
} from "lucide-react";

import ConfirmModal from "../components/ConfirmModal";

const FALLBACK_AVATAR =
  "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100";

const cardVariants = {
  hidden: {
    opacity: 0,
    y: 25,
    scale: 0.98,
  },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.5,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

const commentVariants = {
  hidden: {
    opacity: 0,
    y: 10,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.3,
    },
  },
  exit: {
    opacity: 0,
    y: -8,
    transition: {
      duration: 0.2,
    },
  },
};

function timeAgo(date) {
  if (!date) return "";

  const timestamp = new Date(date).getTime();

  if (Number.isNaN(timestamp)) return "";

  const mins = Math.max(
    0,
    Math.floor((Date.now() - timestamp) / 60000)
  );

  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m ago`;

  const hrs = Math.floor(mins / 60);

  if (hrs < 24) return `${hrs}h ago`;

  const days = Math.floor(hrs / 24);

  if (days < 30) return `${days}d ago`;

  return new Date(date).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function Avatar({ src, name, size = "normal" }) {
  const sizeClass =
    size === "small"
      ? "h-7 w-7"
      : "h-10 w-10";

  return (
    <img
      src={src || FALLBACK_AVATAR}
      alt={name || "User"}
      onError={(e) => {
        e.currentTarget.src = FALLBACK_AVATAR;
      }}
      className={`${sizeClass} shrink-0 rounded-full border border-white/30 object-cover shadow-sm`}
    />
  );
}

export default function PostCard({
  post,
  user,
  onNavigate,
  onReact,
  onCommentAdded,
  onDelete,
}) {
  const { t } = useTranslation();
  const { isDark } = useTheme();
  const shouldReduceMotion = useReducedMotion();

  // UI state
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [comments, setComments] = useState(post.comments || []);

  const [editing, setEditing] = useState(false);
  const [editCaption, setEditCaption] = useState(post.caption || "");
  const [editSubmitting, setEditSubmitting] = useState(false);

  const [deleting, setDeleting] = useState(false);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);

  const [selectedImage, setSelectedImage] = useState(null);
  const [imageIndex, setImageIndex] = useState(0);

  // Sync post updates from parent
  useEffect(() => {
    setComments(post.comments || []);
  }, [post.comments]);

  useEffect(() => {
    setEditCaption(post.caption || "");
  }, [post.caption]);

  // Theme styles
  const cardClass = isDark
    ? "glass-panel border-white/15"
    : "glass-card-light border-emerald-200/60";

  const subtleClass = isDark
    ? "bg-white/[0.045] border-white/10"
    : "bg-emerald-50/60 border-emerald-100";

  const mutedButtonClass = isDark
    ? "border-white/10 bg-white/[0.06] text-slate-300 hover:bg-white/10"
    : "border-emerald-100 bg-white/70 text-emerald-700 hover:bg-emerald-50";

  // Reactions
  const hasLiked = post.reactions?.like?.includes(user?.id);
  const hasCelebrated = post.reactions?.celebrate?.includes(user?.id);
  const hasInsight = post.reactions?.insightful?.includes(user?.id);

  const isOwner = post.userId === user?.id;
  const isAdmin = user?.role === "admin";
  const canEditDelete = isOwner || isAdmin;

  const totalReactions =
    (post.reactions?.like?.length || 0) +
    (post.reactions?.celebrate?.length || 0) +
    (post.reactions?.insightful?.length || 0);

  const handlePostComment = async (e) => {
    e.preventDefault();

    if (!commentText.trim() || commentSubmitting) return;

    setCommentSubmitting(true);

    try {
      const res = await api.post(
        `/posts/${post.id}/comments`,
        {
          text: commentText.trim(),
        }
      );

      const updatedComments = res.data.post.comments || [];

      setComments(updatedComments);
      setCommentText("");

      onCommentAdded?.(post.id, res.data.post);
    } catch (err) {
      console.error("Failed to post comment:", err);
    } finally {
      setCommentSubmitting(false);
    }
  };

  // Edit post
  const handleSaveEdit = async (e) => {
    e.preventDefault();

    if (!editCaption.trim() || editSubmitting) return;

    setEditSubmitting(true);

    try {
      const res = await api.patch(`/posts/${post.id}`, {
        caption: editCaption.trim(),
      });

      const updated = res.data.post;

      onCommentAdded?.(post.id, updated);

      setEditing(false);
    } catch (err) {
      console.error("Failed to edit post:", err);

      alert(
        err.response?.data?.error?.message ||
          "Failed to edit post"
      );
    } finally {
      setEditSubmitting(false);
    }
  };

  // Cancel edit
  const handleCancelEdit = () => {
    setEditing(false);
    setEditCaption(post.caption || "");
  };

  // Delete post
  const handleDelete = () => {
    setDeleting(true);
  };

  const confirmDelete = async () => {
    if (deleteSubmitting) return;

    setDeleteSubmitting(true);

    try {
      await api.delete(`/posts/${post.id}`);
      onDelete?.(post.id);
      setDeleting(false);
    } catch (err) {
      console.error("Failed to delete post:", err);

      alert(
        err.response?.data?.error?.message ||
          "Failed to delete post"
      );
    } finally {
      setDeleteSubmitting(false);
    }
  };

  // Open image viewer
  const openImage = (url, index) => {
    setSelectedImage(url);
    setImageIndex(index);
  };

  const closeImage = () => {
    setSelectedImage(null);
  };

  const navigateImage = (direction) => {
    const photos = post.photos || [];

    if (!photos.length) return;

    const nextIndex =
      (imageIndex + direction + photos.length) % photos.length;

    setImageIndex(nextIndex);
    setSelectedImage(photos[nextIndex]);
  };

  // Reaction button component
  const ReactionButton = ({
    id,
    active,
    emoji,
    label,
    count,
    onClick,
    activeClass,
  }) => (
    <motion.button
      id={id}
      type="button"
      onClick={onClick}
      whileHover={
        shouldReduceMotion ? undefined : { scale: 1.07, y: -2 }
      }
      whileTap={
        shouldReduceMotion ? undefined : { scale: 0.9 }
      }
      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-black transition-colors ${
        active
          ? activeClass
          : mutedButtonClass
      }`}
      aria-pressed={!!active}
      aria-label={`${label}: ${count}`}
    >
      <motion.span
        key={active ? "active" : "inactive"}
        initial={
          shouldReduceMotion
            ? false
            : { scale: 0.6, rotate: -15 }
        }
        animate={{ scale: 1, rotate: 0 }}
        transition={{
          type: "spring",
          stiffness: 400,
          damping: 12,
        }}
        className="text-sm"
      >
        {emoji}
      </motion.span>

      <span>{count}</span>
    </motion.button>
  );

  return (
    <>
      <motion.article
        id={`post-card-${post.id}`}
        className={`relative overflow-hidden rounded-3xl border p-4 shadow-lg shadow-black/[0.03] backdrop-blur-xl transition-shadow duration-300 hover:shadow-xl sm:p-5 ${cardClass}`}
        variants={cardVariants}
        initial={shouldReduceMotion ? false : "hidden"}
        whileInView="visible"
        viewport={{
          once: true,
          amount: 0.08,
        }}
        layout={!shouldReduceMotion}
      >
        {/* Decorative accent */}
        <div className="pointer-events-none absolute -right-20 -top-24 h-48 w-48 rounded-full bg-emerald-500/[0.045] blur-3xl" />

        <div className="relative z-10 space-y-4">
          {/* Author Header */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="relative shrink-0">
                <Avatar
                  src={post.userAvatar}
                  name={post.userName}
                />

                {post.userRole === "organization" && (
                  <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-emerald-500 text-[8px] text-white dark:border-slate-900">
                    ✓
                  </span>
                )}
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="max-w-[180px] truncate text-sm font-black text-primary">
                    {post.userName || "Eco Member"}
                  </span>

                  {post.userRole === "organization" && (
                    <span className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[8px] font-black uppercase tracking-wide text-emerald-600 dark:text-emerald-300">
                      Organization
                    </span>
                  )}

                  {post.userRole === "admin" && (
                    <span className="rounded-full border border-purple-500/25 bg-purple-500/10 px-2 py-0.5 text-[8px] font-black uppercase tracking-wide text-purple-600 dark:text-purple-300">
                      Admin
                    </span>
                  )}

                  {post.edited && (
                    <span className="rounded-full border border-stone-500/20 bg-stone-500/10 px-2 py-0.5 text-[8px] font-black uppercase tracking-wide text-muted">
                      {t("post.edited")}
                    </span>
                  )}
                </div>

                <div className="mt-1 flex items-center gap-1.5 text-[10px] font-medium text-muted">
                  <CalendarDays className="h-3 w-3" />

                  <span>
                    {new Date(post.createdAt).toLocaleDateString(
                      undefined,
                      {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      }
                    )}
                  </span>

                  <span className="text-emerald-500/60">•</span>

                  <span>{timeAgo(post.createdAt)}</span>
                </div>
              </div>
            </div>

            {/* Owner Actions */}
            {canEditDelete && (
              <div className="flex shrink-0 items-center gap-1.5">
                <motion.button
                  type="button"
                  onClick={() => {
                    setEditing((prev) => !prev);
                    setEditCaption(post.caption || "");
                  }}
                  whileHover={
                    shouldReduceMotion ? undefined : { scale: 1.08 }
                  }
                  whileTap={
                    shouldReduceMotion ? undefined : { scale: 0.9 }
                  }
                  title={editing ? "Cancel Edit" : t("post.edit")}
                  aria-label={editing ? "Cancel edit" : t("post.edit")}
                  className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-colors ${
                    editing
                      ? "border-amber-500/30 bg-amber-500/10 text-amber-500"
                      : mutedButtonClass
                  }`}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </motion.button>

                <motion.button
                  type="button"
                  onClick={handleDelete}
                  whileHover={
                    shouldReduceMotion ? undefined : { scale: 1.08 }
                  }
                  whileTap={
                    shouldReduceMotion ? undefined : { scale: 0.9 }
                  }
                  title={t("post.delete")}
                  aria-label={t("post.delete")}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-500/20 bg-rose-500/5 text-rose-500 transition-colors hover:bg-rose-500/15"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </motion.button>
              </div>
            )}
          </div>

          {/* Edit Form */}
          <AnimatePresence mode="wait">
            {editing ? (
              <motion.form
                key="edit-form"
                onSubmit={handleSaveEdit}
                initial={
                  shouldReduceMotion
                    ? false
                    : { opacity: 0, height: 0, y: 8 }
                }
                animate={{ opacity: 1, height: "auto", y: 0 }}
                exit={{ opacity: 0, height: 0, y: -8 }}
                className="overflow-hidden space-y-3"
              >
                <div className="flex items-center gap-2 text-xs font-black text-emerald-600 dark:text-emerald-300">
                  <Pencil className="h-3.5 w-3.5" />
                  Edit your post
                </div>

                <textarea
                  value={editCaption}
                  onChange={(e) => setEditCaption(e.target.value)}
                  rows={4}
                  maxLength={2000}
                  className={`w-full resize-y rounded-2xl border p-4 text-sm font-medium leading-relaxed outline-none transition-all focus:ring-4 focus:ring-emerald-500/10 ${
                    isDark
                      ? "border-white/10 bg-white/[0.04] text-white placeholder:text-slate-500 focus:border-emerald-400/50"
                      : "border-emerald-100 bg-white/80 text-slate-800 placeholder:text-slate-400 focus:border-emerald-400"
                  }`}
                  autoFocus
                />

                <div className="flex items-center justify-between gap-3">
                  <span className="text-[10px] font-medium text-muted">
                    {editCaption.length}/2000 characters
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCancelEdit}
                      disabled={editSubmitting}
                      className={`rounded-xl border px-4 py-2 text-xs font-bold transition-colors disabled:opacity-50 ${mutedButtonClass}`}
                    >
                      Cancel
                    </button>

                    <motion.button
                      type="submit"
                      disabled={
                        !editCaption.trim() || editSubmitting
                      }
                      whileHover={
                        shouldReduceMotion
                          ? undefined
                          : { scale: 1.04 }
                      }
                      whileTap={
                        shouldReduceMotion
                          ? undefined
                          : { scale: 0.96 }
                      }
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-2 text-xs font-black text-white shadow-md shadow-emerald-600/20 disabled:opacity-50"
                    >
                      {editSubmitting ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Check className="h-3.5 w-3.5" />
                      )}
                      {editSubmitting ? "Saving..." : "Save Changes"}
                    </motion.button>
                  </div>
                </div>
              </motion.form>
            ) : (
              <motion.div
                key="post-content"
                initial={
                  shouldReduceMotion
                    ? false
                    : { opacity: 0, y: 5 }
                }
                animate={{ opacity: 1, y: 0 }}
                className="space-y-3"
              >
                <p className="whitespace-pre-line break-words text-sm font-medium leading-7 text-primary">
                  {post.caption}
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Linked Event */}
          {post.linkedEventId && (
            <motion.button
              type="button"
              onClick={() =>
                onNavigate?.(`/events/${post.linkedEventId}`)
              }
              whileHover={
                shouldReduceMotion ? undefined : { x: 4 }
              }
              className={`inline-flex max-w-full items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-black transition-colors ${
                isDark
                  ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/15"
                  : "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
              }`}
            >
              <TreePine className="h-4 w-4 shrink-0 text-emerald-500" />

              <span className="truncate">
                {post.linkedEventTitle || "View Linked Eco-Event"}
              </span>

              <ExternalLink className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
            </motion.button>
          )}

          {/* Photos */}
          {post.photos?.length > 0 && (
            <div
              className={`grid gap-2 overflow-hidden rounded-2xl ${
                post.photos.length === 1
                  ? "grid-cols-1"
                  : post.photos.length === 2
                    ? "grid-cols-2"
                    : "grid-cols-2"
              }`}
            >
              {post.photos.map((imgUrl, idx) => (
                <motion.button
                  type="button"
                  key={`${imgUrl}-${idx}`}
                  onClick={() => openImage(imgUrl, idx)}
                  whileHover={
                    shouldReduceMotion
                      ? undefined
                      : { scale: 1.015 }
                  }
                  whileTap={
                    shouldReduceMotion
                      ? undefined
                      : { scale: 0.98 }
                  }
                  className={`group relative overflow-hidden rounded-2xl border text-left ${
                    isDark
                      ? "border-white/10 bg-white/5"
                      : "border-emerald-100 bg-emerald-50"
                  } ${
                    post.photos.length === 1
                      ? "h-64 sm:h-96"
                      : "h-40 sm:h-52"
                  }`}
                  aria-label={`View post photo ${idx + 1}`}
                >
                  <img
                    src={imgUrl}
                    alt={`Post photo ${idx + 1}`}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                  />

                  <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors duration-300 group-hover:bg-black/20">
                    <Maximize2 className="h-6 w-6 scale-75 text-white opacity-0 transition-all duration-300 group-hover:scale-100 group-hover:opacity-100" />
                  </div>

                  {post.photos.length > 1 && (
                    <span className="absolute bottom-2 right-2 rounded-lg bg-black/60 px-2 py-1 text-[9px] font-bold text-white backdrop-blur-md">
                      {idx + 1}/{post.photos.length}
                    </span>
                  )}
                </motion.button>
              ))}
            </div>
          )}

          {/* Reaction Summary */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <ReactionButton
                id={`btn-react-like-${post.id}`}
                active={hasLiked}
                emoji="👍"
                label="Like"
                count={post.reactions?.like?.length || 0}
                onClick={() => onReact?.(post.id, "like")}
                activeClass={
                  isDark
                    ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-200"
                    : "border-emerald-300 bg-emerald-100 text-emerald-800"
                }
              />

              <ReactionButton
                id={`btn-react-celebrate-${post.id}`}
                active={hasCelebrated}
                emoji="🎉"
                label="Celebrate"
                count={post.reactions?.celebrate?.length || 0}
                onClick={() => onReact?.(post.id, "celebrate")}
                activeClass={
                  isDark
                    ? "border-amber-500/40 bg-amber-500/15 text-amber-200"
                    : "border-amber-300 bg-amber-100 text-amber-800"
                }
              />

              <ReactionButton
                id={`btn-react-insightful-${post.id}`}
                active={hasInsight}
                emoji="💡"
                label="Insightful"
                count={post.reactions?.insightful?.length || 0}
                onClick={() => onReact?.(post.id, "insightful")}
                activeClass={
                  isDark
                    ? "border-indigo-500/40 bg-indigo-500/15 text-indigo-200"
                    : "border-indigo-300 bg-indigo-100 text-indigo-800"
                }
              />
            </div>

            <motion.button
              id={`btn-toggle-comments-${post.id}`}
              type="button"
              onClick={() => setShowComments((prev) => !prev)}
              whileHover={
                shouldReduceMotion ? undefined : { scale: 1.04 }
              }
              whileTap={
                shouldReduceMotion ? undefined : { scale: 0.95 }
              }
              className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-black transition-colors ${
                showComments
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300"
                  : mutedButtonClass
              }`}
              aria-expanded={showComments}
            >
              <MessageSquare className="h-4 w-4" />
              <span>{comments.length}</span>
              <span className="hidden sm:inline">
                Comments
              </span>
            </motion.button>
          </div>

          {/* Total reactions */}
          {totalReactions > 0 && (
            <div className="flex items-center gap-2 text-[10px] font-semibold text-muted">
              <div className="flex -space-x-1">
                <span className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-emerald-500 text-[9px] dark:border-slate-900">
                  👍
                </span>
                <span className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-amber-400 text-[9px] dark:border-slate-900">
                  🎉
                </span>
                <span className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-indigo-400 text-[9px] dark:border-slate-900">
                  💡
                </span>
              </div>
              {totalReactions} reactions
            </div>
          )}

          {/* Comments */}
          <AnimatePresence initial={false}>
            {showComments && (
              <motion.section
                key="comments-section"
                initial={
                  shouldReduceMotion
                    ? false
                    : { opacity: 0, height: 0, y: 12 }
                }
                animate={{ opacity: 1, height: "auto", y: 0 }}
                exit={{ opacity: 0, height: 0, y: 8 }}
                transition={{
                  duration: 0.3,
                  ease: "easeInOut",
                }}
                className="overflow-hidden border-t border-white/10 pt-4"
              >
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-emerald-500" />
                    <h3 className="text-sm font-black text-primary">
                      Discussion
                    </h3>
                    <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[9px] font-black text-emerald-600 dark:text-emerald-300">
                      {comments.length}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowComments(false)}
                    aria-label="Close comments"
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-muted transition-colors hover:bg-white/10 hover:text-primary"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Comment Form */}
                {user ? (
                  <form
                    onSubmit={handlePostComment}
                    className="mb-5 flex items-start gap-2.5"
                  >
                    <Avatar
                      src={user.avatarUrl || user.avatar}
                      name={user.name}
                      size="small"
                    />

                    <div
                      className={`flex min-w-0 flex-1 items-center gap-2 rounded-2xl border px-3 py-2 transition-all focus-within:border-emerald-500/50 focus-within:ring-4 focus-within:ring-emerald-500/10 ${
                        isDark
                          ? "border-white/10 bg-white/[0.05]"
                          : "border-emerald-100 bg-white/80"
                      }`}
                    >
                      <input
                        type="text"
                        value={commentText}
                        onChange={(e) =>
                          setCommentText(e.target.value)
                        }
                        placeholder={t(
                          "pages.feed.commentPlaceholder"
                        )}
                        className="min-w-0 flex-1 bg-transparent text-xs font-medium text-primary outline-none placeholder:text-muted"
                        disabled={commentSubmitting}
                        maxLength={1000}
                      />

                      <motion.button
                        type="submit"
                        disabled={
                          !commentText.trim() || commentSubmitting
                        }
                        whileTap={
                          shouldReduceMotion
                            ? undefined
                            : { scale: 0.85 }
                        }
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
                        aria-label="Send comment"
                      >
                        {commentSubmitting ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Send className="h-3.5 w-3.5" />
                        )}
                      </motion.button>
                    </div>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNavigate?.("/login")}
                    className="mb-4 rounded-xl bg-emerald-500/10 px-3 py-2 text-xs font-bold text-emerald-600 transition-colors hover:bg-emerald-500/20 dark:text-emerald-300"
                  >
                    {t("pages.feed.loginToComment")}
                  </button>
                )}

                {/* Comment List */}
                {comments.length > 0 ? (
                  <div className="space-y-3">
                    <AnimatePresence initial={false}>
                      {comments.map((comment) => (
                        <motion.div
                          key={comment.id}
                          variants={commentVariants}
                          initial={
                            shouldReduceMotion ? false : "hidden"
                          }
                          animate="visible"
                          exit="exit"
                          className="flex items-start gap-2.5"
                        >
                          <Avatar
                            src={comment.userAvatar}
                            name={comment.userName}
                            size="small"
                          />

                          <div
                            className={`min-w-0 flex-1 rounded-2xl border px-3.5 py-2.5 ${
                              isDark
                                ? "border-white/10 bg-white/[0.045]"
                                : "border-emerald-100 bg-white/70"
                            }`}
                          >
                            <div className="mb-1 flex flex-wrap items-center gap-2">
                              <span className="text-[11px] font-black text-primary">
                                {comment.userName || "Eco Member"}
                              </span>

                              <span className="text-[9px] font-medium text-muted">
                                {timeAgo(comment.createdAt)}
                              </span>
                            </div>

                            <p className="break-words text-xs font-medium leading-relaxed text-primary">
                              {comment.text}
                            </p>
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                ) : (
                  <motion.div
                    initial={
                      shouldReduceMotion
                        ? false
                        : { opacity: 0 }
                    }
                    animate={{ opacity: 1 }}
                    className="rounded-2xl border border-dashed border-emerald-500/20 px-4 py-7 text-center"
                  >
                    <MessageSquare className="mx-auto mb-2 h-6 w-6 text-emerald-500/40" />

                    <p className="text-xs font-bold text-muted">
                      {t("pages.feed.noComments")}
                    </p>
                  </motion.div>
                )}
              </motion.section>
            )}
          </AnimatePresence>
        </div>
      </motion.article>

      {/* Image Lightbox */}
      <AnimatePresence>
        {selectedImage && (
          <motion.div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeImage}
          >
            <motion.button
              type="button"
              onClick={closeImage}
              className="absolute right-4 top-4 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md transition-colors hover:bg-white/20"
              aria-label="Close image viewer"
            >
              <X className="h-5 w-5" />
            </motion.button>

            <motion.div
              className="absolute left-4 top-5 text-xs font-bold text-white/70"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              {imageIndex + 1} / {post.photos.length}
            </motion.div>

            {post.photos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigateImage(-1);
                  }}
                  className="absolute left-3 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 sm:left-6"
                  aria-label="Previous image"
                >
                  ‹
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigateImage(1);
                  }}
                  className="absolute right-3 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 sm:right-6"
                  aria-label="Next image"
                >
                  ›
                </button>
              </>
            )}

            <motion.img
              key={selectedImage}
              src={selectedImage}
              alt={`Post image ${imageIndex + 1}`}
              initial={
                shouldReduceMotion
                  ? false
                  : { opacity: 0, scale: 0.92 }
              }
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[85vh] max-w-full rounded-xl object-contain shadow-2xl"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation */}
      <ConfirmModal
        isOpen={deleting}
        onClose={() => {
          if (!deleteSubmitting) setDeleting(false);
        }}
        onConfirm={confirmDelete}
        title={t("confirmModal.deletePostTitle")}
        message={t("confirmModal.deletePostMessage")}
        confirmText={
          deleteSubmitting
            ? "Deleting..."
            : t("confirmModal.confirm")
        }
        cancelText={t("confirmModal.cancel")}
        variant="danger"
      />
    </>
  );
}
