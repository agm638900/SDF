import { useState } from "react";
import { LOGIN_BG_IMAGE } from "../data/mockEvents";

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
  const [showIntroDetails, setShowIntroDetails] = useState(true);
  const [message, setMessage] = useState({ type: "", text: "" });

  const [loginData, setLoginData] = useState({ userId: "", password: "" });

  const [regData, setRegData] = useState({
    fullName: "",
    mobile: "",
    email: "",
    dob: "",
    userId: "",
    password: "",
    confirmPassword: ""
  });

  const [fpUserId, setFpUserId] = useState("");
  const [fpOtpSent, setFpOtpSent] = useState("");
  const [fpOtpInput, setFpOtpInput] = useState("");
  const [fpNewPassword, setFpNewPassword] = useState("");

  const [fuContact, setFuContact] = useState("");
  const [fuOtpSent, setFuOtpSent] = useState("");
  const [fuOtpInput, setFuOtpInput] = useState("");
  const [recoveredUserId, setRecoveredUserId] = useState("");

  const passwordChecks = validatePassword(regData.password);
  const isPasswordValid = Object.values(passwordChecks).every(Boolean);

  const switchView = (nextView) => {
    setView(nextView);
    setMessage({ type: "", text: "" });
    setFpOtpSent("");
    setFpOtpInput("");
    setFpNewPassword("");
    setFuOtpSent("");
    setFuOtpInput("");
    setRecoveredUserId("");
  };

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    const matchedUser = users.find(
      (u) => u.userId === loginData.userId.trim() && u.password === loginData.password
    );
    if (!matchedUser) {
      setMessage({ type: "error", text: "Invalid User ID or Password." });
      return;
    }
    onLoginSuccess(matchedUser);
  };

  const handleRegisterSubmit = (e) => {
    e.preventDefault();

    if (!/^\d{10}$/.test(regData.mobile.trim())) {
      setMessage({ type: "error", text: "Enter a valid 10-digit mobile number." });
      return;
    }

    if (users.some((u) => u.userId.toLowerCase() === regData.userId.trim().toLowerCase())) {
      setMessage({ type: "error", text: "This User ID is already taken." });
      return;
    }

    if (!isPasswordValid) {
      setMessage({
        type: "error",
        text: "Password does not meet all security requirements."
      });
      return;
    }

    if (regData.password !== regData.confirmPassword) {
      setMessage({ type: "error", text: "Password and Confirm Password must match." });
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
    setMessage({
      type: "success",
      text: "Account created successfully. Please log in with your User ID and Password."
    });
  };

  const handleGenerateFpOtp = (e) => {
    e.preventDefault();
    const user = users.find((u) => u.userId === fpUserId.trim());
    if (!user) {
      setMessage({ type: "error", text: "No account found with this User ID." });
      return;
    }
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    setFpOtpSent(otp);
    setMessage({
      type: "success",
      text: `OTP generated for ${user.userId}: ${otp} (Demo Mode)`
    });
  };

  const handleVerifyFpOtp = (e) => {
    e.preventDefault();
    if (fpOtpInput.trim() !== fpOtpSent) {
      setMessage({ type: "error", text: "Incorrect OTP. Please try again." });
      return;
    }
    const checks = validatePassword(fpNewPassword);
    if (!Object.values(checks).every(Boolean)) {
      setMessage({
        type: "error",
        text: "New password must be 8+ chars with uppercase, lowercase, number, and special character."
      });
      return;
    }
    onResetPassword(fpUserId.trim(), fpNewPassword);
    setView("login");
    setFpOtpSent("");
    setMessage({
      type: "success",
      text: "Password updated successfully. You can now log in."
    });
  };

  const handleGenerateFuOtp = (e) => {
    e.preventDefault();
    const contact = fuContact.trim().toLowerCase();
    const user = users.find(
      (u) => u.mobile === contact || u.email.toLowerCase() === contact
    );
    if (!user) {
      setMessage({
        type: "error",
        text: "No account matches this phone number or email address."
      });
      return;
    }
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    setFuOtpSent(otp);
    setRecoveredUserId(user.userId);
    setMessage({
      type: "success",
      text: `OTP sent to ${fuContact.trim()}: ${otp} (Demo Mode)`
    });
  };

  const handleVerifyFuOtp = (e) => {
    e.preventDefault();
    if (fuOtpInput.trim() !== fuOtpSent) {
      setMessage({ type: "error", text: "Incorrect OTP. Please try again." });
      return;
    }
    setMessage({
      type: "success",
      text: `Verified! Your User ID is: ${recoveredUserId}`
    });
  };

  return (
    <div
      className="auth-hero-page"
      style={{
        backgroundImage: `linear-gradient(110deg, rgba(9, 13, 28, 0.88) 0%, rgba(15, 23, 42, 0.72) 55%, rgba(9, 13, 28, 0.85) 100%), url(${LOGIN_BG_IMAGE})`
      }}
    >
      <div className="auth-split-layout">
        <section className="auth-intro-panel">
          <span className="hero-pill">India&apos;s Event Booking Platform</span>
          <h1
            className="hero-title"
            onClick={() => setShowIntroDetails((prev) => !prev)}
            title="Click to toggle introduction"
          >
            Make My Event
          </h1>
          <p className="hero-subtitle">
            Discover unforgettable live experiences across India — from packed
            stadium concerts and stand-up comedy to college fests, tech summits,
            theatre, and weekend travel meetups.
          </p>

          {showIntroDetails && (
            <div className="hero-intro-details">
              <p>
                Whether you want to book front-row tickets in your city, pre-order
                snacks at the venue, grab exclusive early-bird offers, or host your
                own event for thousands of attendees, <strong>Make My Event</strong>{" "}
                brings everything together in one fast, seamless dashboard.
              </p>
              <div className="hero-features-grid">
                <div className="hero-feature-item">
                  <strong>135+ Indian Cities</strong>
                  <span>Browse categories tailored to your city</span>
                </div>
                <div className="hero-feature-item">
                  <strong>6 Curated Categories</strong>
                  <span>Music, Comedy, Theatre, Tech, Fests & Outdoors</span>
                </div>
                <div className="hero-feature-item">
                  <strong>Instant Tickets & Food</strong>
                  <span>Book passes and pre-order venue combos</span>
                </div>
                <div className="hero-feature-item">
                  <strong>Create Your Own Event</strong>
                  <span>Publish events directly from your account</span>
                </div>
              </div>
            </div>
          )}
        </section>

        <section className="auth-card-panel">
          <div className="auth-container">
            {message.text && (
              <div className={`alert ${message.type}`}>{message.text}</div>
            )}

            {view === "login" && (
              <form className="auth-form" onSubmit={handleLoginSubmit}>
                <h2>Login to Continue</h2>
                <label>
                  User ID
                  <input
                    type="text"
                    placeholder="Enter User ID"
                    value={loginData.userId}
                    onChange={(e) =>
                      setLoginData({ ...loginData, userId: e.target.value })
                    }
                    required
                  />
                </label>
                <label>
                  Password
                  <input
                    type="password"
                    placeholder="Enter Password"
                    value={loginData.password}
                    onChange={(e) =>
                      setLoginData({ ...loginData, password: e.target.value })
                    }
                    required
                  />
                </label>

                <button type="submit" className="btn-primary">
                  Login
                </button>

                <div className="auth-links-grid">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => switchView("register")}
                  >
                    New User
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => switchView("forgotPassword")}
                  >
                    Forgot Password
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => switchView("forgotUsername")}
                  >
                    Forgot Username
                  </button>
                  <button
                    type="button"
                    className="btn-outline"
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
              <form className="auth-form" onSubmit={handleRegisterSubmit}>
                <h2>New User Registration</h2>
                <label>
                  Full Name
                  <input
                    type="text"
                    placeholder="Enter Full Name"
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
                      placeholder="10-digit Mobile"
                      maxLength={10}
                      value={regData.mobile}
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
                <label>
                  Email Address
                  <input
                    type="email"
                    placeholder="Enter Email Address"
                    value={regData.email}
                    onChange={(e) =>
                      setRegData({ ...regData, email: e.target.value })
                    }
                    required
                  />
                </label>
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
                  Password
                  <input
                    type="password"
                    placeholder="Create Password"
                    value={regData.password}
                    onChange={(e) =>
                      setRegData({ ...regData, password: e.target.value })
                    }
                    required
                  />
                </label>

                <ul className="password-rules">
                  <li className={passwordChecks.length ? "valid" : ""}>
                    At least 8 characters
                  </li>
                  <li className={passwordChecks.upper ? "valid" : ""}>
                    At least 1 uppercase letter (A-Z)
                  </li>
                  <li className={passwordChecks.lower ? "valid" : ""}>
                    At least 1 lowercase letter (a-z)
                  </li>
                  <li className={passwordChecks.number ? "valid" : ""}>
                    At least 1 number (0-9)
                  </li>
                  <li className={passwordChecks.special ? "valid" : ""}>
                    At least 1 special character (!@#$%^&*)
                  </li>
                </ul>

                <label>
                  Confirm Password
                  <input
                    type="password"
                    placeholder="Re-enter Password"
                    value={regData.confirmPassword}
                    onChange={(e) =>
                      setRegData({ ...regData, confirmPassword: e.target.value })
                    }
                    required
                  />
                </label>

                <button type="submit" className="btn-primary">
                  Create Account
                </button>
                <button
                  type="button"
                  className="btn-link"
                  onClick={() => switchView("login")}
                >
                  Back to Login
                </button>
              </form>
            )}

            {view === "forgotPassword" && (
              <div className="auth-form">
                <h2>Forgot Password</h2>
                {!fpOtpSent ? (
                  <form onSubmit={handleGenerateFpOtp} className="auth-subform">
                    <label>
                      User ID
                      <input
                        type="text"
                        placeholder="Enter your User ID"
                        value={fpUserId}
                        onChange={(e) => setFpUserId(e.target.value)}
                        required
                      />
                    </label>
                    <button type="submit" className="btn-primary">
                      Generate OTP
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleVerifyFpOtp} className="auth-subform">
                    <label>
                      Enter OTP
                      <input
                        type="text"
                        placeholder="6-digit OTP"
                        value={fpOtpInput}
                        onChange={(e) => setFpOtpInput(e.target.value)}
                        required
                      />
                    </label>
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
                    <button type="submit" className="btn-primary">
                      Verify OTP & Reset Password
                    </button>
                  </form>
                )}
                <button
                  type="button"
                  className="btn-link"
                  onClick={() => switchView("login")}
                >
                  Back to Login
                </button>
              </div>
            )}

            {view === "forgotUsername" && (
              <div className="auth-form">
                <h2>Forgot Username</h2>
                {!fuOtpSent ? (
                  <form onSubmit={handleGenerateFuOtp} className="auth-subform">
                    <label>
                      Phone Number or Email Address
                      <input
                        type="text"
                        placeholder="Enter registered phone or email"
                        value={fuContact}
                        onChange={(e) => setFuContact(e.target.value)}
                        required
                      />
                    </label>
                    <button type="submit" className="btn-primary">
                      Generate OTP
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleVerifyFuOtp} className="auth-subform">
                    <label>
                      Enter OTP
                      <input
                        type="text"
                        placeholder="6-digit OTP"
                        value={fuOtpInput}
                        onChange={(e) => setFuOtpInput(e.target.value)}
                        required
                      />
                    </label>
                    <button type="submit" className="btn-primary">
                      Verify OTP & Retrieve User ID
                    </button>
                  </form>
                )}
                <button
                  type="button"
                  className="btn-link"
                  onClick={() => switchView("login")}
                >
                  Back to Login
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}