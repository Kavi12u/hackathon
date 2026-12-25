
import React from "react";
import { useTranslation } from "react-i18next";
import { BookOpen, ArrowDown, Sparkles, BadgeQuestionMark } from "lucide-react";
import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from "framer-motion";

const SECTIONS = [
  { key: "section1", emoji: "♻️", number: "01" },
  { key: "section2", emoji: "🌳", number: "02" },
  { key: "section3", emoji: "🌊", number: "03" },
  { key: "section4", emoji: "💧", number: "04" },
  { key: "section5", emoji: "🏡", number: "05" },
  { key: "section6", emoji: "📢", number: "06" },
];

const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.12,
      delayChildren: 0.1,
    },
  },
};

const fadeUpVariants = {
  hidden: {
    opacity: 0,
    y: 28,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.65,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

const sectionVariants = {
  hidden: {
    opacity: 0,
    y: 35,
    scale: 0.98,
  },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.65,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

export default function EcoKnowledge() {
  const { t } = useTranslation();
  const shouldReduceMotion = useReducedMotion();

  const motionContainer = shouldReduceMotion
    ? {}
    : {
        variants: containerVariants,
        initial: "hidden",
        whileInView: "visible",
        viewport: {
          once: true,
          amount: 0.12,
        },
      };

  const motionItem = shouldReduceMotion
    ? {}
    : {
        variants: fadeUpVariants,
      };

  return (
    <motion.div
      className="space-y-8 sm:space-y-10 pb-8"
      initial={shouldReduceMotion ? false : "hidden"}
      animate={shouldReduceMotion ? undefined : "visible"}
      variants={containerVariants}
    >
      {/* Hero Section */}
      <motion.section
        className="relative isolate overflow-hidden rounded-[2rem] border border-emerald-500/15 bg-gradient-to-br from-emerald-950 via-teal-950 to-slate-950 p-6 sm:p-9 lg:p-11 shadow-xl shadow-emerald-950/10"
        variants={fadeUpVariants}
      >
        {/* Background Decorations */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <motion.div
            className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-emerald-400/15 blur-[90px]"
            animate={
              shouldReduceMotion
                ? undefined
                : {
                    x: [0, -25, 0],
                    y: [0, 20, 0],
                    scale: [1, 1.12, 1],
                  }
            }
            transition={{
              duration: 12,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />

          <motion.div
            className="absolute -bottom-32 -left-20 h-72 w-72 rounded-full bg-teal-400/10 blur-[90px]"
            animate={
              shouldReduceMotion
                ? undefined
                : {
                    x: [0, 25, 0],
                    y: [0, -20, 0],
                  }
            }
            transition={{
              duration: 15,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />

          <div className="absolute inset-0 opacity-[0.06] [background-image:radial-gradient(#ffffff_1px,transparent_1px)] [background-size:24px_24px]" />

          <div className="absolute right-8 top-8 hidden sm:block">
            <motion.div
              animate={
                shouldReduceMotion
                  ? undefined
                  : { rotate: 360 }
              }
              transition={{
                duration: 35,
                repeat: Infinity,
                ease: "linear",
              }}
              className="flex h-24 w-24 items-center justify-center rounded-full border border-emerald-300/20"
            >
              <div className="flex h-16 w-16 items-center justify-center rounded-full border border-dashed border-emerald-300/30">
                <BadgeQuestionMark className="h-7 w-7 text-emerald-300/70" />
              </div>
            </motion.div>
          </div>
        </div>

        <div className="relative z-10 max-w-3xl">
          {/* Label */}
          <motion.div
            className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-400/10 px-4 py-2 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-200 backdrop-blur-xl sm:text-xs"
            {...motionItem}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>{t("pages.ecoKnowledge.subtitle")}</span>
            <span className="h-1 w-1 rounded-full bg-emerald-300" />
          </motion.div>

          {/* Title */}
          <motion.h1
            className="max-w-2xl text-3xl font-black leading-[1.2] tracking-tight text-white sm:text-4xl lg:text-5xl"
            {...motionItem}
          >
            {t("pages.ecoKnowledge.title1")}{" "}
            <span className="bg-gradient-to-r from-emerald-300 via-teal-300 to-cyan-300 bg-clip-text text-transparent">
              {t("pages.ecoKnowledge.title2")}
            </span>{" "}
            {t("pages.ecoKnowledge.title3")}
          </motion.h1>

          {/* Description */}
          <motion.p
            className="mt-5 max-w-xl text-sm font-medium leading-7 text-emerald-50/70 sm:text-base"
            {...motionItem}
          >
            {t("pages.ecoKnowledge.description")}
          </motion.p>

          {/* Scroll Hint */}
          <motion.div
            className="mt-8 inline-flex items-center gap-2 text-xs font-bold tracking-wide text-emerald-200/70"
            {...motionItem}
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full border border-emerald-300/20 bg-emerald-300/10">
              <ArrowDown className="h-3.5 w-3.5" />
            </span>
            <span>Explore the knowledge</span>
          </motion.div>
        </div>

        {/* Decorative bottom line */}
        <div className="absolute bottom-0 left-0 h-[2px] w-full bg-gradient-to-r from-transparent via-emerald-400/60 to-transparent" />
      </motion.section>

      {/* Section Header */}
      <motion.div
        className="flex items-end justify-between gap-4 px-1"
        {...motionItem}
      >
        <div>
          <p className="mb-1 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-600 dark:text-emerald-400">
            Learn & Discover
          </p>
          <h2 className="text-xl font-black tracking-tight text-primary sm:text-2xl">
            Environmental Guide
          </h2>
        </div>

        <span className="shrink-0 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 text-[10px] font-black text-emerald-700 dark:text-emerald-300">
          {SECTIONS.length} TOPICS
        </span>
      </motion.div>

      {/* Editorial Knowledge Sections */}
      <motion.section
        className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-white/50 p-5 shadow-sm backdrop-blur-xl dark:bg-white/[0.03] sm:p-8 lg:p-10"
        {...motionContainer}
      >
        {/* Subtle decoration */}
        <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-emerald-500/[0.06] blur-3xl" />

        <div className="relative">
          {SECTIONS.map((section, idx) => (
            <React.Fragment key={section.key}>
              {idx > 0 && (
                <motion.div
                  className="my-6 sm:my-8"
                  initial={shouldReduceMotion ? false : { opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5 }}
                >
                  <div className="h-px w-full bg-gradient-to-r from-emerald-500/30 via-border to-transparent" />
                </motion.div>
              )}

              <motion.article
                className="group relative rounded-2xl p-3 transition-colors duration-300 hover:bg-emerald-500/[0.04] sm:p-5"
                variants={sectionVariants}
                whileHover={
                  shouldReduceMotion
                    ? undefined
                    : {
                        x: 5,
                        transition: { duration: 0.25 },
                      }
                }
              >
                <div className="flex items-start gap-4 sm:gap-5">
                  {/* Emoji Icon */}
                  <motion.div
                    className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-emerald-500/15 bg-gradient-to-br from-emerald-500/10 to-teal-500/10 text-2xl shadow-sm sm:h-14 sm:w-14 sm:text-3xl"
                    whileHover={
                      shouldReduceMotion
                        ? undefined
                        : {
                            scale: 1.1,
                            rotate: 5,
                            transition: {
                              type: "spring",
                              stiffness: 300,
                              damping: 15,
                            },
                          }
                    }
                  >
                    {section.emoji}

                    <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-emerald-600 text-[8px] font-black text-white dark:border-slate-950">
                      {section.number}
                    </span>
                  </motion.div>

                  {/* Content */}
                  <div className="min-w-0 flex-1 pt-1">
                    <div className="mb-3 flex items-center gap-2">
                      <h3 className="text-base font-black leading-snug text-primary transition-colors duration-300 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 sm:text-lg">
                        {t(
                          `pages.ecoKnowledge.${section.key}Title`
                        )}
                      </h3>

                      <motion.span
                        className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                      />
                    </div>

                    <p className="text-sm leading-7 text-muted sm:text-[15px] sm:leading-8">
                      {t(
                        `pages.ecoKnowledge.${section.key}Content`
                      )}
                    </p>
                  </div>
                </div>
              </motion.article>
            </React.Fragment>
          ))}
        </div>
      </motion.section>

      {/* Bottom Message */}
      <motion.div
        className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-emerald-500/15 bg-gradient-to-r from-emerald-500/[0.06] to-teal-500/[0.06] px-6 py-7 text-center"
        variants={fadeUpVariants}
      >
        <motion.div
          className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
          animate={
            shouldReduceMotion
              ? undefined
              : {
                  y: [0, -5, 0],
                }
          }
          transition={{
            duration: 3,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        >
          <BadgeQuestionMark className="h-5 w-5" />
        </motion.div>

        <p className="max-w-md text-sm font-semibold leading-relaxed text-muted">
          {t("pages.ecoKnowledge.description")}
        </p>
      </motion.div>
    </motion.div>
  );
}
