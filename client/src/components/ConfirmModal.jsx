import { AlertCircle, CheckCircle } from "lucide-react";

export default function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = "Confirm",
  cancelText = "Cancel",
  variant = "danger",
}) {
  if (!isOpen) return null;

  const isDanger = variant === "danger";
  const iconBg = isDanger ? "bg-rose-900/20" : "bg-emerald-900/20";
  const iconColor = isDanger ? "text-rose-400" : "text-emerald-400";
  const confirmBg = isDanger
    ? "bg-rose-600 hover:bg-rose-700 shadow-rose-600/20"
    : "bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 shadow-emerald-600/25";
  const Icon = isDanger ? AlertCircle : CheckCircle;

  return (
    <div
      className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="bg-stone-950/80 rounded-2xl max-w-sm w-full shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 border border-white/20 border-t border-white/25 border-t border-white/25"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 text-center space-y-4">
          <div
            className={`w-14 h-14 rounded-full ${iconBg} flex items-center justify-center mx-auto`}
          >
            <Icon className={`w-7 h-7 ${iconColor}`} />
          </div>
          <div>
            <h3 className="text-base font-black text-primary">{title}</h3>
            <p className="text-xs text-muted mt-2 leading-relaxed">
              {message}
            </p>
          </div>
        </div>
        <div className="px-6 pb-6 flex items-center gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2.5 rounded-xl text-xs font-bold text-muted bg-stone-800/50 hover:bg-stone-800/80 transition-all border border-white/10"
          >
            {cancelText}
          </button>
          <button
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`flex-1 px-4 py-2.5 rounded-xl text-xs font-black text-white shadow-md ${confirmBg} transition-all`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
