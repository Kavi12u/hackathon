
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

import {
  LogIn,
  AlertCircle,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Leaf,
  ArrowRight,
  ShieldCheck,
  Users,
  Building2,
  Check,
  Globe2,
  Heart,
  TreePine,
  Recycle,
  Sparkles,
} from "lucide-react";

const ROLE_OPTIONS = [
  {
    id: "volunteer",
    icon: Users,
    description: "Make a positive impact",
  },
  {
    id: "organization",
    icon: Building2,
    description: "Grow your community",
  },
];

const styles = `
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800;900&family=Noto+Sans+Myanmar:wght@400;500;600;700;800&display=swap');

@keyframes eco-enter {
  from { opacity: 0; transform: translateY(24px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes eco-float {
  0%, 100% { transform: translateY(0) rotate(0deg); }
  50% { transform: translateY(-16px) rotate(5deg); }
}

@keyframes eco-float-slow {
  0%, 100% { transform: translateY(0) translateX(0); }
  50% { transform: translateY(12px) translateX(8px); }
}

@keyframes eco-pulse {
  0%, 100% { opacity: .45; transform: scale(1); }
  50% { opacity: .8; transform: scale(1.08); }
}

@keyframes eco-shine {
  from { transform: translateX(-150%); }
  to { transform: translateX(150%); }
}

@keyframes eco-spin {
  to { transform: rotate(360deg); }
}

/* =========================================
   THEME VARIABLES
========================================= */

.eco-login {
  --page: #f4f7f5;
  --page-glow: rgba(16, 185, 129, .12);
  --page-glow-two: rgba(20, 184, 166, .09);

  --heading: #142d25;
  --heading-accent: #0d9668;
  --body: #64776d;
  --feature-text: #40594c;

  --card: rgba(255, 255, 255, .94);
  --card-border: #e5ece8;
  --card-shadow: 0 24px 70px rgba(15, 45, 32, .09);

  --title: #183c2d;
  --subtitle: #899990;

  --label: #365344;
  --input-bg: #f8faf9;
  --input-border: #e1eae5;
  --input-text: #254734;
  --placeholder: #a0aea6;

  --role-bg: #f9fbfa;
  --role-border: #e3ebe6;
  --role-text: #52695d;
  --role-active-bg: #e9f8ef;
  --role-active-border: #36a873;
  --role-active-text: #167347;

  --icon-bg: #edf5f0;
  --icon-color: #16865b;

  --divider: #e9efeb;
  --muted: #899990;

  --error-bg: #fff2f0;
  --error-border: #f3d3cf;
  --error-text: #b5473f;

  position: relative;
  isolation: isolate;
  min-height: 100dvh;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 48px 24px;
  overflow: hidden;

  background:
    radial-gradient(ellipse at 8% 10%, var(--page-glow), transparent 38%),
    radial-gradient(ellipse at 92% 90%, var(--page-glow-two), transparent 36%),
    var(--page);

  color: var(--heading);
  font-family: 'DM Sans', 'Noto Sans Myanmar', sans-serif;
  transition: background .3s ease, color .3s ease;
}

.eco-login.is-dark {
  --page: #0b1512;
  --page-glow: rgba(16, 185, 129, .10);
  --page-glow-two: rgba(20, 184, 166, .08);

  --heading: #edf8f1;
  --heading-accent: #55d69a;
  --body: #9aafa3;
  --feature-text: #c3d5ca;

  --card: rgba(20, 35, 29, .96);
  --card-border: rgba(148, 190, 164, .15);
  --card-shadow: 0 28px 85px rgba(0, 0, 0, .35);

  --title: #f0faf4;
  --subtitle: #91a99a;

  --label: #d4e5da;
  --input-bg: rgba(255, 255, 255, .045);
  --input-border: rgba(180, 211, 190, .17);
  --input-text: #edf8f1;
  --placeholder: #71897a;

  --role-bg: rgba(255, 255, 255, .035);
  --role-border: rgba(180, 211, 190, .15);
  --role-text: #b5c9bb;
  --role-active-bg: rgba(27, 153, 94, .17);
  --role-active-border: #36b77a;
  --role-active-text: #80e5ae;

  --icon-bg: rgba(255, 255, 255, .07);
  --icon-color: #65dba0;

  --divider: rgba(180, 211, 190, .13);
  --muted: #81978a;

  --error-bg: rgba(185, 58, 58, .12);
  --error-border: rgba(239, 120, 120, .22);
  --error-text: #ffaaa3;
}

/* =========================================
   BACKGROUND
========================================= */

.eco-background {
  position: absolute;
  inset: 0;
  z-index: -1;
  overflow: hidden;
  pointer-events: none;
}

.eco-background::before {
  content: "";
  position: absolute;
  inset: 0;
  opacity: .25;
  background-image: radial-gradient(#8eae91 1px, transparent 1px);
  background-size: 32px 32px;
  mask-image: linear-gradient(to bottom, black, transparent 75%);
}

.eco-login.is-dark .eco-background::before {
  opacity: .12;
  background-image: radial-gradient(rgba(180, 220, 195, .7) 1px, transparent 1px);
}

.eco-orb {
  position: absolute;
  border-radius: 50%;
  filter: blur(85px);
  animation: eco-pulse 9s ease-in-out infinite;
}

.eco-orb-one {
  width: 400px;
  height: 400px;
  background: rgba(16, 185, 129, .14);
  top: -180px;
  left: -120px;
}

.eco-orb-two {
  width: 440px;
  height: 440px;
  background: rgba(20, 184, 166, .12);
  bottom: -200px;
  right: -120px;
  animation-delay: 3s;
}

.eco-login.is-dark .eco-orb-one {
  background: rgba(16, 185, 129, .13);
}

.eco-login.is-dark .eco-orb-two {
  background: rgba(20, 184, 166, .10);
}

.eco-decoration {
  position: absolute;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  color: rgba(38, 107, 67, .15);
  animation: eco-float 9s ease-in-out infinite;
}

.eco-decoration-one {
  width: 130px;
  height: 130px;
  top: 12%;
  right: 8%;
  background: rgba(255, 255, 255, .35);
  border: 1px solid rgba(79, 139, 90, .12);
}

.eco-decoration-two {
  width: 80px;
  height: 80px;
  bottom: 12%;
  left: 6%;
  background: rgba(255, 255, 255, .3);
  animation: eco-float-slow 10s ease-in-out infinite;
}

.eco-decoration-three {
  top: 20%;
  left: 42%;
  animation-delay: 2s;
}

.eco-login.is-dark .eco-decoration {
  color: rgba(100, 220, 160, .13);
}

.eco-login.is-dark .eco-decoration-one,
.eco-login.is-dark .eco-decoration-two {
  background: rgba(255, 255, 255, .025);
  border-color: rgba(180, 220, 195, .10);
}

/* =========================================
   LAYOUT
========================================= */

.eco-layout {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(380px, 460px);
  align-items: center;
  gap: clamp(45px, 7vw, 100px);
  width: 100%;
  max-width: 1080px;
  margin: auto;
}

.eco-intro {
  animation: eco-enter .8s cubic-bezier(.2,.8,.2,1) both;
}

.eco-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  padding: 9px 15px;
  border: 1px solid var(--card-border);
  border-radius: 999px;
  background: var(--card);
  color: var(--heading-accent);
  font-size: 10px;
  font-weight: 850;
  letter-spacing: .14em;
  text-transform: uppercase;
  box-shadow: 0 5px 18px rgba(35, 83, 48, .04);
}

.eco-status-dot {
  width: 8px;
  height: 8px;
  flex-shrink: 0;
  border-radius: 50%;
  background: #20a464;
  box-shadow: 0 0 0 4px rgba(32, 164, 100, .12);
}

.eco-heading {
  margin-top: 28px;
  color: var(--heading);
  font-size: clamp(38px, 4.5vw, 59px);
  font-weight: 900;
  letter-spacing: -.055em;
  line-height: 1.2;
}

.eco-heading-accent {
  display: block;
  margin-top: 8px;
  color: var(--heading-accent);
}

.eco-intro-text {
  max-width: 440px;
  margin-top: 20px;
  color: var(--body);
  font-size: 15px;
  line-height: 1.9;
}

.eco-feature-list {
  display: grid;
  gap: 15px;
  margin-top: 34px;
}

.eco-feature {
  display: flex;
  align-items: center;
  gap: 14px;
  color: var(--feature-text);
  font-size: 13px;
  font-weight: 650;
}

.eco-feature-icon {
  display: flex;
  width: 42px;
  height: 42px;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--card-border);
  border-radius: 14px;
  background: var(--card);
  color: var(--icon-color);
  box-shadow: 0 5px 15px rgba(34, 87, 49, .05);
  transition: transform .3s ease, background .3s ease;
}

.eco-feature:hover .eco-feature-icon {
  transform: translateY(-4px) rotate(-5deg);
  background: var(--icon-bg);
}

.eco-intro-bottom {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 42px;
  color: var(--muted);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: .08em;
}

.eco-intro-bottom span {
  width: 35px;
  height: 1px;
  background: var(--card-border);
}

/* =========================================
   LOGIN CARD
========================================= */

.eco-login-content {
  width: 100%;
  animation: eco-enter .8s .12s cubic-bezier(.2,.8,.2,1) both;
}

.eco-glass-card {
  position: relative;
  overflow: hidden;
  padding: 34px;
  border: 1px solid var(--card-border);
  border-radius: 28px;
  background: var(--card);
  box-shadow: var(--card-shadow);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  transition: background .3s ease, border-color .3s ease, box-shadow .3s ease;
}

.eco-card-accent {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 4px;
  background: linear-gradient(90deg, #16834d, #38b879, #80d99b);
}

.eco-card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  margin-bottom: 28px;
}

.eco-card-title {
  color: var(--title);
  font-size: 25px;
  font-weight: 900;
  letter-spacing: -.045em;
}

.eco-card-subtitle {
  margin-top: 7px;
  color: var(--subtitle);
  font-size: 12px;
  line-height: 1.8;
}

.eco-logo {
  display: flex;
  width: 49px;
  height: 49px;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--card-border);
  border-radius: 16px;
  background: var(--icon-bg);
  color: var(--icon-color);
}

/* =========================================
   FORM FIELDS
========================================= */

.eco-field {
  margin-bottom: 19px;
}

.eco-label {
  display: block;
  margin-bottom: 9px;
  color: var(--label);
  font-size: 12px;
  font-weight: 800;
}

.eco-input-wrap {
  position: relative;
}

.eco-input-icon {
  position: absolute;
  top: 50%;
  left: 16px;
  transform: translateY(-50%);
  color: var(--muted);
  transition: color .25s ease;
  pointer-events: none;
}

.eco-input-wrap:focus-within .eco-input-icon {
  color: var(--heading-accent);
}

.eco-glass-input {
  width: 100%;
  height: 53px;
  padding: 0 46px;
  border: 1px solid var(--input-border);
  border-radius: 14px;
  outline: none;
  background: var(--input-bg);
  color: var(--input-text);
  font-family: inherit;
  font-size: 13px;
  font-weight: 550;
  transition: all .25s ease;
}

.eco-glass-input::placeholder {
  color: var(--placeholder);
}

.eco-glass-input:hover {
  border-color: var(--heading-accent);
}

.eco-glass-input:focus {
  border-color: var(--heading-accent);
  box-shadow: 0 0 0 4px rgba(16, 163, 106, .11);
}

.eco-password-toggle {
  position: absolute;
  top: 50%;
  right: 9px;
  display: flex;
  width: 35px;
  height: 35px;
  align-items: center;
  justify-content: center;
  transform: translateY(-50%);
  border-radius: 10px;
  color: var(--muted);
  transition: all .2s ease;
}

.eco-password-toggle:hover {
  background: var(--icon-bg);
  color: var(--icon-color);
}

/* =========================================
   ROLE SELECTION
========================================= */

.eco-role-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 11px;
}

.eco-role {
  position: relative;
  display: flex;
  min-width: 0;
  min-height: 105px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px 8px;
  border: 1px solid var(--role-border);
  border-radius: 16px;
  background: var(--role-bg);
  color: var(--role-text);
  text-align: center;
  transition: all .25s ease;
}

.eco-role:hover {
  transform: translateY(-3px);
  border-color: var(--role-active-border);
  background: var(--role-active-bg);
}

.eco-role[aria-checked="true"] {
  border-color: var(--role-active-border);
  background: var(--role-active-bg);
  color: var(--role-active-text);
  box-shadow: 0 5px 18px rgba(38, 126, 66, .08);
}

.eco-role-icon {
  display: flex;
  width: 36px;
  height: 36px;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  background: var(--icon-bg);
  color: var(--muted);
  transition: all .25s ease;
}

.eco-role[aria-checked="true"] .eco-role-icon {
  background: var(--role-active-bg);
  color: var(--role-active-text);
  transform: scale(1.08);
}

.eco-role-name {
  font-size: 11px;
  font-weight: 850;
}

.eco-role-description {
  color: var(--muted);
  font-size: 9px;
}

.eco-role-check {
  position: absolute;
  top: 8px;
  right: 8px;
  display: flex;
  width: 19px;
  height: 19px;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: #1c9b5c;
  color: #fff;
  animation: eco-enter .2s ease both;
}

/* =========================================
   SUBMIT BUTTON
========================================= */

.eco-submit {
  position: relative;
  display: flex;
  width: 100%;
  min-height: 54px;
  align-items: center;
  justify-content: center;
  gap: 10px;
  overflow: hidden;
  margin-top: 23px;
  border-radius: 14px;
  background: linear-gradient(110deg, #16834d, #159c60 55%, #08794b);
  color: #fff;
  font-family: inherit;
  font-size: 13px;
  font-weight: 850;
  box-shadow: 0 9px 22px rgba(21, 139, 77, .2);
  transition: all .3s ease;
}

.eco-submit::before {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(100deg, transparent, rgba(255,255,255,.23), transparent);
  transform: translateX(-150%);
}

.eco-submit:hover:not(:disabled)::before {
  animation: eco-shine .8s ease;
}

.eco-submit:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 14px 28px rgba(21, 139, 77, .28);
  filter: brightness(1.04);
}

.eco-submit:active:not(:disabled) {
  transform: scale(.985);
}

.eco-submit:disabled {
  cursor: not-allowed;
  opacity: .6;
}

.eco-spinner {
  width: 19px;
  height: 19px;
  border: 2px solid rgba(255,255,255,.35);
  border-top-color: #fff;
  border-radius: 50%;
  animation: eco-spin .7s linear infinite;
}

/* =========================================
   ERROR
========================================= */

.eco-error {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin-bottom: 18px;
  padding: 12px 14px;
  border: 1px solid var(--error-border);
  border-radius: 13px;
  background: var(--error-bg);
  color: var(--error-text);
  font-size: 12px;
  line-height: 1.7;
}

/* =========================================
   REGISTER & TRUST
========================================= */

.eco-register {
  margin-top: 23px;
  padding-top: 20px;
  border-top: 1px solid var(--divider);
  color: var(--muted);
  text-align: center;
  font-size: 12px;
}

.eco-register button {
  color: var(--heading-accent);
  font-weight: 850;
  text-decoration: underline;
  text-decoration-color: var(--heading-accent);
  text-underline-offset: 4px;
  transition: color .2s;
}

.eco-register button:hover {
  color: var(--heading);
}

.eco-trust {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: 17px;
  margin-top: 19px;
  color: var(--muted);
  font-size: 10px;
  font-weight: 700;
}

.eco-trust-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

/* =========================================
   ACCESSIBILITY
========================================= */

.eco-login button:focus-visible,
.eco-login input:focus-visible {
  outline: 2px solid var(--heading-accent);
  outline-offset: 3px;
}

/* Myanmar font support */

.eco-login:lang(my),
.eco-login :lang(my) {
  font-family: 'Noto Sans Myanmar', 'Myanmar Text', 'Padauk', sans-serif;
  letter-spacing: 0;
  word-spacing: 0;
  line-height: 1.9;
}

.eco-login .eco-heading:lang(my) {
  line-height: 1.55;
  font-weight: 800;
}

.eco-login .eco-intro-text:lang(my),
.eco-login .eco-card-subtitle:lang(my) {
  line-height: 2;
}

.eco-login .eco-label:lang(my),
.eco-login .eco-role-name:lang(my),
.eco-login .eco-submit:lang(my) {
  line-height: 1.8;
}

/* =========================================
   RESPONSIVE
========================================= */

@media (max-width: 850px) {
  .eco-login {
    padding: 38px 20px;
  }

  .eco-layout {
    max-width: 470px;
    grid-template-columns: 1fr;
    gap: 30px;
  }

  .eco-intro {
    text-align: center;
  }

  .eco-heading {
    margin-top: 20px;
    font-size: clamp(34px, 7vw, 46px);
  }

  .eco-intro-text {
    margin-left: auto;
    margin-right: auto;
  }

  .eco-feature-list,
  .eco-intro-bottom {
    display: none;
  }

  .eco-login-content {
    max-width: 460px;
    margin: auto;
  }

  .eco-decoration-one {
    width: 90px;
    height: 90px;
    right: -25px;
  }
}

@media (max-width: 480px) {
  .eco-login {
    padding: 28px 14px;
  }

  .eco-layout {
    gap: 24px;
  }

  .eco-heading {
    font-size: 32px;
  }

  .eco-intro-text {
    margin-top: 12px;
    font-size: 13px;
  }

  .eco-eyebrow {
    padding: 8px 12px;
    font-size: 9px;
  }

  .eco-glass-card {
    padding: 24px 19px;
    border-radius: 22px;
  }

  .eco-card-title {
    font-size: 22px;
  }

  .eco-role {
    min-height: 100px;
  }

  .eco-role-description {
    font-size: 9px;
  }

  .eco-decoration-one {
    opacity: .5;
  }

  .eco-trust {
    gap: 12px;
  }
}

@media (max-width: 360px) {
  .eco-login {
    padding-inline: 10px;
  }

  .eco-glass-card {
    padding: 21px 15px;
  }

  .eco-card-title {
    font-size: 20px;
  }

  .eco-role-grid {
    gap: 7px;
  }

  .eco-role {
    padding-inline: 5px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .eco-login *,
  .eco-login *::before,
  .eco-login *::after {
    animation-duration: .01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: .01ms !important;
    scroll-behavior: auto !important;
  }
}
`;

