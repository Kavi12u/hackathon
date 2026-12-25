
import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import api from "../lib/api";

import {
  X,
  Pencil,
  Trash2,
  Plus,
  CalendarDays,
  MapPin,
  Users,
  FileText,
  Link2,
  Loader2,
  CheckCircle2,
  AlertCircle,
  UploadCloud,
  MapPinned,
  Sparkles,
  Save,
  Navigation,
} from "lucide-react";

const MAX_IMAGES = 4;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

const INITIAL_FORM = {
  title: "",
  description: "",
  targetDate: "",
  quota: 20,
  address: "",
  lat: "",
  lng: "",
  coverImage: "",
  tags: "",
};

const toLocalDateTime = (date) => {
  if (!date) return "";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "";

  const offset = parsed.getTimezoneOffset() * 60000;

  return new Date(parsed.getTime() - offset)
    .toISOString()
    .slice(0, 16);
};

const createFormFromEvent = (event) => ({
  title: event?.title || "",
  description: event?.description || "",
  targetDate: toLocalDateTime(event?.targetDate),
  quota: event?.quota ?? 20,
  address: event?.location?.address || "",
  lat: event?.location?.lat ?? "",
  lng: event?.location?.lng ?? "",
  coverImage: event?.coverImage || "",
  tags: Array.isArray(event?.tags)
    ? event.tags.join(", ")
    : "",
});

const createGalleryFromEvent = (event) => {
  const images = (event?.gallery || [])
    .filter(Boolean)
    .slice(0, MAX_IMAGES)
    .map((url, index) => ({
      id: `existing-${index}-${url}`,
      url,
      file: null,
      preview: null,
    }));

  if (
    event?.coverImage &&
    !images.some((image) => image.url === event.coverImage)
  ) {
    images.unshift({
      id: `cover-${event.id}`,
      url: event.coverImage,
      file: null,
      preview: null,
    });
  }

  return images.slice(0, MAX_IMAGES);
};

// --------------------------------------------------
// Reusable Components
// --------------------------------------------------

function Field({
  label,
  icon: Icon,
  required = false,
  hint,
  children,
}) {
  return (
    <div className="space-y-1.5 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <label className="flex items-center gap-2 text-[11px] sm:text-xs font-bold text-stone-200">
          {Icon && (
            <Icon className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          )}

          {label}

          {required && (
            <span className="text-rose-400">*</span>
          )}
        </label>

        {hint && (
          <span className="text-[9px] sm:text-[10px] text-stone-500">
            {hint}
          </span>
        )}
      </div>

      {children}
    </div>
  );
}

function SectionHeader({ number, title, description }) {
  return (
    <div className="flex items-start gap-2.5 mb-3 min-w-0">
      <div className="flex items-center justify-center w-7 h-7 shrink-0 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-black">
        {number}
      </div>

      <div className="min-w-0">
        <h4 className="text-xs sm:text-sm font-black text-white">
          {title}
        </h4>

        <p className="text-[10px] sm:text-[11px] text-stone-500 mt-0.5 leading-relaxed">
          {description}
        </p>
      </div>
    </div>
  );
}

function StatusMessage({ type, message }) {
  if (!message) return null;

  const isSuccess = type === "success";

  return (
    <motion.div
      initial={{ opacity: 0, y: -8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8 }}
      role={isSuccess ? "status" : "alert"}
      className={`flex items-start gap-2.5 p-3 rounded-xl border ${
        isSuccess
          ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-300"
          : "bg-rose-500/10 border-rose-500/25 text-rose-300"
      }`}
    >
      {isSuccess ? (
        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
      ) : (
        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
      )}

      <p className="text-[11px] sm:text-xs font-semibold leading-relaxed break-words">
        {message}
      </p>
    </motion.div>
  );
}

// --------------------------------------------------
// Main Component
// --------------------------------------------------

