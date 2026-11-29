import { useState } from "react";
import { LOGIN_BG_IMAGE } from "../data/mockEvents";
import {
  dispatchMultiChannelMessage,
  generateOtpCode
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
  const [view, setView] = useState("login");
  const [showAbout, setShowAbout] = useState(false);

  // Login state
  const [loginId, setLoginId] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [statusBanner, setStatusBanner] = useState("");

  // Registration state + Dual OTP verification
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

  const [regError, setRegError] = useState("");
  const [regNotice, setRegNotice] = useState("");

  // Forgot Password state
  const [fpUserId, setFpUserId] = useState("");
  const [fpTargetUser, setFpTargetUser] = useState(null);
  const [fpOtpSent, setFpOtpSent] = useState("");
  const [fpOtpInput, setFpOtpInput] = useState("");
  const [fpNewPassword, setFpNewPassword] = useState("");
  const [fpConfirmPassword, setFpConfirmPassword] = useState("");
  const [fpError, setFpError] = useState("");
  const [fpNotice, setFpNotice] = useState("");

  // Forgot Username state
  const [fuContact, setFuContact] = useState("");
  const [fuError, setFuError] = useState("");
  const [fuNotice, setFuNotice] = useState("");

  const passwordChecks = validatePassword(regData.password);
  const isPasswordValid = Object.values(passwordChecks).every(Boolean);

  const fpChecks = validatePassword(fpNewPassword);
  const isFpPasswordValid = Object.values(fpChecks).every(Boolean);

  const switchView = (nextView) => {
    setLoginError("");
    setStatusBanner("");
    setRegError("");
    setRegNotice("");
    setRegMobileOtpSent("");
    setRegMobileOtpInput("");
    setRegMobileVerified(false);
    setRegEmailOtpSent("");
    setRegEmailOtpInput("");
    setRegEmailVerified(false);
    setFpError("");
    setFpNotice("");
    setFpOtpSent("");
    setFpOtpInput("");
    setFpTargetUser(null);
    setFuError("");
    setFuNotice("");
    setView(nextView);
  };

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    setLoginError("");
    const matched = users.find(
      (u) =>
        u.userId.toLowerCase() === loginId.trim().toLowerCase() &&
        u.password === loginPassword
    );
    if (!matched) {
      setLoginError(
        "Invalid User ID or Password. Try demo / Demo@123 or register a new account."
      );
      return;
    }
    onLoginSuccess(matched);
  };

  const handleSendRegMobileOtp = () => {
    setRegError("");
    const cleanMobile = regData.mobile.trim();
    if (!/^\d{10}$/.test(cleanMobile)) {
      setRegError("Enter a valid 10-digit mobile number first.");
      return;
    }
    const code = generateOtpCode();
    setRegMobileOtpSent(code);
    setRegMobileVerified(false);
    dispatchMultiChannelMessage({
      mobile: cleanMobile,
      subject: "Make My Event Mobile Verification OTP",
      body: `Your Make My Event mobile verification OTP is ${code}.`
    });
    setRegNotice(
      `Mobile OTP sent via WhatsApp & SMS to +91 ${cleanMobile} (Demo OTP: ${code})`
    );
  };

  const handleVerifyRegMobileOtp = () => {
    if (regMobileOtpInput.trim() !== regMobileOtpSent) {
      setRegError("Invalid Mobile OTP. Please check WhatsApp/SMS and retry.");
      return;
    }
    setRegError("");
    setRegMobileVerified(true);
    setRegNotice(`Mobile number +91 ${regData.mobile.trim()} verified!`);
  };

  const handleSendRegEmailOtp = () => {
    setRegError("");
    const cleanEmail = regData.email.trim();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setRegError("Enter a valid email address first.");
      return;
    }
    const code = generateOtpCode();
    setRegEmailOtpSent(code);
    setRegEmailVerified(false);
    dispatchMultiChannelMessage({
      email: cleanEmail,
      subject: "Make My Event Email Verification OTP",
      body: `Your Make My Event email verification OTP is ${code}.`
    });
    setRegNotice(`Email OTP sent to ${cleanEmail} (Demo OTP: ${code})`);
  };

  const handleVerifyRegEmailOtp = () => {
    if (regEmailOtpInput.trim() !== regEmailOtpSent) {
      setRegError("Invalid Email OTP. Please check your email and retry.");
      return;
    }
    setRegError("");
    setRegEmailVerified(true);
    setRegNotice(`Email address ${regData.email.trim()} verified!`);
  };

  const handleRegisterSubmit = (e) => {
    e.preventDefault();
    setRegError("");

    if (!regMobileVerified) {
      setRegError(
        "Please verify your Mobile Number via WhatsApp/SMS OTP before registering."
      );
      return;
    }
    if (!regEmailVerified) {
      setRegError(
        "Please verify your Email Address via Email OTP before registering."
      );
      return;
    }
    if (!isPasswordValid) {
      setRegError("Password does not meet all security requirements.");
      return;
    }
    if (regData.password !== regData.confirmPassword) {
      setRegError("Passwords do not match.");
      return;
    }
    if (
      users.some(
        (u) => u.userId.toLowerCase() === regData.userId.trim().toLowerCase()
      )
    ) {
      setRegError("User ID already exists. Please choose another one.");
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
    setView("login");
    setStatusBanner(
      "Registration successful after Mobile & Email OTP verification! Please log in."
    );
  };

  const handleGenerateFpOtp = () => {
    setFpError("");
    setFpNotice("");
    const found = users.find(
      (u) => u.userId.toLowerCase() === fpUserId.trim().toLowerCase()
    );
    if (!found) {
      setFpError("No account found with that User ID.");
      return;
    }
    const code = generateOtpCode();
    setFpTargetUser(found);
    setFpOtpSent(code);
    const dispatch = dispatchMultiChannelMessage({
      mobile: found.mobile,
      email: found.email,
      subject: "Make My Event Password Reset OTP",
      body: `Hello ${found.fullName}, your Password Reset OTP for User ID (${found.userId}) is ${code}.`
    });
    setFpNotice(
      `OTP sent to registered ${dispatch.deliveredTo}. (Demo OTP: ${code})`
    );
  };

  const handleResetPasswordSubmit = (e) => {
    e.preventDefault();
    setFpError("");
    if (fpOtpInput.trim() !== fpOtpSent) {
      setFpError("Incorrect OTP. Password reset cannot proceed without valid OTP.");
      return;
    }
    if (!isFpPasswordValid) {
      setFpError("New password must satisfy all complexity rules.");
      return;
    }
    if (fpNewPassword !== fpConfirmPassword) {
      setFpError("Passwords do not match.");
      return;
    }
    onResetPassword(fpTargetUser.userId, fpNewPassword);
    setFpUserId("");
    setFpOtpSent("");
    setFpOtpInput("");
    setFpNewPassword("");
    setFpConfirmPassword("");
    setFpTargetUser(null);
    setView("login");
    setStatusBanner(
      "Password reset verified via OTP! Log in with your new password."
    );
  };

  const handleSendUsernameToUser = (e) => {
    e.preventDefault();
    setFuError("");
    setFuNotice("");
    const query = fuContact.trim().toLowerCase();
    const found = users.find(
      (u) => u.mobile === query || u.email.toLowerCase() === query
    );
    if (!found) {
      setFuError("No user found matching that mobile number or email.");
      return;
    }
    const dispatch = dispatchMultiChannelMessage({
      mobile: found.mobile,
      email: found.email,
      subject: "Make My Event — Your Registered Username",
      body: `Hello ${found.fullName}, your Make My Event Username (User ID) is: ${found.userId}`
    });
    setFuNotice(
      `Your Username (${found.userId}) has been sent to ${dispatch.deliveredTo}.`
    );
  };

  return (
    <div
      className="auth-hero"
      style={{ backgroundImage: `url(${LOGIN_BG_IMAGE})` }}
    >
      <div className="auth-hero-overlay">
        <div className="auth-layout">
          <section className="auth-intro-panel">
            <span className="intro-pill">India's Live Event Platform</span>
            <h1>Make My Event</h1>
            <p className="intro-lead">
              Discover and book concerts, stand-up comedy, theatre, tech
              workshops, college fests, and outdoor meetups across every major
              city in India.
            </p>

            <button
              type="button"
              className="btn-outline"
              onClick={() => setShowAbout((prev) => !prev)}
            >
              {showAbout ? "Hide Platform Info" : "About Make My Event"}
            </button>

            {showAbout && (
              <div className="intro-details-grid">
                <div className="intro-feature">
                  <h4>Pan-India City Discovery</h4>
                  <p>
                    Filter events across 135+ Indian cities and 6 curated
                    categories in seconds.
                  </p>
                </div>
                <div className="intro-feature">
                  <h4>Group & Guest Ticketing</h4>
                  <p>
                    Book up to 6 members in one go, track attendance status, and
                    cancel anytime under clear refund tiers.
                  </p>
                </div>
                <div className="intro-feature">
                  <h4>Wallet, Cabs & Food</h4>
                  <p>
                    Top up your in-app wallet, book cabs to the venue, and
                    pre-order snacks using your ticket ID.
                  </p>
                </div>
              </div>
            )}
          </section>

          <div className="auth-card">
            <h2 className="auth-card-title">Welcome Back</h2>
            <p className="auth-subtitle">
              Sign in to manage bookings, tickets, and wallet
            </p>

            {statusBanner && <div className="alert success">{statusBanner}</div>}

            {view === "login" && (
              <form className="auth-form" onSubmit={handleLoginSubmit}>
                {loginError && <div className="alert error">{loginError}</div>}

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

                <div className="auth-links">
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => switchView("register")}
                  >
                    New User
                  </button>
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => switchView("forgotPassword")}
                  >
                    Forgot Password
                  </button>
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => switchView("forgotUsername")}
                  >
                    Forgot Username
                  </button>
                </div>

                <div className="guest-divider">
                  <span>or</span>
                </div>

                <button
                  type="button"
                  className="btn-secondary"
                  onClick={onViewEventsAsGuest}
                >
                  View Events
                </button>
              </form>
            )}

            {view === "register" && (
              <form className="auth-form" onSubmit={handleRegisterSubmit}>
                <h3>Create New Account</h3>
                {regError && <div className="alert error">{regError}</div>}
                {regNotice && <div className="alert success">{regNotice}</div>}

                <input
                  type="text"
                  placeholder="Full Name"
                  value={regData.fullName}
                  onChange={(e) =>
                    setRegData({ ...regData, fullName: e.target.value })
                  }
                  required
                />

                <div className="form-row-2">
                  <input
                    type="tel"
                    placeholder="Mobile Number (10 digits)"
                    maxLength={10}
                    value={regData.mobile}
                    disabled={regMobileVerified}
                    onChange={(e) =>
                      setRegData({ ...regData, mobile: e.target.value })
                    }
                    required
                  />
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    disabled={regMobileVerified}
                    onClick={handleSendRegMobileOtp}
                  >
                    {regMobileVerified ? "Mobile Verified" : "Send Mobile OTP"}
                  </button>
                </div>

                {regMobileOtpSent && !regMobileVerified && (
                  <div className="form-row-2">
                    <input
                      type="text"
                      placeholder="Enter 6-digit Mobile OTP"
                      maxLength={6}
                      value={regMobileOtpInput}
                      onChange={(e) => setRegMobileOtpInput(e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn-primary btn-sm"
                      onClick={handleVerifyRegMobileOtp}
                    >
                      Verify Mobile
                    </button>
                  </div>
                )}

                <div className="form-row-2">
                  <input
                    type="email"
                    placeholder="Email Address"
                    value={regData.email}
                    disabled={regEmailVerified}
                    onChange={(e) =>
                      setRegData({ ...regData, email: e.target.value })
                    }
                    required
                  />
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    disabled={regEmailVerified}
                    onClick={handleSendRegEmailOtp}
                  >
                    {regEmailVerified ? "Email Verified" : "Send Email OTP"}
                  </button>
                </div>

                {regEmailOtpSent && !regEmailVerified && (
                  <div className="form-row-2">
                    <input
                      type="text"
                      placeholder="Enter 6-digit Email OTP"
                      maxLength={6}
                      value={regEmailOtpInput}
                      onChange={(e) => setRegEmailOtpInput(e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn-primary btn-sm"
                      onClick={handleVerifyRegEmailOtp}
                    >
                      Verify Email
                    </button>
                  </div>
                )}

                <label className="inline-label">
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

                <ul className="password-rules">
                  <li className={passwordChecks.length ? "valid" : ""}>
                    Minimum 8 characters
                  </li>
                  <li className={passwordChecks.upper ? "valid" : ""}>
                    At least 1 uppercase letter
                  </li>
                  <li className={passwordChecks.lower ? "valid" : ""}>
                    At least 1 lowercase letter
                  </li>
                  <li className={passwordChecks.number ? "valid" : ""}>
                    At least 1 number
                  </li>
                  <li className={passwordChecks.special ? "valid" : ""}>
                    At least 1 special character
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

                <button type="submit" className="btn-primary">
                  Register Account
                </button>
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => switchView("login")}
                >
                  Back to Login
                </button>
              </form>
            )}

            {view === "forgotPassword" && (
              <div className="auth-form">
                <h3>Reset Password via OTP</h3>
                {fpError && <div className="alert error">{fpError}</div>}
                {fpNotice && <div className="alert success">{fpNotice}</div>}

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

                {fpOtpSent && (
                  <form
                    className="auth-subform"
                    onSubmit={handleResetPasswordSubmit}
                  >
                    <input
                      type="text"
                      placeholder="Enter 6-digit OTP (WhatsApp / SMS / Email)"
                      maxLength={6}
                      value={fpOtpInput}
                      onChange={(e) => setFpOtpInput(e.target.value)}
                      required
                    />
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
                      Verify OTP & Reset Password
                    </button>
                  </form>
                )}

                <button
                  type="button"
                  className="link-btn"
                  onClick={() => switchView("login")}
                >
                  Back to Login
                </button>
              </div>
            )}

            {view === "forgotUsername" && (
              <form className="auth-form" onSubmit={handleSendUsernameToUser}>
                <h3>Recover Username</h3>
                {fuError && <div className="alert error">{fuError}</div>}
                {fuNotice && <div className="alert success">{fuNotice}</div>}

                <input
                  type="text"
                  placeholder="Enter registered mobile number or email"
                  value={fuContact}
                  onChange={(e) => setFuContact(e.target.value)}
                  required
                />

                <button type="submit" className="btn-primary">
                  Send Username via WhatsApp, SMS & Email
                </button>

                <button
                  type="button"
                  className="link-btn"
                  onClick={() => switchView("login")}
                >
                  Back to Login
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}