
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

import {
  UserPlus,
  TreePine,
  Building2,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Mail,
  Lock,
  Phone,
  User,
  ArrowRight,
  Leaf,
  ShieldCheck,
  Globe2,
  Check,
  Sparkles,
} from "lucide-react";

const styles = `
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800;900&family=Noto+Sans+Myanmar:wght@400;500;600;700;800&display=swap');

@keyframes register-enter {
  from { opacity: 0; transform: translateY(22px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes register-float {
  0%, 100% { transform: translateY(0) rotate(0deg); }
  50% { transform: translateY(-14px) rotate(5deg); }
}

@keyframes register-pulse {
  0%, 100% { opacity: .4; transform: scale(1); }
  50% { opacity: .8; transform: scale(1.08); }
}

@keyframes register-shine {
  from { transform: translateX(-150%); }
  to { transform: translateX(150%); }
}

@keyframes register-spin {
  to { transform: rotate(360deg); }
}

/* =========================================
   THEME
========================================= */

.eco-register-page {
  --page: #f4f7f5;
  --page-glow: rgba(16, 185, 129, .12);
  --page-glow-two: rgba(20, 184, 166, .09);

  --heading: #142d25;
  --heading-accent: #0d9668;
  --body: #64776d;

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

  --icon-bg: #edf5f0;
  --icon-color: #16865b;

  --muted: #899990;
  --divider: #e9efeb;

  --error-bg: #fff2f0;
  --error-border: #f3d3cf;
  --error-text: #b5473f;

  --success-bg: #eaf8ef;
  --success-border: #c8ead4;
  --success-text: #167347;

  --notice-bg: #f2f8f4;
  --notice-border: #e0ece4;

  position: relative;
  isolation: isolate;
  min-height: 100dvh;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 48px 20px;
  overflow: hidden;

  background:
    radial-gradient(ellipse at 8% 10%, var(--page-glow), transparent 38%),
    radial-gradient(ellipse at 92% 90%, var(--page-glow-two), transparent 36%),
    var(--page);

  color: var(--heading);
  font-family: 'DM Sans', 'Noto Sans Myanmar', sans-serif;
  transition: background .3s ease, color .3s ease;
}

.eco-register-page.is-dark {
  --page: #0b1512;
  --page-glow: rgba(16, 185, 129, .10);
  --page-glow-two: rgba(20, 184, 166, .08);

  --heading: #edf8f1;
  --heading-accent: #55d69a;
  --body: #9aafa3;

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

  --icon-bg: rgba(255, 255, 255, .07);
  --icon-color: #65dba0;

  --muted: #81978a;
  --divider: rgba(180, 211, 190, .13);

  --error-bg: rgba(185, 58, 58, .12);
  --error-border: rgba(239, 120, 120, .22);
  --error-text: #ffaaa3;

  --success-bg: rgba(22, 135, 76, .13);
  --success-border: rgba(79, 190, 123, .24);
  --success-text: #8be5ae;

  --notice-bg: rgba(255, 255, 255, .035);
  --notice-border: rgba(180, 211, 190, .13);
}

/* =========================================
   BACKGROUND DECORATION
========================================= */

.eco-register-background {
  position: absolute;
  inset: 0;
  z-index: -1;
  overflow: hidden;
  pointer-events: none;
}

.eco-register-background::before {
  content: "";
  position: absolute;
  inset: 0;
  opacity: .22;
  background-image: radial-gradient(#8eae91 1px, transparent 1px);
  background-size: 32px 32px;
  mask-image: linear-gradient(to bottom, black, transparent 75%);
}

.eco-register-page.is-dark .eco-register-background::before {
  opacity: .1;
  background-image: radial-gradient(rgba(180, 220, 195, .7) 1px, transparent 1px);
}

.eco-register-orb {
  position: absolute;
  border-radius: 50%;
  filter: blur(85px);
  animation: register-pulse 9s ease-in-out infinite;
}

.eco-register-orb-one {
  width: 400px;
  height: 400px;
  background: rgba(16, 185, 129, .14);
  top: -180px;
  left: -120px;
}

.eco-register-orb-two {
  width: 440px;
  height: 440px;
  background: rgba(20, 184, 166, .12);
  bottom: -200px;
  right: -120px;
  animation-delay: 3s;
}

.eco-register-page.is-dark .eco-register-orb-one {
  background: rgba(16, 185, 129, .13);
}

.eco-register-page.is-dark .eco-register-orb-two {
  background: rgba(20, 184, 166, .10);
}

.eco-register-decoration {
  position: absolute;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  color: rgba(38, 107, 67, .15);
  animation: register-float 9s ease-in-out infinite;
}

.eco-register-decoration-one {
  width: 125px;
  height: 125px;
  top: 10%;
  right: 8%;
  background: rgba(255, 255, 255, .35);
  border: 1px solid rgba(79, 139, 90, .12);
}

.eco-register-decoration-two {
  width: 85px;
  height: 85px;
  bottom: 10%;
  left: 6%;
  background: rgba(255, 255, 255, .3);
  animation-delay: 2s;
}

.eco-register-decoration-three {
  top: 22%;
  left: 10%;
  animation-delay: 4s;
}

.eco-register-page.is-dark .eco-register-decoration {
  color: rgba(100, 220, 160, .13);
}

.eco-register-page.is-dark .eco-register-decoration-one,
.eco-register-page.is-dark .eco-register-decoration-two {
  background: rgba(255, 255, 255, .025);
  border-color: rgba(180, 220, 195, .10);
}

/* =========================================
   MAIN LAYOUT
========================================= */

.eco-register-layout {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(390px, 470px);
  align-items: center;
  gap: clamp(40px, 7vw, 90px);
  width: 100%;
  max-width: 1080px;
  margin: auto;
}

.eco-register-intro {
  animation: register-enter .8s cubic-bezier(.2,.8,.2,1) both;
}

.eco-register-eyebrow {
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

.eco-register-dot {
  width: 8px;
  height: 8px;
  flex-shrink: 0;
  border-radius: 50%;
  background: #20a464;
  box-shadow: 0 0 0 4px rgba(32, 164, 100, .12);
}

.eco-register-heading {
  margin-top: 28px;
  color: var(--heading);
  font-size: clamp(39px, 4.5vw, 58px);
  font-weight: 900;
  letter-spacing: -.055em;
  line-height: 1.2;
}

.eco-register-heading-accent {
  display: block;
  margin-top: 8px;
  color: var(--heading-accent);
}

.eco-register-description {
  max-width: 430px;
  margin-top: 20px;
  color: var(--body);
  font-size: 15px;
  line-height: 1.9;
}

.eco-register-features {
  display: grid;
  gap: 15px;
  margin-top: 34px;
}

.eco-register-feature {
  display: flex;
  align-items: center;
  gap: 14px;
  color: var(--body);
  font-size: 13px;
  font-weight: 650;
}

.eco-register-feature-icon {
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

.eco-register-feature:hover .eco-register-feature-icon {
  transform: translateY(-4px) rotate(-5deg);
  background: var(--icon-bg);
}

.eco-register-intro-bottom {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 42px;
  color: var(--muted);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: .08em;
}

.eco-register-intro-bottom span {
  width: 35px;
  height: 1px;
  background: var(--card-border);
}

/* =========================================
   REGISTER CARD
========================================= */

.eco-register-content {
  width: 100%;
  animation: register-enter .8s .12s cubic-bezier(.2,.8,.2,1) both;
}

.eco-register-card {
  position: relative;
  overflow: hidden;
  padding: 32px;
  border: 1px solid var(--card-border);
  border-radius: 28px;
  background: var(--card);
  box-shadow: var(--card-shadow);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  transition: background .3s ease, border-color .3s ease, box-shadow .3s ease;
}

.eco-register-card-accent {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 4px;
  background: linear-gradient(90deg, #16834d, #38b879, #80d99b);
}

.eco-register-card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  margin-bottom: 25px;
}

.eco-register-card-title {
  color: var(--title);
  font-size: 25px;
  font-weight: 900;
  letter-spacing: -.045em;
}

.eco-register-card-subtitle {
  margin-top: 7px;
  color: var(--subtitle);
  font-size: 12px;
  line-height: 1.8;
}

.eco-register-logo {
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
   FORM
========================================= */

.eco-register-form {
  display: grid;
  gap: 17px;
}

.eco-register-field {
  min-width: 0;
}

.eco-register-label {
  display: block;
  margin-bottom: 8px;
  color: var(--label);
  font-size: 12px;
  font-weight: 800;
}

.eco-register-required {
  color: #e16b65;
}

.eco-register-input-wrap {
  position: relative;
}

.eco-register-input-icon {
  position: absolute;
  top: 50%;
  left: 15px;
  transform: translateY(-50%);
  color: var(--muted);
  pointer-events: none;
  transition: color .25s ease;
}

.eco-register-input-wrap:focus-within .eco-register-input-icon {
  color: var(--heading-accent);
}

.eco-register-input {
  width: 100%;
  height: 51px;
  padding: 0 45px;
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

.eco-register-input::placeholder {
  color: var(--placeholder);
}

.eco-register-input:hover {
  border-color: var(--heading-accent);
}

.eco-register-input:focus {
  border-color: var(--heading-accent);
  box-shadow: 0 0 0 4px rgba(16, 163, 106, .11);
}

.eco-register-input.is-invalid {
  border-color: #e16b65;
}

.eco-register-input.is-invalid:focus {
  box-shadow: 0 0 0 4px rgba(225, 107, 101, .10);
}

.eco-register-password-toggle {
  position: absolute;
  top: 50%;
  right: 9px;
  display: flex;
  width: 34px;
  height: 34px;
  align-items: center;
  justify-content: center;
  transform: translateY(-50%);
  border-radius: 10px;
  color: var(--muted);
  transition: all .2s ease;
}

.eco-register-password-toggle:hover {
  background: var(--icon-bg);
  color: var(--icon-color);
}

.eco-register-field-error {
  display: flex;
  align-items: flex-start;
  gap: 5px;
  margin-top: 7px;
  color: #dc625b;
  font-size: 10px;
  font-weight: 600;
  line-height: 1.7;
}

.eco-register-page.is-dark .eco-register-field-error {
  color: #ffaaa3;
}

/* =========================================
   PASSWORD HINT
========================================= */

.eco-register-password-hint {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-top: 8px;
  color: var(--muted);
  font-size: 10px;
  line-height: 1.6;
}

.eco-register-password-hint svg {
  flex-shrink: 0;
  color: var(--icon-color);
}

/* =========================================
   FEEDBACK
========================================= */

.eco-register-feedback {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 14px;
  border: 1px solid;
  border-radius: 13px;
  font-size: 12px;
  font-weight: 650;
  line-height: 1.7;
  animation: register-enter .25s ease both;
}

.eco-register-feedback svg {
  flex-shrink: 0;
  margin-top: 1px;
}

.eco-register-feedback.error {
  border-color: var(--error-border);
  background: var(--error-bg);
  color: var(--error-text);
}

.eco-register-feedback.success {
  border-color: var(--success-border);
  background: var(--success-bg);
  color: var(--success-text);
}

/* =========================================
   SUBMIT BUTTON
========================================= */

.eco-register-submit {
  position: relative;
  display: flex;
  width: 100%;
  min-height: 54px;
  align-items: center;
  justify-content: center;
  gap: 10px;
  overflow: hidden;
  margin-top: 5px;
  border-radius: 14px;
  background: linear-gradient(110deg, #16834d, #159c60 55%, #08794b);
  color: #fff;
  font-family: inherit;
  font-size: 13px;
  font-weight: 850;
  box-shadow: 0 9px 22px rgba(21, 139, 77, .2);
  transition: all .3s ease;
}

.eco-register-submit::before {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(100deg, transparent, rgba(255,255,255,.23), transparent);
  transform: translateX(-150%);
}

.eco-register-submit:hover:not(:disabled)::before {
  animation: register-shine .8s ease;
}

.eco-register-submit:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 14px 28px rgba(21, 139, 77, .28);
  filter: brightness(1.04);
}

.eco-register-submit:active:not(:disabled) {
  transform: scale(.985);
}

.eco-register-submit:disabled {
  cursor: not-allowed;
  opacity: .6;
}

.eco-register-spinner {
  width: 18px;
  height: 18px;
  border: 2px solid rgba(255,255,255,.35);
  border-top-color: white;
  border-radius: 50%;
  animation: register-spin .7s linear infinite;
}

/* =========================================
   ORGANIZATION NOTICE
========================================= */

.eco-register-org-notice {
  display: flex;
  align-items: flex-start;
  gap: 11px;
  padding: 14px;
  border: 1px solid var(--notice-border);
  border-radius: 16px;
  background: var(--notice-bg);
  color: var(--body);
  font-size: 11px;
  font-weight: 550;
  line-height: 1.85;
}

.eco-register-org-icon {
  display: flex;
  width: 34px;
  height: 34px;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  border-radius: 11px;
  background: var(--icon-bg);
  color: var(--icon-color);
}

.eco-register-org-notice button {
  display: inline;
  color: var(--heading-accent);
  font-weight: 850;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.eco-register-org-notice button:hover {
  opacity: .75;
}

/* =========================================
   FOOTER
========================================= */

.eco-register-footer {
  padding-top: 19px;
  border-top: 1px solid var(--divider);
  color: var(--muted);
  text-align: center;
  font-size: 12px;
  font-weight: 600;
}

.eco-register-footer button {
  color: var(--heading-accent);
  font-weight: 850;
  text-decoration: underline;
  text-underline-offset: 4px;
}

.eco-register-footer button:hover {
  opacity: .75;
}

.eco-register-trust {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: 17px;
  margin-top: 19px;
  color: var(--muted);
  font-size: 10px;
  font-weight: 700;
}

.eco-register-trust-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

/* =========================================
   ACCESSIBILITY
========================================= */

.eco-register-page button:focus-visible,
.eco-register-page input:focus-visible {
  outline: 2px solid var(--heading-accent);
  outline-offset: 3px;
}

/* Myanmar typography */

.eco-register-page:lang(my),
.eco-register-page :lang(my) {
  font-family: 'Noto Sans Myanmar', 'Myanmar Text', 'Padauk', sans-serif;
  letter-spacing: 0;
  word-spacing: 0;
  line-height: 1.9;
}

.eco-register-page .eco-register-heading:lang(my) {
  line-height: 1.55;
  font-weight: 800;
}

.eco-register-page .eco-register-description:lang(my),
.eco-register-page .eco-register-card-subtitle:lang(my),
.eco-register-page .eco-register-org-notice:lang(my) {
  line-height: 2;
}

.eco-register-page .eco-register-label:lang(my),
.eco-register-page .eco-register-submit:lang(my) {
  line-height: 1.8;
}

/* =========================================
   RESPONSIVE
========================================= */

@media (max-width: 850px) {
  .eco-register-page {
    padding: 35px 20px;
  }

  .eco-register-layout {
    display: flex;
    flex-direction: column;
    gap: 26px;
    max-width: 490px;
  }

  .eco-register-intro {
    width: 100%;
    text-align: center;
  }

  .eco-register-heading {
    margin-top: 19px;
    font-size: clamp(34px, 7vw, 46px);
  }

  .eco-register-description {
    margin: 13px auto 0;
    font-size: 13px;
  }

  .eco-register-features,
  .eco-register-intro-bottom {
    display: none;
  }

  .eco-register-content {
    max-width: 470px;
  }

  .eco-register-decoration-one {
    width: 90px;
    height: 90px;
    right: -25px;
  }
}

@media (max-width: 480px) {
  .eco-register-page {
    padding: 26px 14px;
  }

  .eco-register-layout {
    gap: 21px;
  }

  .eco-register-heading {
    font-size: 32px;
  }

  .eco-register-description {
    font-size: 12px;
  }

  .eco-register-eyebrow {
    padding: 8px 12px;
    font-size: 9px;
  }

  .eco-register-card {
    padding: 23px 18px;
    border-radius: 22px;
  }

  .eco-register-card-title {
    font-size: 22px;
  }

  .eco-register-form {
    gap: 15px;
  }

  .eco-register-input {
    height: 49px;
    font-size: 12px;
  }

  .eco-register-org-notice {
    padding: 12px;
    font-size: 10px;
  }

  .eco-register-trust {
    gap: 12px;
  }
}

@media (max-width: 360px) {
  .eco-register-page {
    padding-inline: 10px;
  }

  .eco-register-card {
    padding: 20px 15px;
  }

  .eco-register-card-title {
    font-size: 20px;
  }

  .eco-register-input {
    padding-left: 40px;
    padding-right: 38px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .eco-register-page *,
  .eco-register-page *::before,
  .eco-register-page *::after {
    animation-duration: .01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: .01ms !important;
    scroll-behavior: auto !important;
  }
}
`;