export default function EditEventModal({
  isOpen,
  onClose,
  event,
  onSuccess,
}) {
  const { t } = useTranslation();

  const [editForm, setEditForm] = useState(INITIAL_FORM);
  const [gallery, setGallery] = useState([]);

  const [editSaving, setEditSaving] = useState(false);
  const [locationPasting, setLocationPasting] = useState(false);

  const [editErrorMsg, setEditErrorMsg] = useState("");
  const [editSuccessMsg, setEditSuccessMsg] = useState("");

  const [locationPaste, setLocationPaste] = useState("");
  const [fileError, setFileError] = useState("");

  const fileInputRef = useRef(null);
  const galleryRef = useRef([]);

  // Compact responsive input style
  const inputClass = `
    w-full min-w-0
    px-3 sm:px-3.5
    py-2 sm:py-2.5
    text-xs
    bg-white/[0.04]
    border border-white/[0.09]
    rounded-lg sm:rounded-xl
    text-white
    placeholder:text-stone-600
    outline-none
    transition-all duration-200
    focus:border-emerald-500/60
    focus:bg-emerald-500/[0.04]
    focus:ring-2 focus:ring-emerald-500/10
    disabled:opacity-50
  `;

  // --------------------------------------------------
  // Gallery Cleanup
  // --------------------------------------------------

  useEffect(() => {
    galleryRef.current = gallery;
  }, [gallery]);

  useEffect(() => {
    return () => {
      galleryRef.current.forEach((image) => {
        if (image.preview) {
          URL.revokeObjectURL(image.preview);
        }
      });
    };
  }, []);

  // --------------------------------------------------
  // Initialize Event
  // --------------------------------------------------

  useEffect(() => {
    if (!isOpen || !event) return;

    setEditForm(createFormFromEvent(event));

    setGallery((previous) => {
      previous.forEach((image) => {
        if (image.preview) {
          URL.revokeObjectURL(image.preview);
        }
      });

      return createGalleryFromEvent(event);
    });

    setEditErrorMsg("");
    setEditSuccessMsg("");
    setFileError("");
    setLocationPaste("");
  }, [isOpen, event]);

  // --------------------------------------------------
  // Lock Background Scroll / Escape
  // --------------------------------------------------

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !editSaving) {
        onClose?.();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, editSaving, onClose]);

  // --------------------------------------------------
  // Form Helpers
  // --------------------------------------------------

  const updateField = (name, value) => {
    setEditForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setEditErrorMsg("");
  };

  const handleClose = () => {
    if (editSaving) return;
    onClose?.();
  };

  const validateForm = () => {
    if (!editForm.title.trim()) {
      return "Please enter an event title.";
    }

    if (!editForm.description.trim()) {
      return "Please enter an event description.";
    }

    if (!editForm.targetDate) {
      return "Please select an event date.";
    }

    if (new Date(editForm.targetDate).getTime() <= Date.now()) {
      return "Event date must be in the future.";
    }

    const quota = Number(editForm.quota);

    if (!Number.isInteger(quota) || quota < 1 || quota > 500) {
      return "Quota must be between 1 and 500.";
    }

    const hasLat = editForm.lat !== "" && editForm.lat !== null;
    const hasLng = editForm.lng !== "" && editForm.lng !== null;

    if (hasLat !== hasLng) {
      return "Please provide both latitude and longitude.";
    }

    if (hasLat || hasLng) {
      const lat = Number(editForm.lat);
      const lng = Number(editForm.lng);

      if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lng) ||
        lat < -90 ||
        lat > 90 ||
        lng < -180 ||
        lng > 180
      ) {
        return "Invalid latitude or longitude.";
      }
    }

    return null;
  };

  // --------------------------------------------------
  // Image Management
  // --------------------------------------------------

  const validateImage = (file) => {
    if (!ALLOWED_TYPES.includes(file.type)) {
      return `${file.name}: Only JPG, PNG and WEBP images are allowed.`;
    }

    if (file.size > MAX_FILE_SIZE) {
      return `${file.name}: Maximum image size is 5MB.`;
    }

    return null;
  };

  const handleAddImages = (e) => {
    const files = Array.from(e.target.files || []);

    if (!files.length) return;

    setFileError("");

    const availableSlots = MAX_IMAGES - gallery.length;

    if (availableSlots <= 0) {
      setFileError(`Maximum ${MAX_IMAGES} images allowed.`);
      e.target.value = "";
      return;
    }

    const selectedFiles = files.slice(0, availableSlots);
    const newImages = [];
    const errors = [];

    selectedFiles.forEach((file) => {
      const error = validateImage(file);

      if (error) {
        errors.push(error);
        return;
      }

      newImages.push({
        id: `new-${crypto.randomUUID?.() || Date.now() + Math.random()}`,
        url: null,
        file,
        preview: URL.createObjectURL(file),
      });
    });

    setGallery((previous) =>
      [...previous, ...newImages].slice(0, MAX_IMAGES)
    );

    if (files.length > availableSlots) {
      errors.push(
        `Only ${availableSlots} additional image(s) can be added.`
      );
    }

    setFileError(errors.join(" "));
    e.target.value = "";
  };

  const handleReplaceImage = (index, file) => {
    if (!file) return;

    const error = validateImage(file);

    if (error) {
      setFileError(error);
      return;
    }

    setFileError("");

    setGallery((previous) =>
      previous.map((image, i) => {
        if (i !== index) return image;

        if (image.preview) {
          URL.revokeObjectURL(image.preview);
        }

        return {
          ...image,
          file,
          preview: URL.createObjectURL(file),
        };
      })
    );
  };

  const handleRemoveImage = (index) => {
    setGallery((previous) => {
      const image = previous[index];

      if (image?.preview) {
        URL.revokeObjectURL(image.preview);
      }

      return previous.filter((_, i) => i !== index);
    });

    setFileError("");
  };

  // --------------------------------------------------
  // Google Maps
  // --------------------------------------------------

  const parseGoogleMapsInput = useCallback((input) => {
    if (!input?.trim()) return null;

    const value = input.trim();

    const patterns = [
      /@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/,
      /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/,
      /[?&](?:q|query|ll)=(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/,
      /^(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)$/,
    ];

    for (const pattern of patterns) {
      const match = value.match(pattern);

      if (match) {
        const lat = Number(match[1]);
        const lng = Number(match[2]);

        if (
          Number.isFinite(lat) &&
          Number.isFinite(lng) &&
          lat >= -90 &&
          lat <= 90 &&
          lng >= -180 &&
          lng <= 180
        ) {
          return { lat, lng };
        }
      }
    }

    return null;
  }, []);

  const handlePasteLocation = async () => {
    const parsed = parseGoogleMapsInput(locationPaste);

    if (!parsed) {
      setEditErrorMsg(
        "Could not extract coordinates. Please paste a valid Google Maps URL or lat, lng."
      );
      return;
    }

    setLocationPasting(true);
    setEditErrorMsg("");

    setEditForm((previous) => ({
      ...previous,
      lat: parsed.lat,
      lng: parsed.lng,
    }));

    try {
      const params = new URLSearchParams({
        format: "jsonv2",
        lat: String(parsed.lat),
        lon: String(parsed.lng),
        "accept-language": "en",
      });

      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?${params}`,
        {
          headers: {
            "Accept-Language": "en",
          },
        }
      );

      if (!response.ok) {
        throw new Error("Address lookup failed.");
      }

      const data = await response.json();
      const address = data.address || {};

      const formattedAddress = [
        address.road,
        address.suburb || address.neighbourhood,
        address.city || address.town || address.village,
        address.state,
        address.country,
      ]
        .filter(Boolean)
        .join(", ");

      setEditForm((previous) => ({
        ...previous,
        lat: parsed.lat,
        lng: parsed.lng,
        address:
          formattedAddress ||
          `${parsed.lat.toFixed(6)}, ${parsed.lng.toFixed(6)}`,
      }));

      setLocationPaste("");
    } catch {
      setEditForm((previous) => ({
        ...previous,
        lat: parsed.lat,
        lng: parsed.lng,
        address:
          previous.address ||
          `${parsed.lat.toFixed(6)}, ${parsed.lng.toFixed(6)}`,
      }));

      setEditErrorMsg(
        "Coordinates were extracted, but the address lookup failed. You can enter the address manually."
      );
    } finally {
      setLocationPasting(false);
    }
  };

  // --------------------------------------------------
  // Save Event
  // --------------------------------------------------

  const handleSave = async (e) => {
    e.preventDefault();

    if (!event?.id || editSaving) return;

    const validationError = validateForm();

    if (validationError) {
      setEditErrorMsg(validationError);
      return;
    }

    setEditSaving(true);
    setEditErrorMsg("");
    setEditSuccessMsg("");
    setFileError("");

    try {
      const keptUrls = [];
      const filesToUpload = [];

      gallery.forEach((image) => {
        if (image.file) {
          filesToUpload.push(image.file);
        } else if (image.url) {
          keptUrls.push(image.url);
        }
      });

      const formData = new FormData();

      formData.append("title", editForm.title.trim());
      formData.append("description", editForm.description.trim());

      formData.append(
        "targetDate",
        new Date(editForm.targetDate).toISOString()
      );

      formData.append("quota", String(Number(editForm.quota)));

      formData.append(
        "location",
        JSON.stringify({
          lat: editForm.lat !== "" ? Number(editForm.lat) : null,
          lng: editForm.lng !== "" ? Number(editForm.lng) : null,
          address: editForm.address.trim(),
        })
      );

      formData.append("existingImages", JSON.stringify(keptUrls));
      formData.append("coverImage", keptUrls[0] || "");

      formData.append(
        "tags",
        editForm.tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean)
          .join(",")
      );

      filesToUpload.forEach((file) => {
        formData.append("files", file);
      });

      const response = await api.patch(
        `/events/${event.id}`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      const updatedEvent = response.data?.event;

      setEditSuccessMsg(
        t("eventDetail.publishedSuccess") ||
        "Event updated successfully!"
      );

      onSuccess?.(updatedEvent);

      setTimeout(() => {
        onClose?.();
      }, 1000);
    } catch (error) {
      console.error("Event update error:", error);

      setEditErrorMsg(
        error.response?.data?.error?.message ||
        error.response?.data?.message ||
        t("eventDetail.publishFailed") ||
        "Failed to update event. Please try again."
      );
    } finally {
      setEditSaving(false);
    }
  };

  // --------------------------------------------------
  // Animation Variants
  // --------------------------------------------------

  const backdropVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { duration: 0.2 },
    },
    exit: {
      opacity: 0,
      transition: { duration: 0.2 },
    },
  };

  const modalVariants = {
    hidden: {
      opacity: 0,
      scale: 0.97,
      y: 15,
    },
    visible: {
      opacity: 1,
      scale: 1,
      y: 0,
      transition: {
        type: "spring",
        stiffness: 300,
        damping: 28,
        staggerChildren: 0.06,
      },
    },
    exit: {
      opacity: 0,
      scale: 0.98,
      y: 10,
      transition: { duration: 0.18 },
    },
  };

  const sectionVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.35,
        ease: "easeOut",
      },
    },
  };

  // --------------------------------------------------
  // Render
  // --------------------------------------------------

   // --------------------------------------------------
  // Render
  // --------------------------------------------------

  return (
    <AnimatePresence>
      {isOpen && event && (
        <motion.div
          key="edit-event-backdrop"
          variants={backdropVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="
            fixed inset-0 z-[1100]
            flex items-start justify-center
            overflow-y-auto overscroll-y-contain
            bg-black/75 backdrop-blur-md
            p-3 sm:p-5
          "
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              handleClose();
            }
          }}
        >
          <motion.div
            variants={modalVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-event-title"
            className="
              relative
              w-full max-w-[600px] min-w-0
              my-auto
              flex flex-col
              overflow-hidden
              rounded-2xl md:rounded-3xl
              border border-white/10
              bg-[#111713]
              shadow-[0_30px_100px_rgba(0,0,0,0.7)]
            "
          >
            {/* Decorative Background */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              <div className="absolute -top-32 -right-24 w-56 h-56 bg-emerald-500/[0.08] blur-[80px] rounded-full" />

              <div className="absolute bottom-0 -left-24 w-48 h-48 bg-green-500/[0.05] blur-[80px] rounded-full" />
            </div>

            {/* Normal Header - Not Sticky */}
            <div
              className="
                relative z-30 shrink-0
                flex items-center justify-between gap-3
                px-3 sm:px-4 md:px-5
                py-3 sm:py-4
                border-b border-white/[0.07]
                bg-[#111713]
              "
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex items-center justify-center w-9 h-9 shrink-0 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                  <Pencil className="w-4 h-4 text-emerald-400" />
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3
                      id="edit-event-title"
                      className="text-sm font-black text-white tracking-tight truncate"
                    >
                      {t("pages.eventDetail.manageEvent")}
                    </h3>

                    <Sparkles className="w-3 h-3 text-emerald-400 shrink-0" />
                  </div>

                  <p className="text-[9px] sm:text-[10px] text-stone-500 mt-0.5 truncate">
                    Update your event information and details.
                  </p>
                </div>
              </div>

              <motion.button
                type="button"
                whileHover={{ rotate: 90, scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={handleClose}
                disabled={editSaving}
                aria-label="Close modal"
                className="
                  w-8 h-8 shrink-0
                  flex items-center justify-center
                  rounded-lg
                  bg-white/[0.05]
                  border border-white/[0.07]
                  text-stone-400
                  hover:text-white hover:bg-white/10
                  disabled:opacity-40
                  transition-colors
                "
              >
                <X className="w-4 h-4" />
              </motion.button>
            </div>

            {/* Form */}
            <form
              onSubmit={handleSave}
              className="
                relative z-10
                w-full min-w-0
                flex flex-col
              "
            >
              {/* Normal Content - Scrolls With The Page */}
              <div className="w-full min-w-0">
                <div className="p-3 sm:p-4 md:p-5 space-y-4 sm:space-y-5">

                  {/* Status Messages */}
                  <AnimatePresence mode="wait">
                    {editErrorMsg && (
                      <StatusMessage
                        key="error"
                        type="error"
                        message={editErrorMsg}
                      />
                    )}

                    {editSuccessMsg && (
                      <StatusMessage
                        key="success"
                        type="success"
                        message={editSuccessMsg}
                      />
                    )}
                  </AnimatePresence>

                  {/* Section 01 */}
                  <motion.section variants={sectionVariants}>
                    <SectionHeader
                      number="01"
                      title="Basic Information"
                      description="Provide the main details about your event."
                    />

                    <div className="space-y-3">
                      <Field
                        label={t("pages.eventDetail.eventTitle")}
                        icon={FileText}
                        required
                      >
                        <input
                          type="text"
                          value={editForm.title}
                          onChange={(e) =>
                            updateField("title", e.target.value)
                          }
                          placeholder="Enter event title..."
                          maxLength={120}
                          disabled={editSaving}
                          className={inputClass}
                        />

                        <div className="text-right text-[9px] text-stone-600">
                          {editForm.title.length}/120
                        </div>
                      </Field>

                      <Field
                        label={t("pages.eventDetail.description")}
                        icon={FileText}
                        required
                      >
                        <textarea
                          rows={3}
                          value={editForm.description}
                          onChange={(e) =>
                            updateField("description", e.target.value)
                          }
                          placeholder="Describe your event..."
                          maxLength={3000}
                          disabled={editSaving}
                          className={`${inputClass} resize-y min-h-[80px] leading-relaxed`}
                        />

                        <div className="text-right text-[9px] text-stone-600">
                          {editForm.description.length}/3000
                        </div>
                      </Field>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Field
                          label={t("pages.eventDetail.dateTime")}
                          icon={CalendarDays}
                          required
                        >
                          <input
                            type="datetime-local"
                            value={editForm.targetDate}
                            onChange={(e) =>
                              updateField("targetDate", e.target.value)
                            }
                            disabled={editSaving}
                            className={inputClass}
                          />
                        </Field>

                        <Field
                          label={t("pages.eventDetail.volunteerQuota")}
                          icon={Users}
                          required
                          hint="1 - 500 people"
                        >
                          <input
                            type="number"
                            min="1"
                            max="500"
                            step="1"
                            value={editForm.quota}
                            onChange={(e) =>
                              updateField("quota", e.target.value)
                            }
                            disabled={editSaving}
                            className={inputClass}
                          />
                        </Field>
                      </div>
                    </div>
                  </motion.section>

                  <div className="border-t border-white/[0.06]" />

                  {/* Section 02 */}
                  <motion.section variants={sectionVariants}>
                    <SectionHeader
                      number="02"
                      title="Event Location"
                      description="Set your event address and map coordinates."
                    />

                    <div className="space-y-3">
                      <Field
                        label={t("pages.eventDetail.location")}
                        icon={MapPin}
                      >
                        <input
                          type="text"
                          value={editForm.address}
                          onChange={(e) =>
                            updateField("address", e.target.value)
                          }
                          placeholder="Enter event address..."
                          disabled={editSaving}
                          className={inputClass}
                        />
                      </Field>

                      <div className="p-3 rounded-xl border border-white/[0.07] bg-white/[0.025] space-y-3">
                        <div className="flex items-center gap-2">
                          <MapPinned className="w-4 h-4 text-emerald-400" />

                          <span className="text-xs font-bold text-white">
                            Google Maps Coordinates
                          </span>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={locationPaste}
                            onChange={(e) =>
                              setLocationPaste(e.target.value)
                            }
                            placeholder="Paste Maps link or lat, lng"
                            disabled={editSaving || locationPasting}
                            className={`${inputClass} flex-1`}
                          />

                          <motion.button
                            type="button"
                            whileHover={{ scale: 1.03 }}
                            whileTap={{ scale: 0.97 }}
                            onClick={handlePasteLocation}
                            disabled={
                              locationPasting ||
                              editSaving ||
                              !locationPaste.trim()
                            }
                            className="
                              w-full sm:w-auto
                              shrink-0
                              flex items-center justify-center gap-2
                              px-4 py-2.5
                              rounded-lg
                              bg-emerald-500/10
                              border border-emerald-500/20
                              text-emerald-400
                              text-xs font-bold
                              hover:bg-emerald-500/20
                              disabled:opacity-40
                              transition-colors
                            "
                          >
                            {locationPasting ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Navigation className="w-4 h-4" />
                            )}

                            {locationPasting ? "Finding..." : "Extract"}
                          </motion.button>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div className="min-w-0">
                            <span className="text-[10px] text-stone-500 block mb-1">
                              Latitude
                            </span>

                            <input
                              type="number"
                              step="any"
                              value={editForm.lat}
                              onChange={(e) =>
                                updateField("lat", e.target.value)
                              }
                              placeholder="21.9588"
                              disabled={editSaving}
                              className={inputClass}
                            />
                          </div>

                          <div className="min-w-0">
                            <span className="text-[10px] text-stone-500 block mb-1">
                              Longitude
                            </span>

                            <input
                              type="number"
                              step="any"
                              value={editForm.lng}
                              onChange={(e) =>
                                updateField("lng", e.target.value)
                              }
                              placeholder="96.0891"
                              disabled={editSaving}
                              className={inputClass}
                            />
                          </div>
                        </div>

                        {editForm.lat !== "" &&
                          editForm.lng !== "" && (
                            <motion.a
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              href={`https://www.google.com/maps?q=${editForm.lat},${editForm.lng}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 text-[10px] font-bold text-emerald-400 hover:text-emerald-300"
                            >
                              <Link2 className="w-3 h-3" />
                              View location on Google Maps
                            </motion.a>
                          )}
                      </div>
                    </div>
                  </motion.section>

                  <div className="border-t border-white/[0.06]" />

                  {/* Section 03 */}
                  <motion.section variants={sectionVariants}>
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <SectionHeader
                        number="03"
                        title="Event Gallery"
                        description="Manage event photos and cover images."
                      />

                      <div className="shrink-0 px-2 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-black">
                        {gallery.length}/{MAX_IMAGES}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <AnimatePresence mode="popLayout">
                        {gallery.map((img, index) => (
                          <motion.div
                            key={img.id}
                            layout
                            initial={{
                              opacity: 0,
                              scale: 0.8,
                              y: 15,
                            }}
                            animate={{
                              opacity: 1,
                              scale: 1,
                              y: 0,
                            }}
                            exit={{
                              opacity: 0,
                              scale: 0.7,
                              y: 10,
                            }}
                            transition={{
                              type: "spring",
                              stiffness: 350,
                              damping: 25,
                            }}
                            className="
                              group relative
                              aspect-square min-w-0
                              rounded-xl overflow-hidden
                              border border-white/10
                              bg-white/5
                            "
                          >
                            <img
                              src={img.preview || img.url}
                              alt={`Event photo ${index + 1}`}
                              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                            />

                            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/20 opacity-80 group-hover:opacity-100 transition-opacity" />

                            {index === 0 && (
                              <div className="absolute top-1.5 left-1.5 px-2 py-1 rounded-md bg-emerald-500 text-white text-[8px] font-black shadow-lg">
                                COVER
                              </div>
                            )}

                            <div className="absolute bottom-1.5 left-1.5 right-1.5 flex items-center justify-between gap-1">
                              <span className="text-[9px] text-white font-bold truncate">
                                Photo {index + 1}
                              </span>

                              <div className="flex items-center gap-1">
                                <label
                                  className="
                                    w-7 h-7 shrink-0
                                    flex items-center justify-center
                                    rounded-lg
                                    bg-black/50
                                    border border-white/20
                                    text-white
                                    hover:bg-emerald-500
                                    cursor-pointer
                                    transition-colors
                                  "
                                  title="Replace image"
                                >
                                  <Pencil className="w-3 h-3" />

                                  <input
                                    type="file"
                                    accept=".jpg,.jpeg,.png,.webp"
                                    className="hidden"
                                    disabled={editSaving}
                                    onChange={(e) => {
                                      handleReplaceImage(
                                        index,
                                        e.target.files?.[0]
                                      );

                                      e.target.value = "";
                                    }}
                                  />
                                </label>

                                <motion.button
                                  type="button"
                                  whileHover={{ scale: 1.1 }}
                                  whileTap={{ scale: 0.9 }}
                                  onClick={() =>
                                    handleRemoveImage(index)
                                  }
                                  disabled={editSaving}
                                  aria-label="Remove image"
                                  className="
                                    w-7 h-7 shrink-0
                                    flex items-center justify-center
                                    rounded-lg
                                    bg-rose-500/80
                                    text-white
                                    hover:bg-rose-500
                                    transition-colors
                                    disabled:opacity-40
                                  "
                                >
                                  <Trash2 className="w-3 h-3" />
                                </motion.button>
                              </div>
                            </div>

                            {img.file && (
                              <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-black/50" />
                            )}
                          </motion.div>
                        ))}
                      </AnimatePresence>

                      {gallery.length < MAX_IMAGES && (
                        <motion.button
                          type="button"
                          whileHover={{
                            scale: 1.03,
                            borderColor: "rgba(16,185,129,0.6)",
                          }}
                          whileTap={{ scale: 0.96 }}
                          onClick={() => fileInputRef.current?.click()}
                          disabled={editSaving}
                          className="
                            aspect-square min-w-0
                            rounded-xl
                            border-2 border-dashed
                            border-white/15
                            bg-white/[0.02]
                            hover:bg-emerald-500/[0.05]
                            flex flex-col items-center justify-center
                            gap-2
                            transition-colors
                            disabled:opacity-40
                          "
                        >
                          <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-emerald-500/10 text-emerald-400">
                            <Plus className="w-5 h-5" />
                          </div>

                         <span className="text-[10px] font-bold text-stone-400">
                            Add Photos
                          </span>
                        </motion.button>
                      )}
                    </div>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp"
                      multiple
                      onChange={handleAddImages}
                      className="hidden"
                    />

                    <AnimatePresence>
                      {fileError && (
                        <motion.p
                          initial={{ opacity: 0, y: -5 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          className="mt-3 text-[10px] text-rose-400 font-medium break-words"
                        >
                          {fileError}
                        </motion.p>
                      )}
                    </AnimatePresence>

                    <div className="flex items-center gap-2 mt-3 text-[10px] text-stone-500">
                      <UploadCloud className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        JPG, PNG or WEBP · Maximum 5MB per image
                      </span>
                    </div>
                  </motion.section>

                  <div className="h-1" />
                </div>
              </div>

              {/* Normal Footer - Not Sticky */}
              <div
                className="
                  relative z-30 shrink-0
                  flex flex-col-reverse sm:flex-row
                  items-center justify-between
                  gap-2 sm:gap-3
                  px-3 sm:px-4 md:px-5
                  py-3 sm:py-4
                  border-t border-white/[0.07]
                  bg-[#111713]
                "
              >
                <p className="hidden sm:flex items-center gap-2 text-[10px] text-stone-500">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                  Review your changes before saving.
                </p>

                <div className="flex items-center justify-end gap-2 w-full sm:w-auto">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={handleClose}
                    disabled={editSaving}
                    className="
                      flex-1 sm:flex-none
                      px-4 py-2.5
                      rounded-lg
                      text-xs font-bold
                      text-stone-400
                      hover:text-white
                      hover:bg-white/[0.06]
                      border border-white/[0.07]
                      sm:border-transparent
                      transition-colors
                      disabled:opacity-40
                    "
                  >
                    Cancel
                  </motion.button>

                  <motion.button
                    type="submit"
                    whileHover={!editSaving ? { scale: 1.03 } : {}}
                    whileTap={!editSaving ? { scale: 0.97 } : {}}
                    disabled={editSaving}
                    className="
                      flex-1 sm:flex-none
                      min-w-0 sm:min-w-[145px]
                      flex items-center justify-center gap-2
                      px-4 py-2.5
                      rounded-lg
                      bg-gradient-to-r
                      from-emerald-600 to-green-500
                      text-white text-xs font-black
                      shadow-lg shadow-emerald-900/30
                      hover:shadow-emerald-500/20
                      transition-all
                      disabled:opacity-50
                      disabled:cursor-not-allowed
                    "
                  >
                    {editSaving ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Saving...
                      </>
                    ) : editSuccessMsg ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        Updated!
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        Save Changes
                      </>
                    )}
                  </motion.button>
                </div>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}