import React from "react";
import { useTranslation } from "react-i18next";
import { BookOpen } from "lucide-react";

const SECTIONS = [
  { key: "section1", emoji: "♻️" },
  { key: "section2", emoji: "🌳" },
  { key: "section3", emoji: "🌊" },
  { key: "section4", emoji: "💧" },
  { key: "section5", emoji: "🏡" },
  { key: "section6", emoji: "📢" },
];

export default function EcoKnowledge() {
  const { t } = useTranslation();

  return (
    <div className="space-y-8">
      {/* Hero Header */}
      <section className="glass-panel rounded-3xl p-6 sm:p-8 relative overflow-hidden">
        <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-gradient-to-br from-emerald-300/40 via-teal-200/30 to-transparent blur-3xl pointer-events-none" />
        <div className="relative max-w-2xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-emerald-500/15 text-emerald-800 border border-emerald-500/25 backdrop-blur-md mb-3">
            <BookOpen className="w-3 h-3" />
            <span>{t("pages.ecoKnowledge.subtitle")}</span>
          </span>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 leading-tight">
            {t("pages.ecoKnowledge.title1")}
            <span className="bg-gradient-to-r from-emerald-600 to-teal-500 bg-clip-text text-transparent">
              {t("pages.ecoKnowledge.title2")}
            </span>
            {t("pages.ecoKnowledge.title3")}
          </h1>
          <p className="text-sm text-slate-600 mt-2 leading-relaxed font-medium">
            {t("pages.ecoKnowledge.description")}
          </p>
        </div>
      </section>

      {/* Editorial Guide Content */}
      <section className="glass-panel rounded-3xl p-6 sm:p-8 space-y-8">
        {SECTIONS.map((section, idx) => (
          <React.Fragment key={section.key}>
            {idx > 0 && <hr className="border-white/60" />}
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <span className="text-2xl">{section.emoji}</span>
                <h2 className="text-lg font-black text-slate-900">
                  {t(`pages.ecoKnowledge.${section.key}Title`)}
                </h2>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed pl-0 sm:pl-11">
                {t(`pages.ecoKnowledge.${section.key}Content`)}
              </p>
            </div>
          </React.Fragment>
        ))}
      </section>
    </div>
  );
}