export default function Register() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { register } = useAuth();
  const { isDark } = useTheme();

  const isMyanmar = i18n.language?.startsWith("my");

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const validate = () => {
    const errs = {};

    if (
      !name.trim() ||
      name.trim().length < 3 ||
      !/^[A-Za-z\s]+$/.test(name.trim())
    ) {
      errs.name =
        "Name must be at least 3 characters (alphabets/spaces only)";
    }

    if (
      !phone.trim() ||
      !/^(09|\+?959)[0-9]{7,9}$/.test(phone.trim())
    ) {
      errs.phone =
        "ဖုန်းနံပါတ် ပုံစံ မမှန်ကန်ပါ (e.g. 09xxxxxxxx)";
    }

    if (
      !email.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      errs.email = "Email format is invalid";
    }

    if (
      !password ||
      password.length < 6 ||
      !/^(?=.*[A-Za-z])(?=.*\d).{6,}$/.test(password)
    ) {
      errs.password =
        "Password must be min 6 characters with 1 letter and 1 number";
    }

    return errs;
  };

  const handleFieldChange = (field, value) => {
    const setters = {
      name: setName,
      phone: setPhone,
      email: setEmail,
      password: setPassword,
    };

    setters[field](value);

    if (touched[field]) {
      const updatedErrors = { ...errors };

      const values = {
        name: field === "name" ? value : name,
        phone: field === "phone" ? value : phone,
        email: field === "email" ? value : email,
        password: field === "password" ? value : password,
      };

      if (
        field === "name" &&
        (!value.trim() ||
          value.trim().length < 3 ||
          !/^[A-Za-z\s]+$/.test(value.trim()))
      ) {
        updatedErrors.name =
          "Name must be at least 3 characters (alphabets/spaces only)";
      } else if (field === "name") {
        delete updatedErrors.name;
      }

      if (
        field === "phone" &&
        !/^(09|\+?959)[0-9]{7,9}$/.test(value.trim())
      ) {
        updatedErrors.phone =
          "ဖုန်းနံပါတ် ပုံစံ မမှန်ကန်ပါ (e.g. 09xxxxxxxx)";
      } else if (field === "phone") {
        delete updatedErrors.phone;
      }

      if (
        field === "email" &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
      ) {
        updatedErrors.email = "Email format is invalid";
      } else if (field === "email") {
        delete updatedErrors.email;
      }

      if (
        field === "password" &&
        (!value ||
          value.length < 6 ||
          !/^(?=.*[A-Za-z])(?=.*\d).{6,}$/.test(value))
      ) {
        updatedErrors.password =
          "Password must be min 6 characters with 1 letter and 1 number";
      } else if (field === "password") {
        delete updatedErrors.password;
      }

      setErrors(updatedErrors);
    }

    setErrorMsg("");
    setSuccessMsg("");
  };

  const handleBlur = (field) => {
    setTouched((previous) => ({
      ...previous,
      [field]: true,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    const errs = validate();

    setErrors(errs);
    setTouched({
      name: true,
      phone: true,
      email: true,
      password: true,
    });

    if (Object.keys(errs).length > 0) return;

    setLoading(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      await register({
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        password,
      });

      setSuccessMsg(
        "Welcome to Eco Link! Redirecting to events map..."
      );

      setTimeout(() => {
        navigate("/");
      }, 1200);
    } catch (err) {
      console.error("Registration error:", err);

      setErrorMsg(
        err.response?.data?.error?.message ||
        "Registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <style>{styles}</style>

      <main
        className={`eco-register-page ${
          isDark ? "is-dark" : "is-light"
        }`}
        lang={isMyanmar ? "my" : "en"}
      >
        {/* Background */}
        <div className="eco-register-background">
          <div className="eco-register-orb eco-register-orb-one" />
          <div className="eco-register-orb eco-register-orb-two" />

          <div className="eco-register-decoration eco-register-decoration-one">
            <TreePine size={52} />
          </div>

          <div className="eco-register-decoration eco-register-decoration-two">
            <Leaf size={34} />
          </div>

          <div className="eco-register-decoration eco-register-decoration-three">
            <Sparkles size={28} />
          </div>
        </div>

        <div className="eco-register-layout">
          {/* Introduction */}
          <section className="eco-register-intro">
            <div className="eco-register-eyebrow">
              <span className="eco-register-dot" />
              JOIN OUR COMMUNITY
              <Leaf size={13} />
            </div>

            <h1 className="eco-register-heading">
              Create Your
              <span className="eco-register-heading-accent">
                Eco Link Account
              </span>
            </h1>

            <p className="eco-register-description">
              {t("pages.register.subtitle")}
            </p>

            <div className="eco-register-features">
              <div className="eco-register-feature">
                <div className="eco-register-feature-icon">
                  <UsersIcon />
                </div>
                <span>
                  Connect with people who care about our planet.
                </span>
              </div>

              <div className="eco-register-feature">
                <div className="eco-register-feature-icon">
                  <TreePine size={19} />
                </div>
                <span>
                  Discover environmental events and activities.
                </span>
              </div>

              <div className="eco-register-feature">
                <div className="eco-register-feature-icon">
                  <Building2 size={19} />
                </div>
                <span>
                  Work together to build a greener community.
                </span>
              </div>
            </div>

            <div className="eco-register-intro-bottom">
              <span />
              SMALL ACTIONS. GREATER IMPACT.
            </div>
          </section>

          {/* Register card */}
          <section className="eco-register-content">
            <div className="eco-register-card">
              <div className="eco-register-card-accent" />

              <div className="eco-register-card-header">
                <div>
                  <h2 className="eco-register-card-title">
                    {t("pages.register.title")}
                  </h2>

                  <p className="eco-register-card-subtitle">
                    Create your account and get started.
                  </p>
                </div>

                <div className="eco-register-logo">
                  <TreePine size={25} />
                </div>
              </div>

              {/* Error message */}
              {errorMsg && (
                <div
                  role="alert"
                  className="eco-register-feedback error"
                >
                  <AlertCircle size={18} />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Success message */}
              {successMsg && (
                <div
                  role="status"
                  className="eco-register-feedback success"
                >
                  <CheckCircle2 size={18} />
                  <span>{successMsg}</span>
                </div>
              )}

              {/* Form */}
              <form
                onSubmit={handleSubmit}
                className="eco-register-form"
                noValidate
              >
                {/* Full Name */}
                <div className="eco-register-field">
                  <label
                    htmlFor="input-register-name"
                    className="eco-register-label"
                  >
                    Full Name <span className="eco-register-required">*</span>
                  </label>

                  <div className="eco-register-input-wrap">
                    <User
                      className="eco-register-input-icon"
                      size={18}
                    />

                    <input
                      id="input-register-name"
                      type="text"
                      required
                      autoComplete="name"
                      placeholder="e.g. Maya Chen"
                      value={name}
                      onChange={(e) =>
                        handleFieldChange("name", e.target.value)
                      }
                      onBlur={() => handleBlur("name")}
                      aria-invalid={Boolean(touched.name && errors.name)}
                      className={`eco-register-input ${
                        touched.name && errors.name ? "is-invalid" : ""
                      }`}
                    />
                  </div>

                  {touched.name && errors.name && (
                    <p className="eco-register-field-error">
                      <AlertCircle size={12} />
                      {errors.name}
                    </p>
                  )}
                </div>

                {/* Phone Number */}
                <div className="eco-register-field">
                  <label
                    htmlFor="input-register-phone"
                    className="eco-register-label"
                  >
                    Phone Number <span className="eco-register-required">*</span>
                  </label>

                  <div className="eco-register-input-wrap">
                    <Phone
                      className="eco-register-input-icon"
                      size={18}
                    />

                    <input
                      id="input-register-phone"
                      type="tel"
                      required
                      autoComplete="tel"
                      placeholder="e.g. 09123456789"
                      value={phone}
                      onChange={(e) =>
                        handleFieldChange("phone", e.target.value)
                      }
                      onBlur={() => handleBlur("phone")}
                      aria-invalid={Boolean(touched.phone && errors.phone)}
                      className={`eco-register-input ${
                        touched.phone && errors.phone ? "is-invalid" : ""
                      }`}
                    />
                  </div>

                  {touched.phone && errors.phone && (
                    <p className="eco-register-field-error">
                      <AlertCircle size={12} />
                      {errors.phone}
                    </p>
                  )}
                </div>

                {/* Email */}
                <div className="eco-register-field">
                  <label
                    htmlFor="input-register-email"
                    className="eco-register-label"
                  >
                    Email Address <span className="eco-register-required">*</span>
                  </label>

                  <div className="eco-register-input-wrap">
                    <Mail
                      className="eco-register-input-icon"
                      size={18}
                    />

                    <input
                      id="input-register-email"
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="e.g. maya@example.com"
                      value={email}
                      onChange={(e) =>
                        handleFieldChange("email", e.target.value)
                      }
                      onBlur={() => handleBlur("email")}
                      aria-invalid={Boolean(touched.email && errors.email)}
                      className={`eco-register-input ${
                        touched.email && errors.email ? "is-invalid" : ""
                      }`}
                    />
                  </div>

                  {touched.email && errors.email && (
                    <p className="eco-register-field-error">
                      <AlertCircle size={12} />
                      {errors.email}
                    </p>
                  )}
                </div>

                {/* Password */}
                <div className="eco-register-field">
                  <label
                    htmlFor="input-register-password"
                    className="eco-register-label"
                  >
                    Password <span className="eco-register-required">*</span>
                  </label>

                  <div className="eco-register-input-wrap">
                    <Lock
                      className="eco-register-input-icon"
                      size={18}
                    />

                    <input
                      id="input-register-password"
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="new-password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) =>
                        handleFieldChange("password", e.target.value)
                      }
                      onBlur={() => handleBlur("password")}
                      aria-invalid={Boolean(
                        touched.password && errors.password
                      )}
                      className={`eco-register-input ${
                        touched.password && errors.password
                          ? "is-invalid"
                          : ""
                      }`}
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowPassword((previous) => !previous)
                      }
                      className="eco-register-password-toggle"
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      aria-pressed={showPassword}
                    >
                      {showPassword ? (
                        <EyeOff size={18} />
                      ) : (
                        <Eye size={18} />
                      )}
                    </button>
                  </div>

                  <div className="eco-register-password-hint">
                    <ShieldCheck size={13} />
                    At least 6 characters, including one letter and one number.
                  </div>

                  {touched.password && errors.password && (
                    <p className="eco-register-field-error">
                      <AlertCircle size={12} />
                      {errors.password}
                    </p>
                  )}
                </div>

                {/* Submit */}
                <button
                  id="btn-register-submit"
                  type="submit"
                  disabled={loading}
                  className="eco-register-submit"
                >
                  {loading ? (
                    <>
                      <span className="eco-register-spinner" />
                      <span>Creating Account...</span>
                    </>
                  ) : (
                    <>
                      <UserPlus size={18} />
                      <span>Create Account</span>
                      <ArrowRight size={17} />
                    </>
                  )}
                </button>
              </form>

              {/* Organization notice */}
              <div className="eco-register-org-notice">
                <div className="eco-register-org-icon">
                  <Building2 size={18} />
                </div>

                <p>
                  Representing an organization? Sign up first, then{" "}
                  <button
                    type="button"
                    onClick={() => navigate("/apply-org")}
                  >
                    apply for organization status
                  </button>{" "}
                  from your profile to unlock event publishing.
                </p>
              </div>

              {/* Login link */}
              <div className="eco-register-footer">
                Already registered?{" "}
                <button
                  type="button"
                  onClick={() => navigate("/login")}
                >
                  Log in here
                </button>
              </div>

              {/* Trust */}
              <div className="eco-register-trust">
                <span className="eco-register-trust-item">
                  <ShieldCheck size={14} />
                  Secure Registration
                </span>

                <span className="eco-register-trust-item">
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

function UsersIcon() {
  return <UserPlus size={19} />;
}
