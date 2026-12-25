
import React, { useState, useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { useNavigate } from "react-router-dom";
import api from "../lib/api";
import {
  Bot,
  Send,
  TreePine,
  Loader2,
  ImagePlus,
  X,
  Leaf,
  Sparkles,
  MessageCircle,
  Sprout,
  ShieldCheck,
  ArrowUp,
  Image as ImageIcon,
} from "lucide-react";

const INITIAL_MESSAGES = [
  {
    role: "assistant",
    content:
      "Welcome to Eco Link Eco Assistant! 🌱 I can help you with:\n\n• Finding eco-action events near you\n• Tips on waste management, composting & recycling\n• How to use the Eco Link platform\n• Environmental conservation in Myanmar\n\nHow can I help you today?",
  },
];

export default function EcoAssistant() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [imagePreview, setImagePreview] = useState(null);
  const [imageBase64, setImageBase64] = useState(null);
  const { isDark } = useTheme();
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleImageSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      alert("Image must be ≤5MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setImageBase64(reader.result);
      setImagePreview(URL.createObjectURL(file));
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveImage = () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImagePreview(null);
    setImageBase64(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSend = async () => {
    if (!input.trim() || loading) return;
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }

    const userMsg = {
      role: "user",
      content: input.trim(),
      imageBase64: imageBase64 || undefined,
    };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setLoading(true);
    handleRemoveImage();

    try {
      const res = await api.post("/eco-assistant/chat", {
        messages: newMessages.map((m) => ({
          role: m.role,
          content: m.content,
          imageBase64: m.imageBase64,
        })),
      });
      setMessages([
        ...newMessages,
        { role: "assistant", content: res.data.reply },
      ]);
    } catch (err) {
      setMessages([
        ...newMessages,
        {
          role: "assistant",
          content: "Sorry, I encountered an error. Please try again later.",
        },
      ]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const quickPrompts = [
    "How do I join an event?",
    "Tips for composting at home",
    "What is Eco Link?",
  ];

  return (
    <div className="relative mx-auto w-full max-w-5xl space-y-5 pb-4">
      {/* Ambient background decoration */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-40 left-1/4 h-96 w-96 rounded-full bg-emerald-500/10 blur-[120px]" />
        <div className="absolute bottom-0 right-0 h-80 w-80 rounded-full bg-teal-500/10 blur-[110px]" />
      </div>

      {/* Header */}
      <section className="group relative isolate overflow-hidden rounded-[2rem] border border-emerald-500/15 bg-gradient-to-br from-[#123c2d] via-[#14533c] to-[#087c68] p-5 shadow-xl shadow-emerald-950/10 transition-all duration-500 hover:shadow-2xl hover:shadow-emerald-900/20 sm:p-7">
        {/* Decorative glow */}
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-emerald-300/15 blur-3xl transition-transform duration-1000 group-hover:scale-125" />
        <div className="pointer-events-none absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-teal-300/10 blur-3xl" />
        <div className="pointer-events-none absolute right-8 top-8 opacity-[0.08] transition-all duration-700 group-hover:rotate-12 group-hover:scale-110">
          <TreePine className="h-40 w-40 text-white" />
        </div>

        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="relative shrink-0">
              <div className="absolute inset-0 rounded-2xl bg-emerald-300/40 blur-xl transition-all duration-500 group-hover:blur-2xl" />
              <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl border border-white/20 bg-white/15 text-white shadow-lg backdrop-blur-xl transition-all duration-500 group-hover:-translate-y-1 group-hover:rotate-3 sm:h-16 sm:w-16">
                <Bot className="h-7 w-7 sm:h-8 sm:w-8" />
                <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#14533c] bg-emerald-300">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-900" />
                </span>
              </div>
            </div>

            <div className="min-w-0">
              <div className="mb-1 flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-black tracking-tight text-white sm:text-2xl">
                  {t("pages.ecoAssistant.title")}
                </h1>
                <Sparkles className="h-4 w-4 animate-pulse text-emerald-200" />
              </div>
              <p className="max-w-md text-xs font-medium leading-relaxed text-emerald-50/75 sm:text-sm">
                {t("pages.ecoAssistant.subtitle")}
              </p>
              <div className="mt-3 flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-100/20 bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-50 backdrop-blur-md">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-300" />
                  AI Assistant Online
                </span>
                <span className="hidden items-center gap-1 text-[10px] font-medium text-emerald-50/60 sm:inline-flex">
                  <ShieldCheck className="h-3 w-3" />
                  Eco-friendly support
                </span>
              </div>
            </div>
          </div>

          <div className="hidden shrink-0 items-center justify-center sm:flex">
            <div className="flex h-20 w-20 items-center justify-center rounded-full border border-white/10 bg-white/5 backdrop-blur-md transition-transform duration-700 group-hover:rotate-12">
              <div className="flex h-14 w-14 items-center justify-center rounded-full border border-white/10 bg-white/10">
                <Leaf className="h-7 w-7 text-emerald-200" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Chat Container */}
      <section
        className={`relative flex flex-col overflow-hidden rounded-[1.75rem] border shadow-2xl transition-all duration-300 ${
          isDark
            ? "border-white/10 bg-[#101d19]/90 shadow-black/20"
            : "border-slate-200 bg-white/95 shadow-slate-300/30"
        }`}
        style={{
          height: "calc(100vh - 260px)",
          minHeight: "480px",
          maxHeight: "850px",
        }}
      >
        {/* Chat top bar */}
        <div
          className={`relative flex items-center justify-between border-b px-4 py-3.5 sm:px-6 ${
            isDark
              ? "border-white/10 bg-white/[0.035]"
              : "border-slate-100 bg-slate-50/80"
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                isDark
                  ? "bg-emerald-400/10 text-emerald-300"
                  : "bg-emerald-100 text-emerald-700"
              }`}
            >
              <MessageCircle className="h-4 w-4" />
            </div>
            <div>
              <p
                className={`text-xs font-black ${
                  isDark ? "text-white" : "text-slate-800"
                }`}
              >
                Conversation
              </p>
              <p
                className={`text-[10px] ${
                  isDark ? "text-white/40" : "text-slate-400"
                }`}
              >
                Ask anything about sustainability
              </p>
            </div>
          </div>

          <div
            className={`flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[10px] font-bold ${
              isDark
                ? "bg-emerald-400/10 text-emerald-300"
                : "bg-emerald-50 text-emerald-700"
            }`}
          >
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
            Ready to help
          </div>
        </div>

        {/* Messages */}
        <div
          className={`flex-1 space-y-5 overflow-y-auto p-4 sm:p-6 ${
            isDark
              ? "bg-gradient-to-b from-[#101d19] to-[#12231d]"
              : "bg-gradient-to-b from-white to-slate-50/80"
          }`}
        >
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex items-end gap-2.5 ${
                msg.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              {msg.role === "assistant" && (
                <div className="mb-1 hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-600/20 sm:flex">
                  <Bot className="h-4 w-4" />
                </div>
              )}

              <div
                className={`group relative max-w-[88%] rounded-2xl px-4 py-3.5 text-xs font-medium leading-[1.8] shadow-sm transition-all duration-300 hover:-translate-y-0.5 sm:max-w-[78%] sm:px-5 ${
                  msg.role === "user"
                    ? "rounded-br-md bg-gradient-to-br from-emerald-600 via-emerald-600 to-teal-600 text-white shadow-lg shadow-emerald-900/15"
                    : isDark
                      ? "rounded-bl-md border border-white/[0.09] bg-white/[0.055] text-slate-100 shadow-black/10"
                      : "rounded-bl-md border border-slate-200/80 bg-white text-slate-700 shadow-slate-200/60"
                }`}
              >
                {msg.role === "assistant" && (
                  <div className="mb-2.5 flex items-center gap-2">
                    <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-500/10">
                      <TreePine className="h-3.5 w-3.5 text-emerald-500" />
                    </div>
                    <span
                      className={`text-[10px] font-black uppercase tracking-[0.15em] ${
                        isDark ? "text-emerald-300" : "text-emerald-700"
                      }`}
                    >
                      Eco Assistant
                    </span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[8px] font-bold ${
                        isDark
                          ? "bg-emerald-400/10 text-emerald-300/70"
                          : "bg-emerald-50 text-emerald-600"
                      }`}
                    >
                      AI
                    </span>
                  </div>
                )}

                <div className="whitespace-pre-wrap break-words">
                  {msg.imageBase64 && (
                    <div className="mb-3 overflow-hidden rounded-xl border border-white/20">
                      <img
                        src={msg.imageBase64}
                        alt="Attached"
                        className="max-h-56 w-full object-cover transition-transform duration-500 hover:scale-[1.02]"
                      />
                    </div>
                  )}
                  {msg.content}
                </div>

                {msg.role === "user" && (
                  <div className="mt-2 flex justify-end">
                    <span className="text-[9px] font-semibold text-white/50">
                      You
                    </span>
                  </div>
                )}
              </div>

              {msg.role === "user" && (
                <div className="mb-1 hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-slate-500 to-slate-700 text-white shadow-md sm:flex">
                  <Sprout className="h-4 w-4" />
                </div>
              )}
            </div>
          ))}

          {/* Typing indicator */}
          {loading && (
            <div className="flex items-end gap-2.5">
              <div className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md sm:flex">
                <Bot className="h-4 w-4" />
              </div>
              <div
                className={`rounded-2xl rounded-bl-md border px-4 py-3.5 shadow-sm ${
                  isDark
                    ? "border-white/10 bg-white/[0.055]"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="mb-2 flex items-center gap-2">
                  <Sparkles className="h-3 w-3 animate-pulse text-emerald-500" />
                  <span
                    className={`text-[10px] font-bold ${
                      isDark ? "text-emerald-300" : "text-emerald-700"
                    }`}
                  >
                    Eco Assistant is thinking
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-emerald-500 [animation-delay:-0.3s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-teal-500 [animation-delay:-0.15s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-emerald-400" />
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Quick Prompts */}
        {messages.length <= 1 && (
          <div
            className={`px-4 pb-4 sm:px-6 ${
              isDark ? "bg-[#12231d]" : "bg-slate-50/80"
            }`}
          >
            <div className="mb-2.5 flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-emerald-500" />
              <span
                className={`text-[10px] font-black uppercase tracking-wider ${
                  isDark ? "text-white/45" : "text-slate-400"
                }`}
              >
                Suggested questions
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {quickPrompts.map((prompt, index) => (
                <button
                  key={prompt}
                  onClick={() => {
                    setInput(prompt);
                    inputRef.current?.focus();
                  }}
                  className={`group flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-[10px] font-bold transition-all duration-300 hover:-translate-y-1 hover:border-emerald-500/40 hover:shadow-md ${
                    isDark
                      ? "border-white/10 bg-white/[0.045] text-slate-300 hover:bg-emerald-500/10 hover:text-emerald-300"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-emerald-50 hover:text-emerald-700"
                  }`}
                  style={{ animationDelay: `${index * 80}ms` }}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 transition-transform duration-300 group-hover:scale-150" />
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Image Preview */}
        {imagePreview && (
          <div
            className={`px-4 pb-3 sm:px-6 ${
              isDark ? "bg-[#12231d]" : "bg-slate-50/80"
            }`}
          >
            <div
              className={`flex items-center gap-3 rounded-2xl border p-2.5 ${
                isDark
                  ? "border-emerald-400/20 bg-emerald-400/[0.06]"
                  : "border-emerald-200 bg-emerald-50/70"
              }`}
            >
              <div className="relative">
                <img
                  src={imagePreview}
                  alt="Attachment"
                  className="h-14 w-14 rounded-xl border border-emerald-500/30 object-cover shadow-sm"
                />
                <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white shadow">
                  <ImageIcon className="h-3 w-3" />
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <p
                  className={`text-[11px] font-bold ${
                    isDark ? "text-emerald-200" : "text-emerald-800"
                  }`}
                >
                  Image attached
                </p>
                <p
                  className={`text-[10px] ${
                    isDark ? "text-white/40" : "text-slate-500"
                  }`}
                >
                  Ready to send with your message
                </p>
              </div>

              <button
                onClick={handleRemoveImage}
                className={`flex h-8 w-8 items-center justify-center rounded-xl transition-all duration-200 hover:rotate-90 hover:bg-rose-500/10 ${
                  isDark
                    ? "text-white/50 hover:text-rose-400"
                    : "text-slate-400 hover:text-rose-500"
                }`}
                aria-label="Remove image"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Input Area */}
        <div
          className={`border-t p-3.5 backdrop-blur-xl sm:p-5 ${
            isDark
              ? "border-white/10 bg-[#0d1915]/95"
              : "border-slate-200/80 bg-white/95"
          }`}
        >
          <div
            className={`flex items-center gap-2 rounded-2xl border p-1.5 transition-all duration-300 focus-within:border-emerald-500/60 focus-within:ring-4 focus-within:ring-emerald-500/10 ${
              isDark
                ? "border-white/10 bg-white/[0.045]"
                : "border-slate-200 bg-slate-50"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageSelect}
              className="hidden"
            />

            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={loading}
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-all duration-300 hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 ${
                isDark
                  ? "text-slate-400 hover:bg-emerald-400/10 hover:text-emerald-300"
                  : "text-slate-500 hover:bg-emerald-100 hover:text-emerald-700"
              }`}
              aria-label="Attach image"
              title="Attach image"
            >
              <ImagePlus className="h-5 w-5" />
            </button>

            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                isAuthenticated
                  ? "Ask about eco-actions, events, or sustainability..."
                  : "Log in to chat with Eco Assistant"
              }
              disabled={loading}
              className={`min-w-0 flex-1 bg-transparent px-2 py-3 text-xs font-medium outline-none placeholder:font-normal ${
                isDark
                  ? "text-white placeholder:text-slate-500"
                  : "text-slate-800 placeholder:text-slate-400"
              }`}
            />

            <button
              onClick={handleSend}
              disabled={!input.trim() || loading}
              className="group flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-600 to-teal-600 text-white shadow-lg shadow-emerald-700/20 transition-all duration-300 hover:-translate-y-0.5 hover:scale-105 hover:shadow-xl hover:shadow-emerald-700/30 active:translate-y-0 active:scale-95 disabled:cursor-not-allowed disabled:opacity-35 disabled:shadow-none"
              aria-label="Send message"
              title="Send message"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              )}
            </button>
          </div>

          <div className="mt-2.5 flex items-center justify-between px-1">
            <p
              className={`text-[9px] font-medium ${
                isDark ? "text-white/30" : "text-slate-400"
              }`}
            >
              <span className="font-bold">Enter</span> to send
              <span className="mx-1.5 opacity-50">•</span>
              <span className="font-bold">Shift + Enter</span> for a new line
            </p>
            <p
              className={`hidden items-center gap-1 text-[9px] font-medium sm:flex ${
                isDark ? "text-white/30" : "text-slate-400"
              }`}
            >
              <Leaf className="h-3 w-3 text-emerald-500" />
              Keep it green
            </p>
          </div>
        </div>
      </section>

      {/* Footer note */}
      <div className="flex items-center justify-center gap-2 pb-1">
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-emerald-500/20 to-transparent" />
        <span
          className={`flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.18em] ${
            isDark ? "text-white/25" : "text-slate-400"
          }`}
        >
          <Leaf className="h-3 w-3 text-emerald-500" />
          Powered by Eco Link
        </span>
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-emerald-500/20 to-transparent" />
      </div>
    </div>
  );
}
