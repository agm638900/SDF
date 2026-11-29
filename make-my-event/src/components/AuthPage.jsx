import { useState } from "react";
import { LOGIN_BG_IMAGE } from "../data/mockEvents";
import { sendMultiChannelDispatch } from "../utils/cloudAndComms";

const validatePassword = (password) => ({
  length: password.length >= 8,
  upper: /[A-Z]/.test(password),
  lower: /[a-z]/.test(password),
  number: /[0-9]/.test(password),
  special: /[^A-Za-z0-9]/.test(password)
});

export default function AuthPage({
  users,
  onLoginSuccess,
  onRegisterUser,
  onResetPassword,
  onViewEventsAsGuest
}) {
  const [view, setView] = useState("login");
  const [showIntro, setShowIntro] = useState(true);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [waLink, setWaLink] = useState("");

  // Login states
  const [loginUserId, setLoginUserId] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Registration states + Dual OTP (Mobile & Email)
  const [regData, setRegData] = useState({
    fullName: "",
    mobile: "",
    email: "",
    dob: "",
    userId: "",
    password: "",
    confirmPassword: ""
  });
  const [mobileOtpSent, setMobileOtpSent] = useState("");
  const [mobileOtpInput, setMobileOtpInput] = useState("");
  const [mobileVerified, setMobileVerified] = useState(false);

  const [emailOtpSent, setEmailOtpSent] = useState("");
  const [emailOtpInput, setEmailOtpInput] = useState("");
  const [emailVerified, setEmailVerified] = useState(false);

  // Forgot Password states
  const [fpUserId, setFpUserId] = useState("");
  const [fpGeneratedOtp, setFpGeneratedOtp] = useState("");
  const [fpEnteredOtp, setFpEnteredOtp] = useState("");
  const [fpVerified, setFpVerified] = useState(false);
  const [fpNewPassword, setFpNewPassword] = useState("");
  const [fpConfirmPassword, setFpConfirmPassword] = useState("");

  // Forgot Username states
  const [fuContact, setFuContact] = useState("");
  const [fuGeneratedOtp, setFuGeneratedOtp] = useState("");
  const [fuEnteredOtp, setFuEnteredOtp] = useState("");
  const [recoveredUsername, setRecoveredUsername] = useState("");

  const switchView = (nextView) => {
    setView(nextView);
    setError("");
    setInfo("");
    setWaLink("");
    setMobileOtpSent("");
    setMobileOtpInput("");
    setMobileVerified(false);
    setEmailOtpSent("");
    setEmailOtpInput("");
    setEmailVerified(false);
    setFpGeneratedOtp("");
    setFpEnteredOtp("");
    setFpVerified(false);
    setFuGeneratedOtp("");
    setFuEnteredOtp("");
    setRecoveredUsername("");
  };

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    setError("");
    const matched = users.find(
      (u) =>
        u.userId.toLowerCase() === loginUserId.trim().toLowerCase() &&
        u.password === loginPassword
    );
    if (!matched) {
      setError("Invalid User ID or Password. Please try again.");
      return;
    }
    onLoginSuccess(matched);
  };

  const handleSendMobileOtp = async () => {
    setError("");
    if (!/^\d{10}$/.test(regData.mobile.trim())) {
      setError("Enter a valid 10-digit mobile number first.");
      return;
    }
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    setMobileOtpSent(otp);
    setMobileVerified(false);
    const dispatch = await sendMultiChannelDispatch({
      mobile: regData.mobile.trim(),
      email: "",
      subject: "Make My Event Mobile Verification OTP",
      message: `Your Make My Event Mobile Verification OTP is ${otp}.`
    });
    setWaLink(dispatch.whatsappUrl);
    setInfo(
      `Mobile OTP sent via WhatsApp & SMS to +91-${regData.mobile.trim()} (Demo OTP: ${otp}).`
    );
  };

  const handleVerifyMobileOtp = () => {
    if (mobileOtpInput.trim() === mobileOtpSent && mobileOtpSent) {
      setMobileVerified(true);
      setError("");
      setInfo("Mobile number verified successfully.");
    } else {
      setError("Incorrect Mobile OTP. Please check and retry.");
    }
  };

  const handleSendEmailOtp = async () => {
    setError("");
    if (!regData.email.trim() || !regData.email.includes("@")) {
      setError("Enter a valid email address first.");
      return;
    }
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    setEmailOtpSent(otp);
    setEmailVerified(false);
    await sendMultiChannelDispatch({
      mobile: "",
      email: regData.email.trim(),
      subject: "Make My Event Email Verification OTP",
      message: `Your Make My Event Email Verification OTP is ${otp}.`
    });
    setInfo(
      `Email OTP sent to ${regData.email.trim()} (Demo OTP: ${otp}).`
    );
  };

  const handleVerifyEmailOtp = () => {
    if (emailOtpInput.trim() === emailOtpSent && emailOtpSent) {
      setEmailVerified(true);
      setError("");
      setInfo("Email address verified successfully.");
    } else {
      setError("Incorrect Email OTP. Please check and retry.");
    }
  };

  const pwdChecks = validatePassword(regData.password);
  const isPasswordValid = Object.values(pwdChecks).every(Boolean);

  const handleRegisterSubmit = (e) => {
    e.preventDefault();
    setError("");

    if (!mobileVerified) {
      setError("You must verify your Mobile Number via OTP before registering.");
      return;
    }
    if (!emailVerified) {
      setError("You must verify your Email Address via OTP before registering.");
      return;
    }
    if (!isPasswordValid) {
      setError("Password does not meet all strength requirements.");
      return;
    }
    if (regData.password !== regData.confirmPassword) {
      setError("Password and Confirm Password do not match.");
      return;
    }
    if (
      users.some(
        (u) => u.userId.toLowerCase() === regData.userId.trim().toLowerCase()
      )
    ) {
      setError("This User ID is already taken. Choose another one.");
      return;
    }

    const newUser = {
      fullName: regData.fullName.trim(),
      mobile: regData.mobile.trim(),
      email: regData.email.trim(),
      dob: regData.dob,
      userId: regData.userId.trim(),
      password: regData.password,
      registeredAt: new Date().toLocaleString("en-IN")
    };

    onRegisterUser(newUser);
    switchView("login");
    setInfo("Registration successful! Both Mobile & Email verified. Please log in.");
  };

  const handleGenerateFpOtp = async () => {
    setError("");
    const user = users.find(
      (u) => u.userId.toLowerCase() === fpUserId.trim().toLowerCase()
    );
    if (!user) {
      setError("No account found with that User ID.");
      return;
    }
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    setFpGeneratedOtp(otp);
    const dispatch = await sendMultiChannelDispatch({
      mobile: user.mobile,
      email: user.email,
      subject: "Make My Event Password Reset OTP",
      message: `Hello ${user.fullName}, your Make My Event password reset OTP is ${otp}.`
    });
    setWaLink(dispatch.whatsappUrl);
    setInfo(
      `OTP sent to registered mobile (+91-${user.mobile}) via WhatsApp & SMS and Email (${user.email}). Demo OTP: ${otp}`
    );
  };

  const handleVerifyFpOtp = () => {
    if (fpEnteredOtp.trim() === fpGeneratedOtp && fpGeneratedOtp !== "") {
      setFpVerified(true);
      setError("");
      setInfo("OTP verified. Set your new password below.");
    } else {
      setError("Invalid OTP. Please enter the 6-digit OTP sent to you.");
    }
  };

  const fpChecks = validatePassword(fpNewPassword);
  const isFpPasswordValid = Object.values(fpChecks).every(Boolean);

  const handleResetPasswordSubmit = (e) => {
    e.preventDefault();
    if (!isFpPasswordValid) {
      setError("New password must satisfy all password rules.");
      return;
    }
    if (fpNewPassword !== fpConfirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }
    onResetPassword(fpUserId.trim(), fpNewPassword);
    switchView("login");
    setInfo("Password reset successfully! Please log in with your new password.");
  };

  const handleGenerateFuOtp = async () => {
    setError("");
    const contact = fuContact.trim().toLowerCase();
    const user = users.find(
      (u) => u.mobile === contact || u.email.toLowerCase() === contact
    );
    if (!user) {
      setError("No account registered with that mobile number or email.");
      return;
    }
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    setFuGeneratedOtp(otp);
    const dispatch = await sendMultiChannelDispatch({
      mobile: user.mobile,
      email: user.email,
      subject: "Make My Event Username Recovery OTP",
      message: `Your Make My Event username recovery OTP is ${otp}.`
    });
    setWaLink(dispatch.whatsappUrl);
    setInfo(
      `OTP sent via WhatsApp & SMS to +91-${user.mobile} and Email (${user.email}). Demo OTP: ${otp}`
    );
  };

  const handleVerifyFuOtp = async () => {
    if (fuEnteredOtp.trim() !== fuGeneratedOtp || !fuGeneratedOtp) {
      setError("Incorrect OTP.");
      return;
    }
    const contact = fuContact.trim().toLowerCase();
    const user = users.find(
      (u) => u.mobile === contact || u.email.toLowerCase() === contact
    );
    setRecoveredUsername(user.userId);
    setError("");
    const dispatch = await sendMultiChannelDispatch({
      mobile: user.mobile,
      email: user.email,
      subject: "Your Make My Event Username",
      message: `Hello ${user.fullName}, your Make My Event Username (User ID) is: ${user.userId}`
    });
    setWaLink(dispatch.whatsappUrl);
    setInfo(
      `Username (${user.userId}) sent via WhatsApp, SMS (+91-${user.mobile}) & Email (${user.email}).`
    );
  };

  return (
    <div
      className="auth-hero-page"
      style={{
        backgroundImage: `linear-gradient(120deg, rgba(10, 14, 26, 0.88) 0%, rgba(15, 23, 42, 0.80) 55%, rgba(10, 14, 26, 0.92) 100%), url(${LOGIN_BG_IMAGE})`
      }}
    >
      <div className="auth-hero-container">
        {showIntro && (
          <section className="auth-intro-panel">
            <div className="intro-top-row">
              <span className="intro-pill">INDIA'S EVENT BOOKING PLATFORM</span>
              <button
                type="button"
                className="intro-toggle-btn"
                onClick={() => setShowIntro(false)}
              >
                Hide Intro
              </button>
            </div>

            <h1>Make My Event</h1>
            <p className="intro-lead">
              Discover unforgettable live experiences across India — from packed
              stadium concerts and stand-up comedy to college fests, tech
              summits, theatre, and weekend travel meetups.
            </p>

            <div className="intro-summary-box">
              <p>
                Whether you want to book front-row tickets in your city,
                pre-order snacks at the venue, grab exclusive early-bird offers,
                or host your own event for attendees, <strong>Make My Event</strong>{" "}
                brings everything together in one fast, seamless dashboard.
              </p>

              <div className="intro-feature-stack">
                <div className="intro-feature-item">
                  <strong>135+ Indian Cities</strong>
                  <span>Browse categories tailored to your city</span>
                </div>
                <div className="intro-feature-item">
                  <strong>6 Curated Categories</strong>
                  <span>Music, Comedy, Theatre, Tech, Fests & Outdoors</span>
                </div>
                <div className="intro-feature-item">
                  <strong>Instant Tickets & Food</strong>
                  <span>Book passes, venue cabs & pre-order food combos</span>
                </div>
                <div className="intro-feature-item">
                  <strong>Create Your Own Event</strong>
                  <span>Publish events directly from your account</span>
                </div>
              </div>
            </div>
          </section>
        )}

        <div className={`auth-card ${!showIntro ? "auth-card-centered" : ""}`}>
          <div className="auth-brand-top">
            {!showIntro && (
              <button
                type="button"
                className="intro-show-btn"
                onClick={() => setShowIntro(true)}
              >
                Show Intro
              </button>
            )}
          </div>

          {error && <div className="alert error">{error}</div>}
          {info && (
            <div className="alert info">
              <div>{info}</div>
              {waLink && (
                <a
                  href={waLink}
                  target="_blank"
                  rel="noreferrer"
                  className="wa-dispatch-link"
                >
                  Open WhatsApp Message ↗
                </a>
              )}
            </div>
          )}

          {view === "login" && (
            <form onSubmit={handleLoginSubmit} className="auth-form">
              <h2 className="login-card-title">Login to Continue</h2>

              <label className="field-label">
                User ID
                <input
                  type="text"
                  placeholder="Enter User ID"
                  value={loginUserId}
                  onChange={(e) => setLoginUserId(e.target.value)}
                  required
                />
              </label>

              <label className="field-label">
                Password
                <input
                  type="password"
                  placeholder="Enter Password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  required
                />
              </label>

              <button type="submit" className="btn-primary">
                Login
              </button>

              <div className="auth-action-grid">
                <button
                  type="button"
                  className="auth-tile-btn"
                  onClick={() => switchView("register")}
                >
                  New User
                </button>
                <button
                  type="button"
                  className="auth-tile-btn"
                  onClick={() => switchView("forgotPassword")}
                >
                  Forgot Password
                </button>
                <button
                  type="button"
                  className="auth-tile-btn"
                  onClick={() => switchView("forgotUsername")}
                >
                  Forgot Username
                </button>
                <button
                  type="button"
                  className="auth-tile-btn auth-tile-accent"
                  onClick={onViewEventsAsGuest}
                >
                  View Events
                </button>
              </div>

              <p className="demo-hint">
                Demo Login — User ID: <strong>demo</strong> | Password:{" "}
                <strong>Demo@123</strong>
              </p>
            </form>
          )}

          {view === "register" && (
            <form onSubmit={handleRegisterSubmit} className="auth-form">
              <h2 className="login-card-title">New User Registration</h2>
              <input
                type="text"
                placeholder="Full Name"
                value={regData.fullName}
                onChange={(e) =>
                  setRegData({ ...regData, fullName: e.target.value })
                }
                required
              />

              <div className="otp-verify-group">
                <div className="otp-row">
                  <input
                    type="tel"
                    placeholder="Mobile Number (10 digits)"
                    maxLength={10}
                    value={regData.mobile}
                    disabled={mobileVerified}
                    onChange={(e) =>
                      setRegData({ ...regData, mobile: e.target.value })
                    }
                    required
                  />
                  {!mobileVerified ? (
                    <button
                      type="button"
                      className="btn-secondary btn-sm"
                      onClick={handleSendMobileOtp}
                    >
                      Send OTP
                    </button>
                  ) : (
                    <span className="verified-badge">✓ Verified</span>
                  )}
                </div>
                {mobileOtpSent && !mobileVerified && (
                  <div className="otp-row">
                    <input
                      type="text"
                      placeholder="Enter 6-digit Mobile OTP"
                      maxLength={6}
                      value={mobileOtpInput}
                      onChange={(e) => setMobileOtpInput(e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn-primary btn-sm"
                      onClick={handleVerifyMobileOtp}
                    >
                      Verify
                    </button>
                  </div>
                )}
              </div>

              <div className="otp-verify-group">
                <div className="otp-row">
                  <input
                    type="email"
                    placeholder="Email Address"
                    value={regData.email}
                    disabled={emailVerified}
                    onChange={(e) =>
                      setRegData({ ...regData, email: e.target.value })
                    }
                    required
                  />
                  {!emailVerified ? (
                    <button
                      type="button"
                      className="btn-secondary btn-sm"
                      onClick={handleSendEmailOtp}
                    >
                      Send OTP
                    </button>
                  ) : (
                    <span className="verified-badge">✓ Verified</span>
                  )}
                </div>
                {emailOtpSent && !emailVerified && (
                  <div className="otp-row">
                    <input
                      type="text"
                      placeholder="Enter 6-digit Email OTP"
                      maxLength={6}
                      value={emailOtpInput}
                      onChange={(e) => setEmailOtpInput(e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn-primary btn-sm"
                      onClick={handleVerifyEmailOtp}
                    >
                      Verify
                    </button>
                  </div>
                )}
              </div>

              <label className="field-label">
                Date of Birth
                <input
                  type="date"
                  value={regData.dob}
                  onChange={(e) =>
                    setRegData({ ...regData, dob: e.target.value })
                  }
                  required
                />
              </label>
              <input
                type="text"
                placeholder="Choose User ID"
                value={regData.userId}
                onChange={(e) =>
                  setRegData({ ...regData, userId: e.target.value })
                }
                required
              />
              <input
                type="password"
                placeholder="Create Password"
                value={regData.password}
                onChange={(e) =>
                  setRegData({ ...regData, password: e.target.value })
                }
                required
              />

              <ul className="pwd-rules">
                <li className={pwdChecks.length ? "valid" : ""}>
                  At least 8 characters
                </li>
                <li className={pwdChecks.upper ? "valid" : ""}>
                  At least 1 uppercase letter
                </li>
                <li className={pwdChecks.lower ? "valid" : ""}>
                  At least 1 lowercase letter
                </li>
                <li className={pwdChecks.number ? "valid" : ""}>
                  At least 1 number
                </li>
                <li className={pwdChecks.special ? "valid" : ""}>
                  At least 1 special character (!@#$...)
                </li>
              </ul>

              <input
                type="password"
                placeholder="Confirm Password"
                value={regData.confirmPassword}
                onChange={(e) =>
                  setRegData({ ...regData, confirmPassword: e.target.value })
                }
                required
              />
              <button
                type="submit"
                className="btn-primary"
                disabled={!mobileVerified || !emailVerified}
              >
                {mobileVerified && emailVerified
                  ? "Create Account"
                  : "Verify Mobile & Email OTPs to Register"}
              </button>
              <button
                type="button"
                className="link-btn center"
                onClick={() => switchView("login")}
              >
                Back to Login
              </button>
            </form>
          )}

          {view === "forgotPassword" && (
            <div className="auth-form">
              <h2 className="login-card-title">Reset Password</h2>
              <div className="otp-row">
                <input
                  type="text"
                  placeholder="Enter your Username (User ID)"
                  value={fpUserId}
                  onChange={(e) => setFpUserId(e.target.value)}
                />
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={handleGenerateFpOtp}
                >
                  Generate OTP
                </button>
              </div>

              {fpGeneratedOtp && !fpVerified && (
                <div className="otp-row">
                  <input
                    type="text"
                    placeholder="Enter 6-digit OTP"
                    maxLength={6}
                    value={fpEnteredOtp}
                    onChange={(e) => setFpEnteredOtp(e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={handleVerifyFpOtp}
                  >
                    Verify OTP
                  </button>
                </div>
              )}

              {fpVerified && (
                <form
                  onSubmit={handleResetPasswordSubmit}
                  className="auth-subform"
                >
                  <input
                    type="password"
                    placeholder="New Password"
                    value={fpNewPassword}
                    onChange={(e) => setFpNewPassword(e.target.value)}
                    required
                  />
                  <input
                    type="password"
                    placeholder="Confirm New Password"
                    value={fpConfirmPassword}
                    onChange={(e) => setFpConfirmPassword(e.target.value)}
                    required
                  />
                  <button type="submit" className="btn-primary">
                    Reset Password
                  </button>
                </form>
              )}

              <button
                type="button"
                className="link-btn center"
                onClick={() => switchView("login")}
              >
                Back to Login
              </button>
            </div>
          )}

          {view === "forgotUsername" && (
            <div className="auth-form">
              <h2 className="login-card-title">Recover Username</h2>
              <div className="otp-row">
                <input
                  type="text"
                  placeholder="Registered Mobile or Email"
                  value={fuContact}
                  onChange={(e) => setFuContact(e.target.value)}
                />
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={handleGenerateFuOtp}
                >
                  Generate OTP
                </button>
              </div>

              {fuGeneratedOtp && !recoveredUsername && (
                <div className="otp-row">
                  <input
                    type="text"
                    placeholder="Enter 6-digit OTP"
                    maxLength={6}
                    value={fuEnteredOtp}
                    onChange={(e) => setFuEnteredOtp(e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={handleVerifyFuOtp}
                  >
                    Verify OTP
                  </button>
                </div>
              )}

              {recoveredUsername && (
                <div className="alert success">
                  Your Username (User ID) is:{" "}
                  <strong>{recoveredUsername}</strong> (Also sent via WhatsApp,
                  SMS & Email)
                </div>
              )}

              <button
                type="button"
                className="link-btn center"
                onClick={() => switchView("login")}
              >
                Back to Login
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}