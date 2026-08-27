import { useNavigate } from "react-router-dom";
import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import api, { uploadFiles } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import PostCard from "../components/PostCard";
import {
  Flame,
  Send,
  Image as ImageIcon,
  Link as LinkIcon,
} from "lucide-react";

export default function Feed() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const onNavigate = navigate;
  const { user, isAuthenticated } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [joinedEvents, setJoinedEvents] = useState([]);

  // Composer state
  const [caption, setCaption] = useState("");
  const [linkedEventId, setLinkedEventId] = useState("");
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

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

  const fetchJoinedEvents = async () => {
    if (!isAuthenticated) return;
    try {
      const res = await api.get("/events");
      const userJoined = (res.data.events || []).filter((e) => e.isJoined || e.createdBy === user?.id);
      setJoinedEvents(userJoined);
    } catch (err) {
      console.warn("Failed to fetch events for composer:", err);
    }
  };

  useEffect(() => {
    fetchPosts();
    fetchJoinedEvents();
  }, [isAuthenticated, user?.id]);

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []).slice(0, 4);
    setSelectedFiles(files);
  };

  const handleSubmitPost = async (e) => {
    e.preventDefault();
    if (!caption.trim()) return;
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

      setPosts((prev) => [res.data.post, ...prev]);
      setCaption("");
      setLinkedEventId("");
      setSelectedFiles([]);
    } catch (err) {
      console.error("Failed to publish post:", err);
      setErrorMsg(err.response?.data?.error?.message || "Failed to publish post.");
    } finally {
      setUploading(false);
    }
  };

  const handleReact = async (postId, type) => {
    if (!isAuthenticated) {
      onNavigate("/login");
      return;
    }

    try {
      const res = await api.post(`/posts/${postId}/react`, { type });
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, reactions: res.data.reactions } : p))
      );
    } catch (err) {
      console.error("Failed to react to post:", err);
    }
  };

  const handleCommentAdded = (postId, updatedPost) => {
    setPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, comments: updatedPost.comments } : p))
    );
  };

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Flame className="w-5 h-5 text-emerald-600" />
            <span>{t("pages.feed.title")}</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {t("pages.feed.subtitle")}
          </p>
        </div>
      </div>

      {/* Composer (Logged In) */}
      {isAuthenticated ? (
        <div className="glass-panel p-4 sm:p-5 rounded-2xl shadow-xl space-y-3.5">
          <div className="flex items-start gap-3">
            <img
              src={
                user?.avatar ||
                "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100"
              }
              alt={user?.name}
              className="w-10 h-10 rounded-full object-cover border border-white/80 shadow-2xs shrink-0"
            />
            <div className="flex-1 space-y-3">
              <textarea
                id="input-post-caption"
                rows={3}
                placeholder="Share your latest eco action, volunteer experience, or conservation photo..."
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                className="w-full p-3 text-xs glass-input rounded-xl focus:outline-hidden leading-relaxed font-medium text-slate-900"
              />

              {/* Linked Event Picker & Photo Select */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-0.5">
                {/* Linked Event Select */}
                <div className="flex items-center gap-1.5 glass-card-subtle px-2.5 py-1.5 rounded-xl border border-white/80 max-w-xs text-xs">
                  <LinkIcon className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <select
                    id="select-post-linked-event"
                    value={linkedEventId}
                    onChange={(e) => setLinkedEventId(e.target.value)}
                    className="bg-transparent text-[11px] font-bold text-slate-800 focus:outline-hidden truncate w-full cursor-pointer"
                  >
                    <option value="">Link an Eco-Event (Optional)</option>
                    {joinedEvents.map((evt) => (
                      <option key={evt.id} value={evt.id}>
                        {evt.title}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Photo Upload Trigger */}
                <label className="cursor-pointer inline-flex items-center gap-1.5 text-xs font-black text-slate-700 hover:text-emerald-800 glass-pill px-3 py-1.5 rounded-xl transition-all hover:bg-white/90">
                  <ImageIcon className="w-3.5 h-3.5 text-emerald-600" />
                  <span>
                    {selectedFiles.length > 0 ? `${selectedFiles.length} photo(s)` : "Add Photos"}
                  </span>
                  <input
                    id="input-post-photos"
                    type="file"
                    multiple
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              </div>

              {selectedFiles.length > 0 && (
                <div className="text-[11px] text-emerald-950 font-bold flex items-center justify-between bg-emerald-500/15 backdrop-blur-xs p-2.5 rounded-xl border border-emerald-500/30">
                  <span>{selectedFiles.length} photo(s) attached (≤4 images allowed)</span>
                  <button
                    type="button"
                    onClick={() => setSelectedFiles([])}
                    className="text-slate-500 hover:text-slate-800 font-black"
                  >
                    Clear
                  </button>
                </div>
              )}

              {errorMsg && (
                <p className="text-xs text-rose-800 font-semibold bg-rose-500/15 backdrop-blur-xs border border-rose-500/30 p-2.5 rounded-xl">
                  {errorMsg}
                </p>
              )}

              <div className="flex justify-end pt-1">
                <button
                  id="btn-submit-post"
                  onClick={handleSubmitPost}
                  disabled={!caption.trim() || uploading}
                  className="px-5 py-2 rounded-xl text-xs font-black bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white disabled:opacity-50 flex items-center gap-1.5 shadow-md shadow-emerald-600/20 border border-emerald-400/30 transition-all active:scale-98"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{uploading ? "Sharing..." : "Share Post"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="glass-panel border border-emerald-500/30 rounded-2xl p-4 text-center space-y-2.5 shadow-lg">
          <p className="text-xs text-emerald-950 font-bold">
            Join the Eco Link community to share your eco-action updates and photos!
          </p>
          <button
            onClick={() => onNavigate("/login")}
            className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-xl text-xs font-black shadow-md shadow-emerald-600/20 hover:from-emerald-700 hover:to-teal-700 transition-all"
          >
            Log In to Post
          </button>
        </div>
      )}

      {/* Posts Feed List */}
      <div className="space-y-4">
        {loading ? (
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-48 rounded-2xl glass-panel animate-pulse shadow-md"
              />
            ))}
          </div>
        ) : posts.length === 0 ? (
          <div className="text-center py-12 glass-panel rounded-2xl p-8 shadow-md">
            <Flame className="w-10 h-10 text-emerald-500/50 mx-auto mb-2" />
            <h3 className="font-black text-slate-800 text-sm">No community posts yet</h3>
            <p className="text-xs text-slate-500 mt-1 font-medium">Be the first to share an environmental update!</p>
          </div>
        ) : (
          posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              user={user}
              onNavigate={onNavigate}
              onReact={handleReact}
              onCommentAdded={handleCommentAdded}
            />
          ))
        )}
      </div>
    </div>
  );
}
