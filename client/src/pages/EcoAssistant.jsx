import React, { useState, useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import api from "../lib/api";
import {
  Bot,
  Send,
  TreePine,
  Sparkles,
  Loader2,
  ImagePlus,
  X,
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
      setMessages([...newMessages, { role: "assistant", content: res.data.reply }]);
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
    <div className="max-w-3xl mx-auto space-y-4">
      {/* Header */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 relative overflow-hidden">
        <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-gradient-to-br from-emerald-300/40 via-teal-200/30 to-transparent blur-3xl pointer-events-none" />
        <div className="relative flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-lg shadow-emerald-600/30">
            <Bot className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              {t("pages.ecoAssistant.title")}
              <Sparkles className="w-4 h-4 text-emerald-500" />
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              {t("pages.ecoAssistant.subtitle")}
            </p>
          </div>
        </div>
      </div>

      {/* Chat Area */}
      <div className="glass-panel rounded-3xl shadow-2xl overflow-hidden flex flex-col" style={{ height: "calc(100vh - 280px)", minHeight: "400px" }}>
        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-3 text-xs leading-relaxed font-medium ${
                  msg.role === "user"
                    ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-600/20"
                    : "bg-white/80 text-slate-800 border border-white/80 shadow-sm"
                }`}
              >
                {msg.role === "assistant" && (
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <TreePine className="w-3 h-3 text-emerald-600" />
                    <span className="text-[10px] font-black text-emerald-700 uppercase tracking-wider">
                      Eco Assistant
                    </span>
                  </div>
                )}
                <div className="whitespace-pre-wrap">
                  {msg.imageBase64 && (
                    <img
                      src={msg.imageBase64}
                      alt="Attached"
                      className="mb-2 max-h-40 rounded-xl object-cover border border-white/40"
                    />
                  )}
                  {msg.content}
                </div>
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="bg-white/80 border border-white/80 rounded-2xl px-4 py-3 shadow-sm">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                  <span>Thinking...</span>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick Prompts */}
        {messages.length <= 1 && (
          <div className="px-4 sm:px-5 pb-2 flex flex-wrap gap-2">
            {quickPrompts.map((prompt) => (
              <button
                key={prompt}
                onClick={() => { setInput(prompt); inputRef.current?.focus(); }}
                className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-white/60 hover:bg-white/90 text-slate-700 border border-white/80 transition-all"
              >
                {prompt}
              </button>
            ))}
          </div>
        )}

        {/* Image Preview */}
        {imagePreview && (
          <div className="px-4 sm:px-5 pb-2">
            <div className="relative inline-block">
              <img
                src={imagePreview}
                alt="Attachment"
                className="h-20 rounded-xl object-cover border-2 border-emerald-500/40 shadow-sm"
              />
              <button
                onClick={handleRemoveImage}
                className="absolute -top-1.5 -right-1.5 p-0.5 bg-white rounded-full shadow-sm hover:bg-rose-50 transition-colors"
              >
                <X className="w-3 h-3 text-rose-500" />
              </button>
            </div>
          </div>
        )}

        {/* Input */}
        <div className="p-4 sm:p-5 border-t border-white/60 bg-white/40 backdrop-blur-md">
          <div className="flex items-center gap-2">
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
              className="p-2.5 rounded-xl bg-white/60 hover:bg-white/90 border border-white/80 text-slate-600 hover:text-emerald-700 transition-all shrink-0"
            >
              <ImagePlus className="w-4 h-4" />
            </button>
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={isAuthenticated ? "Ask about eco-actions, events, or sustainability..." : "Log in to chat with Eco Assistant"}
              disabled={loading}
              className="flex-1 px-4 py-2.5 text-xs glass-input rounded-xl font-medium text-slate-900 placeholder:text-slate-400"
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || loading}
              className="p-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white disabled:opacity-40 shadow-md shadow-emerald-600/20 transition-all hover:from-emerald-700 hover:to-teal-700"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
