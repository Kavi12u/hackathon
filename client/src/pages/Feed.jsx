
import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import api, { uploadFiles } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import PostCard from "../components/PostCard";

import {
  Flame,
  Send,
  Image as ImageIcon,
  Link as LinkIcon,
  X,
  Sparkles,
  Leaf,
  Users,
  Camera,
  LogIn,
  RefreshCw,
  ImagePlus,
} from "lucide-react";

const MAX_IMAGES = 4;

const FALLBACK_AVATAR =
  "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100";

const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const fadeUpVariants = {
  hidden: {
    opacity: 0,
    y: 24,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.55,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

const postVariants = {
  hidden: {
    opacity: 0,
    y: 24,
    scale: 0.98,
  },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.45,
      ease: [0.22, 1, 0.36, 1],
    },
  },
  exit: {
    opacity: 0,
    scale: 0.96,
    y: -12,
    transition: {
      duration: 0.2,
    },
  },
};

export default function Feed() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const onNavigate = navigate;

  const { user, isAuthenticated } = useAuth();
  const { isDark } = useTheme();
  const shouldReduceMotion = useReducedMotion();

  const fileInputRef = useRef(null);

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [joinedEvents, setJoinedEvents] = useState([]);

  // Composer state
  const [caption, setCaption] = useState("");
  const [linkedEventId, setLinkedEventId] = useState("");
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const motionContainer = shouldReduceMotion
    ? {}
    : {
        initial: "hidden",
        animate: "visible",
        variants: containerVariants,
      };

  const motionItem = shouldReduceMotion
    ? {}
    : {
        variants: fadeUpVariants,
      };

  // Theme classes
  const cardClass = isDark
    ? "glass-panel border-white/15"
    : "glass-card-light border-emerald-200/60";

  const inputClass = isDark
    ? "bg-white/[0.04] border-white/10 text-white placeholder:text-slate-400 focus:border-emerald-400/50"
    : "bg-white/70 border-emerald-100 text-slate-800 placeholder:text-slate-400 focus:border-emerald-400";

  // Fetch posts
  const fetchPosts = async () => {
    try {
      setLoading(true);
      const res = await api.get("/posts");
      setPosts(res.data.posts || []);
    } catch (err) {
      console.error("Failed to load feed posts:", err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch events user has joined or created
  const fetchJoinedEvents = async () => {
    if (!isAuthenticated) {
      setJoinedEvents([]);
      return;
    }

    try {
      const res = await api.get("/events");

      const userJoined = (res.data.events || []).filter(
        (event) =>
          event.isJoined || event.createdBy === user?.id
      );

      setJoinedEvents(userJoined);
    } catch (err) {
      console.warn("Failed to fetch events for composer:", err);
    }
  };

  useEffect(() => {
    fetchPosts();
    fetchJoinedEvents();
  }, [isAuthenticated, user?.id]);

  // Handle image selection
  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []);

    const remainingSlots = MAX_IMAGES - selectedFiles.length;
    const validFiles = files
      .filter((file) => file.type.startsWith("image/"))
      .slice(0, remainingSlots);

    setSelectedFiles((prev) =>
      [...prev, ...validFiles].slice(0, MAX_IMAGES)
    );

    setErrorMsg("");

    // Allow selecting the same file again
    e.target.value = "";
  };

  // Remove individual image
  const handleRemoveFile = (index) => {
    setSelectedFiles((prev) =>
      prev.filter((_, i) => i !== index)
    );
  };

  // Submit post
  const handleSubmitPost = async (e) => {
    e.preventDefault();

    if (!caption.trim() || uploading) return;

    if (!isAuthenticated) {
      onNavigate("/login");
      return;
    }

    setUploading(true);
    setErrorMsg("");

    try {
      let uploadedPhotoUrls = [];

      if (selectedFiles.length > 0) {
        uploadedPhotoUrls = await uploadFiles(selectedFiles);
      }

      const res = await api.post("/posts", {
        caption: caption.trim(),
        linkedEventId: linkedEventId || null,
        photos: uploadedPhotoUrls,
      });

      if (res.data.post) {
        setPosts((prev) => [res.data.post, ...prev]);
      }

      setCaption("");
      setLinkedEventId("");
      setSelectedFiles([]);
    } catch (err) {
      console.error("Failed to publish post:", err);

      setErrorMsg(
        err.response?.data?.error?.message ||
          "Failed to publish post. Please try again."
      );
    } finally {
      setUploading(false);
    }
  };

  // React to post
  const handleReact = async (postId, type) => {
    if (!isAuthenticated) {
      onNavigate("/login");
      return;
    }

    try {
      const res = await api.post(`/posts/${postId}/react`, {
        type,
      });

      setPosts((prev) =>
        prev.map((post) =>
          post.id === postId
            ? {
                ...post,
                reactions: res.data.reactions,
              }
            : post
        )
      );
    } catch (err) {
      console.error("Failed to react to post:", err);
    }
  };

  // Update comments
  const handleCommentAdded = (postId, updatedPost) => {
    setPosts((prev) =>
      prev.map((post) =>
        post.id === postId
          ? { ...post, ...updatedPost }
          : post
      )
    );
  };

  // Remove deleted post
  const handleDeletePost = (postId) => {
    setPosts((prev) =>
      prev.filter((post) => post.id !== postId)
    );
  };

  return (
    <motion.main
      className="mx-auto w-full max-w-2xl space-y-6 pb-10 sm:space-y-7"
      {...motionContainer}
    >
      {/* Header */}
      <motion.header
        className="relative overflow-hidden rounded-3xl border border-emerald-500/15 bg-gradient-to-br from-emerald-950 via-teal-950 to-slate-950 p-5 shadow-xl shadow-emerald-950/10 sm:p-7"
        {...motionItem}
      >
        {/* Background decoration */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <motion.div
            className="absolute -right-16 -top-24 h-64 w-64 rounded-full bg-emerald-400/15 blur-[80px]"
            animate={
              shouldReduceMotion
                ? undefined
                : {
                    x: [0, -20, 0],
                    y: [0, 15, 0],
                    scale: [1, 1.15, 1],
                  }
            }
            transition={{
              duration: 12,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />

          <div className="absolute inset-0 opacity-[0.06] [background-image:radial-gradient(#fff_1px,transparent_1px)] [background-size:22px_22px]" />
        </div>

        <div className="relative z-10 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-400/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.18em] text-emerald-200">
              <Sparkles className="h-3 w-3" />
              Eco Link Community
            </div>

            <h1 className="flex items-center gap-2 text-xl font-black tracking-tight text-white sm:text-2xl">
              <Flame className="h-6 w-6 shrink-0 text-orange-400" />
              <span>{t("pages.feed.title")}</span>
            </h1>

            <p className="mt-2 max-w-sm text-xs leading-relaxed text-emerald-50/65 sm:text-sm">
              {t("pages.feed.subtitle")}
            </p>
          </div>

          <motion.div
            className="hidden h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-emerald-300/20 bg-emerald-300/10 sm:flex"
            animate={
              shouldReduceMotion
                ? undefined
                : {
                    y: [0, -5, 0],
                    rotate: [0, 4, 0],
                  }
            }
            transition={{
              duration: 4,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          >
            <Leaf className="h-8 w-8 text-emerald-300" />
          </motion.div>
        </div>

        <div className="absolute bottom-0 left-0 h-[2px] w-full bg-gradient-to-r from-transparent via-emerald-400/60 to-transparent" />
      </motion.header>

      {/* Composer */}
      <AnimatePresence mode="wait">
        {isAuthenticated ? (
          <motion.section
            key="authenticated-composer"
            className={`overflow-hidden rounded-3xl border p-4 shadow-lg shadow-black/[0.03] backdrop-blur-xl sm:p-5 ${cardClass}`}
            variants={postVariants}
            initial={shouldReduceMotion ? false : "hidden"}
            animate="visible"
            exit="exit"
          >
            <form onSubmit={handleSubmitPost} className="space-y-4">
              {/* Composer top */}
              <div className="flex items-center gap-3">
                <div className="relative shrink-0">
                  <img
                    src={user?.avatar || FALLBACK_AVATAR}
                    alt={user?.name || "User"}
                    className="h-11 w-11 rounded-full border-2 border-emerald-500/30 object-cover shadow-sm"
                    onError={(e) => {
                      e.currentTarget.src = FALLBACK_AVATAR;
                    }}
                  />

                  <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-emerald-500 dark:border-slate-900" />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-black text-primary">
                    {user?.name || "Eco Member"}
                  </p>
                  <p className="mt-0.5 text-[10px] font-semibold text-muted">
                    Share something positive with the community
                  </p>
                </div>

                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500">
                  <Sparkles className="h-4 w-4" />
                </div>
              </div>

              {/* Caption */}
              <div className="relative">
                <textarea
                  id="input-post-caption"
                  rows={4}
                  maxLength={2000}
                  placeholder="Share your latest eco action, volunteer experience, or conservation photo..."
                  value={caption}
                  onChange={(e) => {
                    setCaption(e.target.value);
                    if (errorMsg) setErrorMsg("");
                  }}
                  className={`w-full resize-y rounded-2xl border p-4 text-sm font-medium leading-relaxed outline-none transition-all duration-300 focus:ring-4 focus:ring-emerald-500/10 ${inputClass}`}
                />

                <div className="pointer-events-none absolute bottom-3 right-3 text-[10px] font-bold text-muted">
                  {caption.length}/2000
                </div>
              </div>

              {/* Linked Event */}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className={`flex min-w-0 items-center gap-2 rounded-xl border px-3 py-2.5 ${inputClass}`}>
                  <LinkIcon className="h-4 w-4 shrink-0 text-emerald-500" />

                  <select
                    id="select-post-linked-event"
                    value={linkedEventId}
                    onChange={(e) => setLinkedEventId(e.target.value)}
                    className="w-full min-w-0 cursor-pointer bg-transparent text-xs font-bold text-primary outline-none"
                  >
                    <option value="">
                      Link an Eco-Event (Optional)
                    </option>

                    {joinedEvents.map((event) => (
                      <option key={event.id} value={event.id}>
                        {event.title}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Upload button */}
                <div className="flex items-center gap-2">
                  <input
                    ref={fileInputRef}
                    id="input-post-photos"
                    type="file"
                    multiple
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleFileChange}
                    className="hidden"
                  />

                  <motion.button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={selectedFiles.length >= MAX_IMAGES}
                    whileHover={
                      shouldReduceMotion ? undefined : { scale: 1.04 }
                    }
                    whileTap={
                      shouldReduceMotion ? undefined : { scale: 0.96 }
                    }
                    className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-2.5 text-xs font-black text-emerald-600 transition-colors hover:bg-emerald-500/15 disabled:cursor-not-allowed disabled:opacity-40 dark:text-emerald-300"
                  >
                    <ImagePlus className="h-4 w-4" />
                    Add Photos
                    <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[9px]">
                      {selectedFiles.length}/{MAX_IMAGES}
                    </span>
                  </motion.button>
                </div>
              </div>

              {/* Selected image previews */}
              <AnimatePresence>
                {selectedFiles.length > 0 && (
                  <motion.div
                    className="space-y-3"
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-xs font-black text-primary">
                        <Camera className="h-4 w-4 text-emerald-500" />
                        Selected Photos
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedFiles([])}
                        className="text-[10px] font-bold text-rose-500 transition-colors hover:text-rose-600"
                      >
                        Remove all
                      </button>
                    </div>

                    <div className="grid grid-cols-4 gap-2">
                      {selectedFiles.map((file, index) => (
                        <motion.div
                          key={`${file.name}-${file.lastModified}-${index}`}
                          layout={!shouldReduceMotion}
                          initial={
                            shouldReduceMotion
                              ? false
                              : { opacity: 0, scale: 0.8 }
                          }
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.7 }}
                          className="group relative aspect-square overflow-hidden rounded-xl border border-emerald-500/20 bg-emerald-500/5"
                        >
                          <img
                            src={URL.createObjectURL(file)}
                            alt={`Selected upload ${index + 1}`}
                            className="h-full w-full object-cover"
                          />

                          <button
                            type="button"
                            onClick={() => handleRemoveFile(index)}
                            aria-label={`Remove image ${index + 1}`}
                            className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-black/65 text-white opacity-100 transition-all hover:bg-rose-500 sm:opacity-0 sm:group-hover:opacity-100"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>

                          <span className="absolute bottom-1 left-1 rounded-md bg-black/60 px-1.5 py-0.5 text-[9px] font-bold text-white">
                            {index + 1}
                          </span>
                        </motion.div>
                      ))}
                    </div>

                    <p className="text-[10px] font-medium text-muted">
                      Up to {MAX_IMAGES} images can be attached to one post.
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Error */}
              <AnimatePresence>
                {errorMsg && (
                  <motion.div
                    role="alert"
                    initial={
                      shouldReduceMotion
                        ? false
                        : { opacity: 0, height: 0, y: -5 }
                    }
                    animate={{ opacity: 1, height: "auto", y: 0 }}
                    exit={{ opacity: 0, height: 0, y: -5 }}
                    className="overflow-hidden"
                  >
                    <p className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-xs font-semibold text-rose-500">
                      {errorMsg}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Submit */}
              <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-4">
                <div className="hidden items-center gap-1.5 text-[10px] font-semibold text-muted sm:flex">
                  <Leaf className="h-3.5 w-3.5 text-emerald-500" />
                  Every action makes a difference.
                </div>

                <motion.button
                  id="btn-submit-post"
                  type="submit"
                  disabled={!caption.trim() || uploading}
                  whileHover={
                    shouldReduceMotion || uploading
                      ? undefined
                      : { scale: 1.03, y: -2 }
                  }
                  whileTap={
                    shouldReduceMotion ? undefined : { scale: 0.96 }
                  }
                  className="ml-auto inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-500/30 bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-2.5 text-xs font-black text-white shadow-lg shadow-emerald-600/20 transition-all hover:shadow-emerald-600/30 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
                >
                  {uploading ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      Sharing...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      Share Post
                    </>
                  )}
                </motion.button>
              </div>
            </form>
          </motion.section>
        ) : (
          <motion.section
            key="guest-composer"
            className={`relative overflow-hidden rounded-3xl border p-6 text-center shadow-lg ${cardClass}`}
            variants={postVariants}
            initial={shouldReduceMotion ? false : "hidden"}
            animate="visible"
            exit="exit"
          >
            <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-emerald-500/10 blur-3xl" />

            <div className="relative z-10">
              <motion.div
                className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-500"
                animate={
                  shouldReduceMotion
                    ? undefined
                    : { y: [0, -5, 0] }
                }
                transition={{
                  duration: 3,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              >
                <Users className="h-7 w-7" />
              </motion.div>

              <h2 className="text-base font-black text-primary">
                Be Part of the Community
              </h2>

              <p className="mx-auto mt-2 max-w-sm text-xs leading-relaxed text-muted">
                Join the Eco Link community to share your eco-action updates and photos!
              </p>

              <motion.button
                type="button"
                onClick={() => onNavigate("/login")}
                whileHover={
                  shouldReduceMotion ? undefined : { scale: 1.04, y: -2 }
                }
                whileTap={
                  shouldReduceMotion ? undefined : { scale: 0.96 }
                }
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-2.5 text-xs font-black text-white shadow-lg shadow-emerald-600/20"
              >
                <LogIn className="h-4 w-4" />
                Log In to Post
              </motion.button>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Feed heading */}
      <motion.div
        className="flex items-center justify-between px-1"
        {...motionItem}
      >
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-emerald-600 dark:text-emerald-400">
            Community Updates
          </p>
          <h2 className="mt-1 text-lg font-black tracking-tight text-primary">
            Latest Posts
          </h2>
        </div>

        {!loading && (
          <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 text-[10px] font-black text-emerald-600 dark:text-emerald-300">
            {posts.length} POSTS
          </span>
        )}
      </motion.div>

      {/* Posts Feed List */}
      <section className="space-y-4">
        {/* Loading Skeleton */}
        {loading ? (
          <div className="space-y-4" aria-label="Loading posts">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className={`overflow-hidden rounded-2xl border p-4 ${cardClass}`}
              >
                <div className="flex animate-pulse items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-emerald-500/10" />

                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-32 rounded-full bg-emerald-500/10" />
                    <div className="h-2 w-20 rounded-full bg-emerald-500/10" />
                  </div>
                </div>

                <div className="mt-5 animate-pulse space-y-3">
                  <div className="h-3 w-full rounded-full bg-emerald-500/10" />
                  <div className="h-3 w-4/5 rounded-full bg-emerald-500/10" />
                  <div className="h-36 rounded-xl bg-emerald-500/10" />
                </div>
              </div>
            ))}
          </div>
        ) : posts.length === 0 ? (
          /* Empty State */
          <motion.div
            className={`rounded-3xl border px-6 py-14 text-center shadow-sm ${cardClass}`}
            initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <motion.div
              className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-500"
              animate={
                shouldReduceMotion
                  ? undefined
                  : {
                      y: [0, -6, 0],
                      rotate: [0, 4, 0],
                    }
              }
              transition={{
                duration: 4,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            >
              <Flame className="h-8 w-8" />
            </motion.div>

            <h3 className="text-base font-black text-primary">
              No community posts yet
            </h3>

            <p className="mx-auto mt-2 max-w-xs text-xs leading-relaxed text-muted">
              Be the first to share an environmental update and inspire others!
            </p>

            {isAuthenticated && (
              <button
                type="button"
                onClick={() =>
                  document
                    .getElementById("input-post-caption")
                    ?.focus()
                }
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-500/10 px-4 py-2.5 text-xs font-black text-emerald-600 transition-colors hover:bg-emerald-500/20 dark:text-emerald-300"
              >
                <Send className="h-3.5 w-3.5" />
                Create First Post
              </button>
            )}
          </motion.div>
        ) : (
          /* Posts */
          <motion.div
            className="space-y-4"
            initial={shouldReduceMotion ? false : "hidden"}
            animate="visible"
            variants={containerVariants}
          >
            <AnimatePresence initial={false}>
              {posts.map((post) => (
                <motion.div
                  key={post.id}
                  layout={!shouldReduceMotion}
                  variants={postVariants}
                  initial={shouldReduceMotion ? false : "hidden"}
                  animate="visible"
                  exit="exit"
                >
                  <PostCard
                    post={post}
                    user={user}
                    onNavigate={onNavigate}
                    onReact={handleReact}
                    onCommentAdded={handleCommentAdded}
                    onDelete={handleDeletePost}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </section>
    </motion.main>
  );
}
