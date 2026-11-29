import { useState } from "react";
import { LOGIN_BG_IMAGE } from "../data/mockEvents";
import {
  dispatchOtpChannels,
  generateSixDigitOtp
} from "../utils/notificationService";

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
  const [view, setView] = useState("login"); // login | register | forgotPassword | forgotUsername
  const [showIntro, setShowIntro] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Login State
  const [loginId, setLoginId] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Registration State (with mandatory Mobile + Email OTP verification)
  const [regData, setRegData] = useState({
    fullName: "",
    mobile: "",
    email: "",
    dob: "",
    userId: "",
    password: "",
    confirmPassword: ""
  });
  const [regMobileOtpSent, setRegMobileOtpSent] = useState("");
  const [regMobileOtpInput, setRegMobileOtpInput] = useState("");
  const [regMobileVerified, setRegMobileVerified] = useState(false);

  const [regEmailOtpSent, setRegEmailOtpSent] = useState("");
  const [regEmailOtpInput, setRegEmailOtpInput] = useState("");
  const [regEmailVerified, setRegEmailVerified] = useState(false);

  // Forgot Password State (Username -> OTP via WhatsApp, SMS & Email -> Reset)
  const [fpUserId, setFpUserId] = useState("");
  const [fpTargetUser, setFpTargetUser] = useState(null);
  const [fpGeneratedOtp, setFpGeneratedOtp] = useState("");
  const [fpEnteredOtp, setFpEnteredOtp] = useState("");
  const [fpVerified, setFpVerified] = useState(false);
  const [fpNewPassword, setFpNewPassword] = useState("");
  const [fpConfirmPassword, setFpConfirmPassword] = useState("");

  // Forgot Username State (Mobile / Email -> Sent via WhatsApp, SMS & Email)
  const [fuContact, setFuContact] = useState("");

  const clearFeedback = () => {
    setError("");
    setMessage("");
  };

  const switchView = (nextView) => {
    clearFeedback();
    setRegMobileOtpSent("");
    setRegMobileOtpInput("");
    setRegMobileVerified(false);
    setRegEmailOtpSent("");
    setRegEmailOtpInput("");
    setRegEmailVerified(false);
    setFpUserId("");
    setFpTargetUser(null);
    setFpGeneratedOtp("");
    setFpEnteredOtp("");
    setFpVerified(false);
    setFpNewPassword("");
    setFpConfirmPassword("");
    setFuContact("");
    setView(nextView);
  };

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    clearFeedback();
    const matchedUser = users.find(
      (u) =>
        u.userId.toLowerCase() === loginId.trim().toLowerCase() &&
        u.password === loginPassword
    );
    if (!matchedUser) {
      setError("Invalid User ID or Password. Please try again.");
      return;
    }
    onLoginSuccess(matchedUser);
  };

  const passwordRules = validatePassword(regData.password);
  const isPasswordValid = Object.values(passwordRules).every(Boolean);

  const handleSendRegMobileOtp = () => {
    clearFeedback();
    if (!/^\d{10}$/.test(regData.mobile.trim())) {
      setError("Enter a valid 10-digit mobile number before sending OTP.");
      return;
    }
    const otp = generateSixDigitOtp();
    setRegMobileOtpSent(otp);
    setRegMobileOtpInput("");
    setRegMobileVerified(false);
    dispatchOtpChannels({
      purpose: "Registration Mobile Verification",
      mobile: regData.mobile.trim(),
      otp
    });
    setMessage(
      `Mobile OTP sent via WhatsApp & SMS to +91-${regData.mobile.trim()} (OTP: ${otp})`
    );
  };

  const handleVerifyRegMobileOtp = () => {
    clearFeedback();
    if (!regMobileOtpSent || regMobileOtpInput.trim() !== regMobileOtpSent) {
      setError("Incorrect Mobile OTP. Please check WhatsApp/SMS and try again.");
      return;
    }
    setRegMobileVerified(true);
    setMessage("Mobile number verified successfully via WhatsApp & SMS.");
  };

  const handleSendRegEmailOtp = () => {
    clearFeedback();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regData.email.trim())) {
      setError("Enter a valid email address before sending OTP.");
      return;
    }
    const otp = generateSixDigitOtp();
    setRegEmailOtpSent(otp);
    setRegEmailOtpInput("");
    setRegEmailVerified(false);
    dispatchOtpChannels({
      purpose: "Registration Email Verification",
      email: regData.email.trim(),
      otp
    });
    setMessage(
      `Email OTP sent to ${regData.email.trim()} (OTP: ${otp})`
    );
  };

  const handleVerifyRegEmailOtp = () => {
    clearFeedback();
    if (!regEmailOtpSent || regEmailOtpInput.trim() !== regEmailOtpSent) {
      setError("Incorrect Email OTP. Please check your email and try again.");
      return;
    }
    setRegEmailVerified(true);
    setMessage("Email address verified successfully.");
  };

  const handleRegisterSubmit = (e) => {
    e.preventDefault();
    clearFeedback();

    if (!regData.fullName.trim()) {
      setError("Please enter your full name.");
      return;
    }
    if (!/^\d{10}$/.test(regData.mobile.trim())) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (!regMobileVerified) {
      setError(
        "Mobile OTP verification is mandatory. Please verify your mobile number first."
      );
      return;
    }
    if (!regEmailVerified) {
      setError(
        "Email OTP verification is mandatory. Please verify your email address first."
      );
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
    if (!isPasswordValid) {
      setError("Password does not meet all security requirements.");
      return;
    }
    if (regData.password !== regData.confirmPassword) {
      setError("Password and Confirm Password do not match.");
      return;
    }

    onRegisterUser({
      fullName: regData.fullName.trim(),
      mobile: regData.mobile.trim(),
      email: regData.email.trim(),
      dob: regData.dob,
      userId: regData.userId.trim(),
      password: regData.password
    });

    setRegData({
      fullName: "",
      mobile: "",
      email: "",
      dob: "",
      userId: "",
      password: "",
      confirmPassword: ""
    });
    switchView("login");
    setMessage(
      "Mobile & Email verified! Registration successful. Please log in."
    );
  };

  // Forgot Password Step 1: Enter Username -> Generate OTP sent via WhatsApp, SMS & Email
  const handleSendFpOtp = () => {
    clearFeedback();
    const found = users.find(
      (u) => u.userId.toLowerCase() === fpUserId.trim().toLowerCase()
    );
    if (!found) {
      setError("No account found with that User ID.");
      return;
    }
    const otp = generateSixDigitOtp();
    setFpTargetUser(found);
    setFpGeneratedOtp(otp);
    setFpEnteredOtp("");
    setFpVerified(false);
    dispatchOtpChannels({
      purpose: "Password Reset OTP",
      mobile: found.mobile,
      email: found.email,
      otp
    });
    setMessage(
      `OTP sent to registered mobile (+91-${found.mobile}) via WhatsApp & SMS and Email (${found.email}). [Demo OTP: ${otp}]`
    );
  };

  const handleVerifyFpOtp = () => {
    clearFeedback();
    if (!fpGeneratedOtp || fpEnteredOtp.trim() !== fpGeneratedOtp) {
      setError("Invalid OTP. Please enter the 6-digit OTP sent to your WhatsApp, SMS & Email.");
      return;
    }
    setFpVerified(true);
    setMessage("OTP verified! Enter and confirm your new password below.");
  };

  const fpRules = validatePassword(fpNewPassword);
  const isFpPasswordValid = Object.values(fpRules).every(Boolean);

  const handleResetPasswordSubmit = (e) => {
    e.preventDefault();
    clearFeedback();
    if (!fpVerified || !fpTargetUser) {
      setError("Please verify your OTP first.");
      return;
    }
    if (!isFpPasswordValid) {
      setError("New password must meet all complexity rules.");
      return;
    }
    if (fpNewPassword !== fpConfirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    onResetPassword(fpTargetUser.userId, fpNewPassword);
    switchView("login");
    setMessage(
      `Password reset successful for "${fpTargetUser.userId}". Please log in.`
    );
  };

  // Forgot Username: Sends username directly to registered Mobile (WhatsApp & SMS) and Email
  const handleRecoverUsernameSubmit = (e) => {
    e.preventDefault();
    clearFeedback();
    const query = fuContact.trim().toLowerCase();
    const found = users.find(
      (u) =>
        u.mobile.toLowerCase() === query || u.email.toLowerCase() === query
    );
    if (!found) {
      setError("No account matched that mobile number or email address.");
      return;
    }
    dispatchOtpChannels({
      purpose: "Username Recovery",
      mobile: found.mobile,
      email: found.email,
      otp: "N/A",
      extraMessage: `Your Make My Event Username is: ${found.userId}`
    });
    setMessage(
      `Your Username "${found.userId}" has been sent to your registered mobile (+91-${found.mobile}) via WhatsApp & SMS and Email (${found.email}).`
    );
  };

  return (
    <div
      className="auth-hero"
      style={{
        backgroundImage: `linear-gradient(120deg, rgba(2, 6, 23, 0.88) 0%, rgba(15, 23, 42, 0.78) 55%, rgba(2, 6, 23, 0.92) 100%), url(${LOGIN_BG_IMAGE})`
      }}
    >
      <div className="auth-hero-inner">
        <section className="auth-intro-panel">
          <span className="hero-pill">India&apos;s Live Event &amp; Ticket Hub</span>
          <h1 className="hero-title">Make My Event</h1>
          <p className="hero-subtitle">
            Discover concerts, stand-up comedy, theatre, tech workshops, college
            fests, and weekend trips across India — book up to 6 tickets in
            seconds with instant QR passes.
          </p>

          <button
            type="button"
            className="btn-outline hero-intro-toggle"
            onClick={() => setShowIntro((prev) => !prev)}
          >
            {showIntro ? "Hide Platform Intro" : "Explore Platform Features"}
          </button>

          {showIntro && (
            <div className="hero-feature-grid">
              <div className="hero-feature-item">
                <strong>Pan-India City Filter</strong>
                <span>
                  Browse events across major metros and growing cities in India.
                </span>
              </div>
              <div className="hero-feature-item">
                <strong>Group Ticket Booking</strong>
                <span>
                  Book for 1 to 6 members in one checkout with seat numbers.
                </span>
              </div>
              <div className="hero-feature-item">
                <strong>QR Code E-Tickets</strong>
                <span>
                  Instant digital passes sent to your mobile &amp; email.
                </span>
              </div>
              <div className="hero-feature-item">
                <strong>Wallet &amp; Venue Food</strong>
                <span>
                  Manage wallet deposits and pre-order snacks for live events.
                </span>
              </div>
            </div>
          )}
        </section>

        <section className="auth-card auth-card-glass">
          {error && <div className="alert error">{error}</div>}
          {message && <div className="alert success">{message}</div>}

          {view === "login" && (
            <form className="auth-form" onSubmit={handleLoginSubmit}>
              <h2>Welcome Back</h2>
              <p className="auth-caption">
                Sign in with your User ID and Password to continue
              </p>

              <label>
                User ID
                <input
                  type="text"
                  placeholder="Enter your User ID (e.g. demo)"
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
                  required
                />
              </label>

              <label>
                Password
                <input
                  type="password"
                  placeholder="Enter your password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  required
                />
              </label>

              <button type="submit" className="btn-primary">
                Login
              </button>

              <button
                type="button"
                className="btn-outline"
                onClick={onViewEventsAsGuest}
              >
                View Events (Browse Without Login)
              </button>

              <div className="auth-links">
                <button type="button" onClick={() => switchView("register")}>
                  New User
                </button>
                <button
                  type="button"
                  onClick={() => switchView("forgotPassword")}
                >
                  Forgot Password
                </button>
                <button
                  type="button"
                  onClick={() => switchView("forgotUsername")}
                >
                  Forgot Username
                </button>
              </div>
            </form>
          )}

          {view === "register" && (
            <form className="auth-form" onSubmit={handleRegisterSubmit}>
              <h2>Create New Account</h2>
              <p className="auth-caption">
                Verify both Mobile (WhatsApp &amp; SMS) and Email via OTP to
                register
              </p>

              <label>
                Full Name
                <input
                  type="text"
                  placeholder="Enter full name"
                  value={regData.fullName}
                  onChange={(e) =>
                    setRegData({ ...regData, fullName: e.target.value })
                  }
                  required
                />
              </label>

              <div className="form-row-2">
                <label>
                  Mobile Number
                  <input
                    type="tel"
                    placeholder="10-digit mobile"
                    maxLength={10}
                    value={regData.mobile}
                    disabled={regMobileVerified}
                    onChange={(e) =>
                      setRegData({ ...regData, mobile: e.target.value })
                    }
                    required
                  />
                </label>
                <label>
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
              </div>

              {!regMobileVerified ? (
                <div className="otp-box">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={handleSendRegMobileOtp}
                  >
                    {regMobileOtpSent
                      ? "Resend Mobile OTP (WhatsApp & SMS)"
                      : "Send Mobile OTP (WhatsApp & SMS)"}
                  </button>
                  {regMobileOtpSent && (
                    <div className="otp-verify-row">
                      <input
                        type="text"
                        maxLength={6}
                        placeholder="6-digit Mobile OTP"
                        value={regMobileOtpInput}
                        onChange={(e) => setRegMobileOtpInput(e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={handleVerifyRegMobileOtp}
                      >
                        Verify Mobile
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="alert success" style={{ marginBottom: 0 }}>
                  ✓ Mobile Verified (+91-{regData.mobile})
                </div>
              )}

              <label>
                Email Address
                <input
                  type="email"
                  placeholder="name@example.com"
                  value={regData.email}
                  disabled={regEmailVerified}
                  onChange={(e) =>
                    setRegData({ ...regData, email: e.target.value })
                  }
                  required
                />
              </label>

              {!regEmailVerified ? (
                <div className="otp-box">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={handleSendRegEmailOtp}
                  >
                    {regEmailOtpSent ? "Resend Email OTP" : "Send Email OTP"}
                  </button>
                  {regEmailOtpSent && (
                    <div className="otp-verify-row">
                      <input
                        type="text"
                        maxLength={6}
                        placeholder="6-digit Email OTP"
                        value={regEmailOtpInput}
                        onChange={(e) => setRegEmailOtpInput(e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={handleVerifyRegEmailOtp}
                      >
                        Verify Email
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="alert success" style={{ marginBottom: 0 }}>
                  ✓ Email Verified ({regData.email})
                </div>
              )}

              <label>
                Create User ID
                <input
                  type="text"
                  placeholder="Choose a unique User ID"
                  value={regData.userId}
                  onChange={(e) =>
                    setRegData({ ...regData, userId: e.target.value })
                  }
                  required
                />
              </label>

              <label>
                Create Password
                <input
                  type="password"
                  placeholder="Create strong password"
                  value={regData.password}
                  onChange={(e) =>
                    setRegData({ ...regData, password: e.target.value })
                  }
                  required
                />
              </label>

              <ul className="password-checklist">
                <li className={passwordRules.length ? "valid" : "invalid"}>
                  At least 8 characters
                </li>
                <li className={passwordRules.upper ? "valid" : "invalid"}>
                  One uppercase letter (A-Z)
                </li>
                <li className={passwordRules.lower ? "valid" : "invalid"}>
                  One lowercase letter (a-z)
                </li>
                <li className={passwordRules.number ? "valid" : "invalid"}>
                  One number (0-9)
                </li>
                <li className={passwordRules.special ? "valid" : "invalid"}>
                  One special character (!@#$%^&amp;*)
                </li>
              </ul>

              <label>
                Confirm Password
                <input
                  type="password"
                  placeholder="Re-enter password"
                  value={regData.confirmPassword}
                  onChange={(e) =>
                    setRegData({ ...regData, confirmPassword: e.target.value })
                  }
                  required
                />
              </label>

              <button type="submit" className="btn-primary">
                Register Account
              </button>

              <div className="auth-links single">
                <button type="button" onClick={() => switchView("login")}>
                  Back to Login
                </button>
              </div>
            </form>
          )}

          {view === "forgotPassword" && (
            <div className="auth-form">
              <h2>Reset Password</h2>
              <p className="auth-caption">
                Type your Username and generate OTP (sent via WhatsApp, SMS
                &amp; Email)
              </p>

              <label>
                Username (User ID)
                <input
                  type="text"
                  placeholder="Enter your Username"
                  value={fpUserId}
                  onChange={(e) => setFpUserId(e.target.value)}
                />
              </label>

              <button
                type="button"
                className="btn-secondary"
                onClick={handleSendFpOtp}
              >
                Generate OTP
              </button>

              {fpGeneratedOtp && !fpVerified && (
                <div className="otp-box">
                  <div className="otp-verify-row">
                    <input
                      type="text"
                      maxLength={6}
                      placeholder="Enter 6-digit OTP"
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
                </div>
              )}

              {fpVerified && (
                <form className="auth-subform" onSubmit={handleResetPasswordSubmit}>
                  <label>
                    New Password
                    <input
                      type="password"
                      placeholder="Enter new strong password"
                      value={fpNewPassword}
                      onChange={(e) => setFpNewPassword(e.target.value)}
                      required
                    />
                  </label>
                  <label>
                    Confirm New Password
                    <input
                      type="password"
                      placeholder="Confirm new password"
                      value={fpConfirmPassword}
                      onChange={(e) => setFpConfirmPassword(e.target.value)}
                      required
                    />
                  </label>
                  <button type="submit" className="btn-primary">
                    Update Password
                  </button>
                </form>
              )}

              <div className="auth-links single">
                <button type="button" onClick={() => switchView("login")}>
                  Back to Login
                </button>
              </div>
            </div>
          )}

          {view === "forgotUsername" && (
            <form className="auth-form" onSubmit={handleRecoverUsernameSubmit}>
              <h2>Recover Username</h2>
              <p className="auth-caption">
                Enter your registered mobile number or email — we will send your
                Username via WhatsApp, SMS &amp; Email
              </p>

              <label>
                Registered Mobile Number or Email
                <input
                  type="text"
                  placeholder="10-digit mobile or email"
                  value={fuContact}
                  onChange={(e) => setFuContact(e.target.value)}
                  required
                />
              </label>

              <button type="submit" className="btn-primary">
                Send Username via WhatsApp, SMS &amp; Email
              </button>

              <div className="auth-links single">
                <button type="button" onClick={() => switchView("login")}>
                  Back to Login
                </button>
              </div>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}