export default function Login() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { login } = useAuth();
  const { isDark } = useTheme();

  const isMyanmar = i18n.language?.startsWith("my");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("volunteer");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    if (!email.trim() || !password) {
      setErrorMsg("Please enter your email and password.");
      return;
    }

    setLoading(true);
    setErrorMsg("");

    try {
      const loggedInUser = await login(
        email.trim(),
        password,
        role
      );

      navigate(
        loggedInUser.role === "admin" ? "/admin" : "/",
        { replace: true }
      );
    } catch (err) {
      console.error("Login error:", err);

      setErrorMsg(
        err.response?.data?.error?.message ||
        t("pages.login.invalidCredentials") ||
        "Invalid email or password."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRoleKeyDown = (e, currentIndex) => {
    let nextIndex = currentIndex;

    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      nextIndex = (currentIndex + 1) % ROLE_OPTIONS.length;
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      nextIndex =
        (currentIndex - 1 + ROLE_OPTIONS.length) %
        ROLE_OPTIONS.length;
    } else {
      return;
    }

    e.preventDefault();
    setRole(ROLE_OPTIONS[nextIndex].id);

    document
      .getElementById(`login-role-${ROLE_OPTIONS[nextIndex].id}`)
      ?.focus();
  };

  return (
    <>
      <style>{styles}</style>

      <main
        className={`eco-login ${isDark ? "is-dark" : "is-light"}`}
        lang={isMyanmar ? "my" : "en"}
      >
        {/* Background */}
        <div className="eco-background">
          <div className="eco-orb eco-orb-one" />
          <div className="eco-orb eco-orb-two" />

          <div className="eco-decoration eco-decoration-one">
            <TreePine size={54} />
          </div>

          <div className="eco-decoration eco-decoration-two">
            <Leaf size={34} />
          </div>

          <div className="eco-decoration eco-decoration-three">
            <Sparkles size={28} />
          </div>
        </div>

        <div className="eco-layout">
          {/* Introduction */}
          <section className="eco-intro">
            <div className="eco-eyebrow">
              <span className="eco-status-dot" />
              Welcome to Eco Link
              <Leaf size={13} />
            </div>

            <h1 className="eco-heading">
              {t("pages.login.title")}
              <span className="eco-heading-accent">
                Eco Link Community
              </span>
            </h1>

            <p className="eco-intro-text">
              {t("pages.login.subtitle")}
            </p>

            <div className="eco-feature-list">
              <div className="eco-feature">
                <div className="eco-feature-icon">
                  <Heart size={19} />
                </div>
                <span>
                  Make a meaningful difference in your community.
                </span>
              </div>

              <div className="eco-feature">
                <div className="eco-feature-icon">
                  <TreePine size={19} />
                </div>
                <span>
                  Connect with people who care about our planet.
                </span>
              </div>

              <div className="eco-feature">
                <div className="eco-feature-icon">
                  <Recycle size={19} />
                </div>
                <span>
                  Turn small actions into a greener future.
                </span>
              </div>
            </div>

            <div className="eco-intro-bottom">
              <span />
              GROW TOGETHER. MAKE A DIFFERENCE.
            </div>
          </section>

          {/* Login card */}
          <section className="eco-login-content">
            <div className="eco-glass-card">
              <div className="eco-card-accent" />

              <div className="eco-card-header">
                <div>
                  <h2 className="eco-card-title">
                    Sign in to continue
                  </h2>

                  <p className="eco-card-subtitle">
                    Your journey towards a greener world starts here.
                  </p>
                </div>

                <div className="eco-logo">
                  <Leaf size={24} />
                </div>
              </div>

              {/* Error */}
              {errorMsg && (
                <div role="alert" className="eco-error">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleSubmit}>
                {/* Email */}
                <div className="eco-field">
                  <label
                    htmlFor="input-login-email"
                    className="eco-label"
                  >
                    Email Address
                  </label>

                  <div className="eco-input-wrap">
                    <Mail className="eco-input-icon" size={18} />

                    <input
                      id="input-login-email"
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="e.g. volunteer@greenpulse.eco"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setErrorMsg("");
                      }}
                      className="eco-glass-input"
                    />
                  </div>
                </div>

                {/* Password */}
                <div className="eco-field">
                  <label
                    htmlFor="input-login-password"
                    className="eco-label"
                  >
                    Password
                  </label>

                  <div className="eco-input-wrap">
                    <Lock className="eco-input-icon" size={18} />

                    <input
                      id="input-login-password"
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setErrorMsg("");
                      }}
                      className="eco-glass-input"
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      aria-pressed={showPassword}
                      className="eco-password-toggle"
                    >
                      {showPassword
                        ? <EyeOff size={18} />
                        : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                {/* Role selection */}
                <fieldset
                  className="min-w-0"
                  role="radiogroup"
                  aria-label={t("pages.login.roleSelect")}
                >
                  <legend className="eco-label">
                    {t("pages.login.roleSelect")}
                  </legend>

                  <div className="eco-role-grid">
                    {ROLE_OPTIONS.map((item, index) => {
                      const Icon = item.icon;
                      const active = role === item.id;

                      return (
                        <button
                          key={item.id}
                          id={`login-role-${item.id}`}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          tabIndex={active ? 0 : -1}
                          onClick={() => setRole(item.id)}
                          onKeyDown={(e) =>
                            handleRoleKeyDown(e, index)
                          }
                          className="eco-role"
                        >
                          <div className="eco-role-icon">
                            <Icon size={19} />
                          </div>

                          <span className="eco-role-name">
                            {item.id === "volunteer"
                              ? t("pages.login.roleVolunteer")
                              : t("pages.login.roleOrganizer")}
                          </span>

                          <span className="eco-role-description">
                            {item.description}
                          </span>

                          {active && (
                            <span className="eco-role-check">
                              <Check size={12} strokeWidth={3} />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                {/* Submit */}
                <button
                  id="btn-login-submit"
                  type="submit"
                  disabled={loading}
                  className="eco-submit"
                >
                  {loading ? (
                    <>
                      <span className="eco-spinner" />
                      <span>Signing in...</span>
                    </>
                  ) : (
                    <>
                      <LogIn size={18} />
                      <span>Sign In to Eco Link</span>
                      <ArrowRight size={17} />
                    </>
                  )}
                </button>
              </form>

              {/* Register */}
              <div className="eco-register">
                Don't have an account?{" "}
                <button
                  type="button"
                  onClick={() => navigate("/register")}
                >
                  Register here
                </button>
              </div>

              {/* Trust */}
              <div className="eco-trust">
                <span className="eco-trust-item">
                  <ShieldCheck size={14} />
                  Secure Login
                </span>

                <span className="eco-trust-item">
                  <Globe2 size={14} />
                  Eco Community
                </span>
              </div>
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
