import { supabase } from "./supabaseClient";
import { useEffect, useState } from "react";
import AuthPage from "./components/AuthPage";
import Dashboard from "./components/Dashboard";
import SupportModal from "./components/SupportModal";
import { INITIAL_EVENTS } from "./data/mockEvents";
import "./App.css";

const ADMIN_USER = {
  fullName: "System Administrator",
  mobile: "9999999999",
  email: "admin@makemyevent.in",
  dob: "2000-01-01",
  userId: "admin",
  password: "Admin@123",
  isAdmin: true
};

const formatDateInput = (d) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

const formatTimeInput = (d) => {
  const h = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${h}:${min}`;
};

const buildDemoSeedTickets = () => {
  const now = new Date();
  const liveStart = new Date(now.getTime() - 30 * 60 * 1000);
  const upcomingStart = new Date(now.getTime() + 72 * 60 * 60 * 1000);
  const pastStart = new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000);

  return [
    {
      ticketNumber: "TKT-784512",
      bookingId: "BK-LIVE01",
      eventId: 9,
      eventTitle: "Bengaluru Laugh Club Weekend",
      category: "Comedy Shows",
      venue: "MLR Convention Centre, Whitefield",
      city: "Bengaluru",
      date: formatDateInput(liveStart),
      time: formatTimeInput(liveStart),
      memberCount: 2,
      attendees: [
        { name: "Demo User", age: 22, phone: "9876543210" },
        { name: "Rohan Verma", age: 23, phone: "9876501234" }
      ],
      seatNumbers: ["B-11", "B-12"],
      pricePerPerson: 699,
      baseFare: 1398,
      tax: 182,
      processingCharges: 49,
      grandTotal: 1629,
      paymentMethod: "UPI",
      bookedAt: pastStart.toISOString(),
      sentToMobile: "9876543210",
      sentToEmail: "demo@makemyevent.in",
      cancelled: false,
      refundPercent: 0,
      refundAmount: 0,
      complaints: []
    },
    {
      ticketNumber: "TKT-912340",
      bookingId: "BK-UPCM02",
      eventId: 1,
      eventTitle: "Arijit Singh Live in Concert",
      category: "Music & Concerts",
      venue: "NICE Grounds, Madavara",
      city: "Bengaluru",
      date: formatDateInput(upcomingStart),
      time: "19:00",
      memberCount: 2,
      attendees: [
        { name: "Demo User", age: 22, phone: "9876543210" },
        { name: "Karthik Rao", age: 22, phone: "9845123456" }
      ],
      seatNumbers: ["A-18", "A-19"],
      pricePerPerson: 1999,
      baseFare: 3998,
      tax: 520,
      processingCharges: 49,
      grandTotal: 4567,
      paymentMethod: "NetBanking",
      bookedAt: now.toISOString(),
      sentToMobile: "9876543210",
      sentToEmail: "demo@makemyevent.in",
      cancelled: false,
      refundPercent: 0,
      refundAmount: 0,
      complaints: []
    },
    {
      ticketNumber: "TKT-503219",
      bookingId: "BK-PAST03",
      eventId: 19,
      eventTitle: "Bengaluru GenAI & Cloud DevFest",
      category: "Tech, Workshops & Education",
      venue: "BIEC, Tumkur Road",
      city: "Bengaluru",
      date: formatDateInput(pastStart),
      time: "09:30",
      memberCount: 1,
      attendees: [{ name: "Demo User", age: 22, phone: "9876543210" }],
      seatNumbers: ["D-04"],
      pricePerPerson: 999,
      baseFare: 999,
      tax: 130,
      processingCharges: 49,
      grandTotal: 1178,
      paymentMethod: "Credit / Debit Card",
      bookedAt: pastStart.toISOString(),
      sentToMobile: "9876543210",
      sentToEmail: "demo@makemyevent.in",
      cancelled: false,
      refundPercent: 0,
      refundAmount: 0,
      complaints: []
    }
  ];
};

const buildDemoSeedCabs = () => {
  const now = new Date();
  const pastTrip = new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000);
  const upcomingTrip = new Date(now.getTime() + 72 * 60 * 60 * 1000);

  return [
    {
      tripId: "CAB-409182",
      ticketNumber: "TKT-912340",
      eventTitle: "Arijit Singh Live in Concert",
      pickupLocation: "Yeshwantpur Metro Station, Bengaluru",
      dropLocation: "NICE Grounds, Madavara, Bengaluru",
      vehicleType: "Sedan (Dzire / Honda City)",
      vehicleClass: "Prime Sedan",
      seats: "Up to 4",
      tripDate: formatDateInput(upcomingTrip),
      tripTime: "18:00",
      baseFare: 320,
      processingCharges: 16,
      tax: 22,
      totalFare: 358,
      paymentMethod: "Make My Event Wallet",
      bookedAt: now.toLocaleString("en-IN"),
      cancelled: false
    },
    {
      tripId: "CAB-215609",
      ticketNumber: "TKT-503219",
      eventTitle: "Bengaluru GenAI & Cloud DevFest",
      pickupLocation: "Mahalakshmi Layout, Bengaluru",
      dropLocation: "BIEC, Tumkur Road, Bengaluru",
      vehicleType: "Hatchback (Swift / Tiago)",
      vehicleClass: "Mini Standard",
      seats: "Up to 4",
      tripDate: formatDateInput(pastTrip),
      tripTime: "08:45",
      baseFare: 240,
      processingCharges: 12,
      tax: 17,
      totalFare: 269,
      paymentMethod: "UPI",
      bookedAt: pastTrip.toLocaleString("en-IN"),
      cancelled: false
    }
  ];
};

const DEFAULT_USERS = [
  ADMIN_USER,
  {
    fullName: "Demo User",
    mobile: "9876543210",
    email: "demo@makemyevent.in",
    dob: "2004-05-10",
    userId: "demo",
    password: "Demo@123"
  }
];

const loadStored = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

function getActivityFareBreakdown(item) {
  const baseFare = Number(item.baseFare ?? item.subtotal ?? 0);
  const taxes = Number(item.tax ?? item.gst ?? 0);
  const serviceCharges = Number(item.processingCharges ?? 0);
  const total = Number(item.total ?? baseFare + taxes + serviceCharges);
  const grandTotal = Number(item.grandTotal ?? item.amount ?? total);

  return {
    baseFare,
    taxes,
    serviceCharges,
    total,
    grandTotal
  };
}

function AdminDashboard({
  users,
  activityLog,
  supportTickets,
  onReplySupportTicket,
  onRectifySupportTicket,
  onRefresh,
  onLogout
}) {
  const [filterType, setFilterType] = useState("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedLogId, setExpandedLogId] = useState(null);
  const [showSolvedComplaints, setShowSolvedComplaints] = useState(false);
  const [adminReplyById, setAdminReplyById] = useState({});
  const [compAmountById, setCompAmountById] = useState({});
  const [resNoteById, setResNoteById] = useState({});

  const liveRegisteredUsers = users.filter((u) => u.userId !== "admin");
  const liveUsersCount = liveRegisteredUsers.length;
  const bookingLogs = activityLog.filter((item) =>
    ["EVENT_BOOKED", "CAB_BOOKED", "FOOD_ORDERED"].includes(item.type)
  );
  const unsolvedComplaints = supportTickets.filter(
    (t) => t.status !== "RESOLVED"
  );
  const solvedComplaints = supportTickets.filter(
    (t) => t.status === "RESOLVED"
  );
  const totalRevenue = bookingLogs.reduce(
    (sum, item) => sum + Number(item.amount || 0),
    0
  );

  const filteredLogs = activityLog.filter((item) => {
    const matchesType = filterType === "ALL" || item.type === filterType;
    const query = searchTerm.trim().toLowerCase();
    const matchesQuery =
      !query ||
      (item.fullName || "").toLowerCase().includes(query) ||
      (item.userId || "").toLowerCase().includes(query) ||
      (item.mobile || "").toLowerCase().includes(query) ||
      (item.email || "").toLowerCase().includes(query) ||
      (item.summary || "").toLowerCase().includes(query);
    return matchesType && matchesQuery;
  });

  const renderComplaintCard = (st, isSolvedSection) => (
    <div
      key={st.id}
      style={{ background: "#0f172a", padding: "14px", borderRadius: "10px", border: "1px solid #334155" }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "8px", marginBottom: "6px" }}>
        <div>
          <strong style={{ fontSize: "1rem" }}>{st.subject}</strong>{" "}
          <span style={{ color: "#38bdf8", fontSize: "0.85rem" }}>
            • {st.fullName} (@{st.userId}, {st.mobile})
          </span>
          {st.bookingRef && (
            <span style={{ color: "#facc15", fontSize: "0.82rem", marginLeft: "8px", fontWeight: 700 }}>
              [Ticket: {st.bookingRef}]
            </span>
          )}
        </div>
        <span
          style={{
            padding: "3px 10px",
            borderRadius: "999px",
            fontSize: "0.75rem",
            fontWeight: 700,
            background: st.status === "RESOLVED" ? "#166534" : "#991b1b"
          }}
        >
          {st.status}
        </span>
      </div>

      {st.resolutionNote && (
        <div style={{ background: "#052e16", border: "1px solid #16a34a", padding: "8px", borderRadius: "6px", fontSize: "0.85rem", marginBottom: "8px", color: "#bbf7d0" }}>
          Rectified: {st.resolutionNote} (Refund: ₹{Number(st.refundAmount || 0)})
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginBottom: "10px" }}>
        {(st.messages || []).map((m, i) => (
          <div
            key={i}
            style={{
              background: m.sender === "admin" ? "#1e3a8a" : "#1e293b",
              padding: "7px 10px",
              borderRadius: "8px",
              fontSize: "0.88rem"
            }}
          >
            <strong style={{ color: "#38bdf8" }}>
              {m.sender === "admin" ? "Admin" : st.fullName}
            </strong>{" "}
            <span style={{ color: "#94a3b8", fontSize: "0.76rem" }}>
              ({m.time})
            </span>
            : {m.text}
          </div>
        ))}
      </div>

      {!isSolvedSection && (
        <>
          <div style={{ display: "flex", gap: "8px", marginBottom: "10px", flexWrap: "wrap" }}>
            <input
              type="text"
              placeholder="Write message to user..."
              value={adminReplyById[st.id] || ""}
              onChange={(e) =>
                setAdminReplyById((prev) => ({ ...prev, [st.id]: e.target.value }))
              }
              style={{ flex: 1, minWidth: "220px", padding: "8px 10px", borderRadius: "8px", border: "1px solid #475569", background: "#1e293b", color: "#f8fafc" }}
            />
            <button
              onClick={() => {
                const txt = (adminReplyById[st.id] || "").trim();
                if (!txt) return;
                onReplySupportTicket(st.id, "admin", txt);
                setAdminReplyById((prev) => ({ ...prev, [st.id]: "" }));
              }}
              style={{ padding: "8px 14px", borderRadius: "8px", border: "none", background: "#2563eb", color: "#fff", cursor: "pointer", fontWeight: 600 }}
            >
              Send Reply
            </button>
          </div>

          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", borderTop: "1px solid #1e293b", paddingTop: "10px" }}>
            <input
              type="number"
              min="0"
              placeholder="Wallet Refund/Credit ₹"
              value={compAmountById[st.id] || ""}
              onChange={(e) =>
                setCompAmountById((prev) => ({ ...prev, [st.id]: e.target.value }))
              }
              style={{ width: "170px", padding: "7px 10px", borderRadius: "8px", border: "1px solid #475569", background: "#1e293b", color: "#f8fafc" }}
            />
            <input
              type="text"
              placeholder="Rectification note (e.g. Refunded ₹1629 to wallet)"
              value={resNoteById[st.id] || ""}
              onChange={(e) =>
                setResNoteById((prev) => ({ ...prev, [st.id]: e.target.value }))
              }
              style={{ flex: 1, minWidth: "220px", padding: "7px 10px", borderRadius: "8px", border: "1px solid #475569", background: "#1e293b", color: "#f8fafc" }}
            />
            <button
              onClick={() => {
                const credit = Number(compAmountById[st.id] || 0);
                const note =
                  (resNoteById[st.id] || "").trim() ||
                  "Ticket issue verified and rectified by Admin.";
                onRectifySupportTicket(st.id, credit, note);
              }}
              style={{ padding: "7px 14px", borderRadius: "8px", border: "none", background: "#16a34a", color: "#fff", cursor: "pointer", fontWeight: 600 }}
            >
              Rectify & Mark Resolved
            </button>
          </div>
        </>
      )}
    </div>
  );

  return (
    <div style={{ maxWidth: "1100px", margin: "0 auto", padding: "24px 16px", color: "#f8fafc" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", marginBottom: "24px", borderBottom: "1px solid #334155", paddingBottom: "16px" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: "1.6rem" }}>Make My Event — Admin Control Panel</h1>
          <p style={{ margin: "4px 0 0", color: "#94a3b8", fontSize: "0.9rem" }}>
            Live registered users: {liveUsersCount} • Unsolved complaints: {unsolvedComplaints.length} • Solved & refunded complaints: {solvedComplaints.length}
          </p>
        </div>
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => setShowSolvedComplaints((prev) => !prev)}
            style={{ padding: "8px 16px", borderRadius: "8px", border: "1px solid #16a34a", background: showSolvedComplaints ? "#166534" : "#14532d", color: "#fff", cursor: "pointer", fontWeight: 600 }}
          >
            {showSolvedComplaints
              ? `Hide Solved & Refunded (${solvedComplaints.length})`
              : `Solved & Refunded Complaints (${solvedComplaints.length})`}
          </button>
          <button
            type="button"
            onClick={onRefresh}
            style={{ padding: "8px 16px", borderRadius: "8px", border: "1px solid #3b82f6", background: "#1e3a8a", color: "#fff", cursor: "pointer", fontWeight: 600 }}
          >
            Refresh Cloud Data
          </button>
          <button
            type="button"
            onClick={onLogout}
            style={{ padding: "8px 16px", borderRadius: "8px", border: "1px solid #ef4444", background: "#7f1d1d", color: "#fff", cursor: "pointer", fontWeight: 600 }}
          >
            Logout Admin
          </button>
        </div>
      </div>

      {/* Summary Metrics */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "16px", marginBottom: "28px" }}>
        <div style={{ background: "#1e293b", padding: "18px", borderRadius: "12px", border: "1px solid #334155" }}>
          <div style={{ color: "#94a3b8", fontSize: "0.85rem" }}>Live Created User Accounts</div>
          <div style={{ fontSize: "2rem", fontWeight: 700, marginTop: "6px", color: "#38bdf8" }}>
            {liveUsersCount}
          </div>
        </div>
        <div style={{ background: "#1e293b", padding: "18px", borderRadius: "12px", border: "1px solid #334155" }}>
          <div style={{ color: "#94a3b8", fontSize: "0.85rem" }}>Total Bookings & Orders</div>
          <div style={{ fontSize: "2rem", fontWeight: 700, marginTop: "6px", color: "#4ade80" }}>
            {bookingLogs.length}
          </div>
        </div>
        <div style={{ background: "#1e293b", padding: "18px", borderRadius: "12px", border: "1px solid #334155" }}>
          <div style={{ color: "#94a3b8", fontSize: "0.85rem" }}>Unsolved Complaints</div>
          <div style={{ fontSize: "2rem", fontWeight: 700, marginTop: "6px", color: "#f87171" }}>
            {unsolvedComplaints.length}
          </div>
        </div>
        <div style={{ background: "#1e293b", padding: "18px", borderRadius: "12px", border: "1px solid #334155" }}>
          <div style={{ color: "#94a3b8", fontSize: "0.85rem" }}>Total Booking Value</div>
          <div style={{ fontSize: "2rem", fontWeight: 700, marginTop: "6px", color: "#c084fc" }}>
            ₹{totalRevenue.toLocaleString("en-IN")}
          </div>
        </div>
      </div>

      {/* Unsolved Complaints Only */}
      <div style={{ background: "#1e293b", padding: "20px", borderRadius: "12px", border: "1px solid #334155", marginBottom: "28px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px", marginBottom: "12px" }}>
          <h2 style={{ margin: 0, fontSize: "1.2rem" }}>
            Unsolved Complaints & Live Chat ({unsolvedComplaints.length})
          </h2>
          <button
            type="button"
            onClick={() => setShowSolvedComplaints((prev) => !prev)}
            style={{ padding: "7px 14px", borderRadius: "8px", border: "1px solid #22c55e", background: "#14532d", color: "#fff", cursor: "pointer", fontWeight: 600, fontSize: "0.85rem" }}
          >
            {showSolvedComplaints
              ? `Hide Solved & Refunded Complaints (${solvedComplaints.length})`
              : `Solved & Refunded Complaints (${solvedComplaints.length})`}
          </button>
        </div>
        {unsolvedComplaints.length === 0 ? (
          <p style={{ color: "#94a3b8", margin: 0 }}>No unsolved complaints pending right now.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            {unsolvedComplaints.map((st) => renderComplaintCard(st, false))}
          </div>
        )}
      </div>

      {/* Solved & Refunded Complaints Moved Behind Button */}
      {showSolvedComplaints && (
        <div style={{ background: "#1e293b", padding: "20px", borderRadius: "12px", border: "1px solid #334155", marginBottom: "28px" }}>
          <h2 style={{ marginTop: 0, fontSize: "1.2rem" }}>
            Solved & Refunded Complaints ({solvedComplaints.length})
          </h2>
          {solvedComplaints.length === 0 ? (
            <p style={{ color: "#94a3b8" }}>No solved or refunded complaints yet.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              {solvedComplaints.map((st) => renderComplaintCard(st, true))}
            </div>
          )}
        </div>
      )}

      {/* Registered Users Table */}
      <div style={{ background: "#1e293b", padding: "20px", borderRadius: "12px", border: "1px solid #334155", marginBottom: "28px", overflowX: "auto" }}>
        <h2 style={{ marginTop: 0, fontSize: "1.2rem" }}>
          Live Registered User Accounts ({liveUsersCount})
        </h2>
        <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "0.92rem" }}>
          <thead>
            <tr style={{ borderBottom: "1px solid #334155", color: "#94a3b8" }}>
              <th style={{ padding: "10px 8px" }}>#</th>
              <th style={{ padding: "10px 8px" }}>Full Name</th>
              <th style={{ padding: "10px 8px" }}>User ID</th>
              <th style={{ padding: "10px 8px" }}>Mobile</th>
              <th style={{ padding: "10px 8px" }}>Email</th>
              <th style={{ padding: "10px 8px" }}>DOB</th>
            </tr>
          </thead>
          <tbody>
            {liveRegisteredUsers.map((u, idx) => (
              <tr key={u.userId} style={{ borderBottom: "1px solid #0f172a" }}>
                <td style={{ padding: "10px 8px", color: "#94a3b8" }}>{idx + 1}</td>
                <td style={{ padding: "10px 8px", fontWeight: 600 }}>{u.fullName}</td>
                <td style={{ padding: "10px 8px", color: "#38bdf8" }}>@{u.userId}</td>
                <td style={{ padding: "10px 8px" }}>{u.mobile}</td>
                <td style={{ padding: "10px 8px" }}>{u.email}</td>
                <td style={{ padding: "10px 8px" }}>{u.dob || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* All Bookings, Created Events & User Activities Feed */}
      <div style={{ background: "#1e293b", padding: "20px", borderRadius: "12px", border: "1px solid #334155" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", marginBottom: "16px" }}>
          <h2 style={{ margin: 0, fontSize: "1.2rem" }}>
            All Bookings, Created Events & User Activities ({filteredLogs.length})
          </h2>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <input
              type="text"
              placeholder="Search name, ID, mobile, event..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ padding: "7px 12px", borderRadius: "8px", border: "1px solid #475569", background: "#0f172a", color: "#f8fafc" }}
            />
            {["ALL", "EVENT_CREATED", "EVENT_CANCELLED", "EVENT_BOOKED", "CAB_BOOKED", "FOOD_ORDERED", "ISSUE_RECTIFIED", "SUPPORT_TICKET_RAISED", "USER_REGISTERED"].map((type) => (
              <button
                key={type}
                onClick={() => setFilterType(type)}
                style={{
                  padding: "6px 12px",
                  borderRadius: "8px",
                  border: "1px solid #475569",
                  background: filterType === type ? "#2563eb" : "#0f172a",
                  color: "#fff",
                  cursor: "pointer",
                  fontSize: "0.8rem"
                }}
              >
                {type.replaceAll("_", " ")}
              </button>
            ))}
          </div>
        </div>

        {filteredLogs.length === 0 ? (
          <p style={{ color: "#94a3b8" }}>No matching records found yet.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {filteredLogs.map((item) => {
              const isOrderOrBooking = ["EVENT_BOOKED", "CAB_BOOKED", "FOOD_ORDERED"].includes(item.type);
              const isExpanded = expandedLogId === item.id;
              const breakdown = getActivityFareBreakdown(item);
              const matchedUser = users.find((u) => u.userId === item.userId);
              const matchedSupport = supportTickets.find(
                (st) => st.id === item.supportId || (item.ticketNumber && st.bookingRef === item.ticketNumber)
              );

              return (
                <div
                  key={item.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setExpandedLogId(isExpanded ? null : item.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setExpandedLogId(isExpanded ? null : item.id);
                    }
                  }}
                  style={{
                    background: "#0f172a",
                    padding: "14px",
                    borderRadius: "10px",
                    border: "1px solid #334155",
                    cursor: "pointer"
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "8px", marginBottom: "6px" }}>
                    <span style={{ fontWeight: 700, color: "#38bdf8", fontSize: "0.82rem" }}>
                      {item.type} {item.userId ? `• @${item.userId}` : ""} • ({isExpanded ? "Tap to hide details" : "Tap to view all details"})
                    </span>
                    <span style={{ color: "#94a3b8", fontSize: "0.8rem" }}>{item.timestamp}</span>
                  </div>
                  <div style={{ fontSize: "0.94rem", lineHeight: 1.45 }}>{item.summary}</div>

                  {isExpanded && (
                    <div
                      style={{
                        marginTop: "12px",
                        padding: "12px",
                        borderRadius: "8px",
                        background: "#1e293b",
                        border: "1px solid #475569",
                        fontSize: "0.88rem"
                      }}
                    >
                      <div style={{ fontWeight: 700, marginBottom: "8px", color: "#38bdf8" }}>
                        Complete Record Details ({item.type.replaceAll("_", " ")})
                      </div>

                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "8px", marginBottom: "8px" }}>
                        <div>
                          <strong>Record ID:</strong> {item.id}
                        </div>
                        <div>
                          <strong>Timestamp:</strong> {item.timestamp}
                        </div>
                        <div>
                          <strong>Full Name:</strong> {item.fullName || matchedUser?.fullName || "—"}
                        </div>
                        <div>
                          <strong>User ID:</strong> {item.userId ? `@${item.userId}` : "—"}
                        </div>
                        <div>
                          <strong>Mobile:</strong> {item.mobile || matchedUser?.mobile || "—"}
                        </div>
                        <div>
                          <strong>Email:</strong> {item.email || matchedUser?.email || "—"}
                        </div>
                        {(item.dob || matchedUser?.dob) && (
                          <div>
                            <strong>Date of Birth:</strong> {item.dob || matchedUser?.dob}
                          </div>
                        )}
                        {item.totalRegisteredUsers !== undefined && (
                          <div>
                            <strong>Total Registered Users:</strong> {item.totalRegisteredUsers}
                          </div>
                        )}
                        {(item.supportId || matchedSupport?.id) && (
                          <div>
                            <strong>Support Ticket ID:</strong> {item.supportId || matchedSupport?.id}
                          </div>
                        )}
                        {(item.ticketNumber || matchedSupport?.bookingRef) && (
                          <div>
                            <strong>Event Ticket Number:</strong> {item.ticketNumber || matchedSupport?.bookingRef}
                          </div>
                        )}
                        {item.bookingId && (
                          <div>
                            <strong>Booking ID:</strong> {item.bookingId}
                          </div>
                        )}
                        {item.tripId && (
                          <div>
                            <strong>Cab Trip ID:</strong> {item.tripId}
                          </div>
                        )}
                        {item.billId && (
                          <div>
                            <strong>Food Bill ID:</strong> {item.billId}
                          </div>
                        )}
                        {item.eventTitle && (
                          <div>
                            <strong>Event Name:</strong> {item.eventTitle}
                          </div>
                        )}
                        {item.category && (
                          <div>
                            <strong>Category:</strong> {item.category}
                          </div>
                        )}
                        {item.venue && (
                          <div>
                            <strong>Venue & City:</strong> {item.venue}
                          </div>
                        )}
                        {item.dateTime && (
                          <div>
                            <strong>Event Date & Time:</strong> {item.dateTime}
                          </div>
                        )}
                        {item.price !== undefined && (
                          <div>
                            <strong>Ticket Price:</strong> ₹{item.price}
                          </div>
                        )}
                        {item.offerText && (
                          <div>
                            <strong>Offer:</strong> {item.offerText}
                          </div>
                        )}
                        {item.seats && (
                          <div>
                            <strong>Seats:</strong> {item.seats}
                          </div>
                        )}
                        {item.attendees && (
                          <div>
                            <strong>Attendees:</strong> {item.attendees}
                          </div>
                        )}
                        {item.items && (
                          <div>
                            <strong>Ordered Items:</strong> {item.items}
                          </div>
                        )}
                        {item.vehicleType && (
                          <div>
                            <strong>Vehicle:</strong> {item.vehicleType} ({item.vehicleClass || "Standard"})
                          </div>
                        )}
                        {item.pickupLocation && (
                          <div>
                            <strong>Pickup:</strong> {item.pickupLocation}
                          </div>
                        )}
                        {item.dropLocation && (
                          <div>
                            <strong>Drop:</strong> {item.dropLocation}
                          </div>
                        )}
                        {item.paymentMethod && (
                          <div>
                            <strong>Payment Method:</strong> {item.paymentMethod}
                          </div>
                        )}
                      </div>

                      {(item.subject || matchedSupport?.subject) && (
                        <div style={{ marginTop: "6px" }}>
                          <strong>Complaint Subject:</strong> {item.subject || matchedSupport?.subject}
                        </div>
                      )}
                      {(item.complaintMessage || matchedSupport?.messages?.[0]?.text) && (
                        <div style={{ marginTop: "4px" }}>
                          <strong>Customer Message:</strong> {item.complaintMessage || matchedSupport?.messages?.[0]?.text}
                        </div>
                      )}
                      {(item.resolutionNote || matchedSupport?.resolutionNote) && (
                        <div style={{ marginTop: "4px", color: "#bbf7d0" }}>
                          <strong>Admin Resolution:</strong> {item.resolutionNote || matchedSupport?.resolutionNote}
                        </div>
                      )}
                      {item.type === "ISSUE_RECTIFIED" && (
                        <div style={{ marginTop: "4px", color: "#4ade80" }}>
                          <strong>Refund Credited to Wallet:</strong> ₹{Number(item.amount || 0)}
                        </div>
                      )}

                      {isOrderOrBooking && (
                        <div style={{ marginTop: "10px", paddingTop: "8px", borderTop: "1px solid #334155", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "8px" }}>
                          <div>
                            <strong>Base Fare / Subtotal:</strong> ₹{breakdown.baseFare}
                          </div>
                          <div>
                            <strong>Taxes:</strong> ₹{breakdown.taxes}
                          </div>
                          <div>
                            <strong>Service Charges:</strong> ₹{breakdown.serviceCharges}
                          </div>
                          <div>
                            <strong>Total:</strong> ₹{breakdown.total}
                          </div>
                          <div style={{ color: "#4ade80" }}>
                            <strong>Grand Total:</strong> ₹{breakdown.grandTotal}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default function App() {
  const [users, setUsers] = useState(() => {
    const stored = loadStored("mme_users_v2", DEFAULT_USERS);
    const hasAdmin = stored.some((u) => u.userId === "admin");
    return hasAdmin ? stored : [ADMIN_USER, ...stored];
  });
  const [currentUserId, setCurrentUserId] = useState(null);
  const [isGuest, setIsGuest] = useState(false);
  const [isSupportOpen, setIsSupportOpen] = useState(false);
  const [customEvents, setCustomEvents] = useState(() =>
    loadStored("mme_custom_events_v1", [])
  );
  const [ticketsByUser, setTicketsByUser] = useState(() =>
    loadStored("mme_tickets_v2", { demo: buildDemoSeedTickets() })
  );
  const [foodOrdersByUser, setFoodOrdersByUser] = useState(() =>
    loadStored("mme_food_v2", {})
  );
  const [cabBookingsByUser, setCabBookingsByUser] = useState(() =>
    loadStored("mme_cabs_v1", { demo: buildDemoSeedCabs() })
  );
  const [walletsByUser, setWalletsByUser] = useState(() =>
    loadStored("mme_wallets_v2", {
      demo: {
        balance: 3000,
        transactions: [
          {
            id: 1,
            type: "credit",
            amount: 3000,
            note: "Initial Wallet Deposit (UPI)",
            date: new Date().toLocaleString("en-IN")
          }
        ]
      }
    })
  );
  const [activityLog, setActivityLog] = useState(() =>
    loadStored("mme_activity_log_v1", [])
  );
  const [supportTickets, setSupportTickets] = useState(() =>
    loadStored("mme_support_tickets_v1", [])
  );

  useEffect(() => {
    localStorage.setItem("mme_users_v2", JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    localStorage.setItem("mme_custom_events_v1", JSON.stringify(customEvents));
  }, [customEvents]);

  useEffect(() => {
    localStorage.setItem("mme_tickets_v2", JSON.stringify(ticketsByUser));
  }, [ticketsByUser]);

  useEffect(() => {
    localStorage.setItem("mme_food_v2", JSON.stringify(foodOrdersByUser));
  }, [foodOrdersByUser]);

  useEffect(() => {
    localStorage.setItem("mme_cabs_v1", JSON.stringify(cabBookingsByUser));
  }, [cabBookingsByUser]);

  useEffect(() => {
    localStorage.setItem("mme_wallets_v2", JSON.stringify(walletsByUser));
  }, [walletsByUser]);

  useEffect(() => {
    localStorage.setItem("mme_activity_log_v1", JSON.stringify(activityLog));
  }, [activityLog]);

  useEffect(() => {
    localStorage.setItem("mme_support_tickets_v1", JSON.stringify(supportTickets));
  }, [supportTickets]);

  const fetchCloudData = async () => {
    if (!supabase) return;

    const { data: cloudUsers } = await supabase
      .from("mme_users")
      .select("*")
      .order("created_at", { ascending: true });

    if (cloudUsers && cloudUsers.length > 0) {
      const mapped = cloudUsers.map((u) => ({
        fullName: u.full_name,
        mobile: u.mobile,
        email: u.email,
        dob: u.dob || "",
        userId: u.user_id,
        password: u.password
      }));
      setUsers((prev) => {
        const map = new Map(prev.map((u) => [u.userId, u]));
        map.set("admin", ADMIN_USER);
        mapped.forEach((u) => map.set(u.userId, u));
        return Array.from(map.values());
      });
    }

    const { data: cloudLogs } = await supabase
      .from("mme_activity_log")
      .select("*")
      .order("created_at", { ascending: false });

    if (cloudLogs && cloudLogs.length > 0) {
      setActivityLog(
        cloudLogs.map((row) => ({
          id: row.id,
          type: row.type,
          userId: row.user_id,
          fullName: row.full_name,
          mobile: row.mobile,
          email: row.email,
          summary: row.summary,
          amount: Number(row.amount || 0),
          timestamp: row.timestamp,
          ...(row.details || {})
        }))
      );
    }

    const { data: cloudSupport } = await supabase
      .from("mme_support_tickets")
      .select("*")
      .order("created_at", { ascending: false });

    if (cloudSupport) {
      const mappedSupport = cloudSupport.map((row) => ({
        id: row.id,
        userId: row.user_id,
        fullName: row.full_name,
        mobile: row.mobile,
        email: row.email,
        bookingRef: row.booking_ref || "",
        category: row.category,
        subject: row.subject,
        status: row.status,
        refundAmount: Number(row.refund_amount || 0),
        messages: row.messages || [],
        resolutionNote: row.resolution_note || ""
      }));
      setSupportTickets(mappedSupport);

      setTicketsByUser((prev) => {
        const next = { ...prev };
        mappedSupport.forEach((st) => {
          if (!st.bookingRef || !next[st.userId]) return;
          next[st.userId] = next[st.userId].map((t) => {
            if (t.ticketNumber !== st.bookingRef) return t;
            const existing = t.complaints || [];
            const idx = existing.findIndex((c) => c.id === st.id);
            const mergedItem = {
              id: st.id,
              ticketNumber: st.bookingRef,
              subject: st.subject,
              status: st.status,
              refundAmount: st.refundAmount,
              resolutionNote: st.resolutionNote,
              messages: st.messages
            };
            const updatedComplaints =
              idx >= 0
                ? existing.map((c, i) => (i === idx ? mergedItem : c))
                : [mergedItem, ...existing];
            return { ...t, complaints: updatedComplaints };
          });
        });
        return next;
      });
    }
  };

  useEffect(() => {
    fetchCloudData();
  }, []);

  const recordActivity = async (entry) => {
    const newEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toLocaleString("en-IN"),
      ...entry
    };
    setActivityLog((prev) => [newEntry, ...prev]);

    if (supabase) {
      await supabase.from("mme_activity_log").insert({
        id: newEntry.id,
        type: newEntry.type,
        user_id: newEntry.userId || null,
        full_name: newEntry.fullName || null,
        mobile: newEntry.mobile || null,
        email: newEntry.email || null,
        summary: newEntry.summary,
        amount: newEntry.amount || 0,
        timestamp: newEntry.timestamp,
        details: newEntry
      });
    }
  };

  const events = [...customEvents, ...INITIAL_EVENTS];

  const currentUser =
    users.find((u) => u.userId === currentUserId) || null;

  const customerUsersCount = users.filter((u) => u.userId !== "admin").length;

  const currentWallet = currentUser
    ? walletsByUser[currentUser.userId] || { balance: 0, transactions: [] }
    : { balance: 0, transactions: [] };

  const currentTickets = currentUser
    ? (ticketsByUser[currentUser.userId] || []).map((t) => {
        const linkedComplaints = supportTickets.filter(
          (st) => st.userId === currentUser.userId && st.bookingRef === t.ticketNumber
        );
        return {
          ...t,
          complaints: linkedComplaints.length > 0 ? linkedComplaints : t.complaints || []
        };
      })
    : [];

  const currentFoodOrders = currentUser
    ? foodOrdersByUser[currentUser.userId] || []
    : [];

  const currentCabBookings = currentUser
    ? cabBookingsByUser[currentUser.userId] || []
    : [];

  const updateWallet = (userId, delta, note) => {
    setWalletsByUser((prev) => {
      const existing = prev[userId] || { balance: 0, transactions: [] };
      const tx = {
        id: Date.now(),
        type: delta >= 0 ? "credit" : "debit",
        amount: Math.abs(delta),
        note,
        date: new Date().toLocaleString("en-IN")
      };
      return {
        ...prev,
        [userId]: {
          balance: existing.balance + delta,
          transactions: [tx, ...existing.transactions]
        }
      };
    });
  };

  const handleCreateSupportTicket = async ({
    category = "TICKET_ISSUE",
    bookingRef = "",
    subject,
    initialMessage
  }) => {
    if (!currentUser || !subject?.trim() || !initialMessage?.trim()) return;
    const nowTime = new Date().toLocaleString("en-IN");
    const newTicket = {
      id: `SUP-${Date.now().toString().slice(-6)}`,
      userId: currentUser.userId,
      fullName: currentUser.fullName,
      mobile: currentUser.mobile,
      email: currentUser.email,
      bookingRef: bookingRef || "",
      category,
      subject: subject.trim(),
      status: "OPEN",
      refundAmount: 0,
      resolutionNote: "",
      messages: [
        {
          sender: "user",
          text: initialMessage.trim(),
          time: nowTime
        }
      ]
    };

    setSupportTickets((prev) => [newTicket, ...prev]);

    if (bookingRef) {
      setTicketsByUser((prev) => ({
        ...prev,
        [currentUser.userId]: (prev[currentUser.userId] || []).map((t) =>
          t.ticketNumber === bookingRef
            ? { ...t, complaints: [newTicket, ...(t.complaints || [])] }
            : t
        )
      }));
    }

    if (supabase) {
      await supabase.from("mme_support_tickets").insert({
        id: newTicket.id,
        user_id: newTicket.userId,
        full_name: newTicket.fullName,
        mobile: newTicket.mobile,
        email: newTicket.email,
        booking_ref: newTicket.bookingRef,
        category: newTicket.category,
        subject: newTicket.subject,
        status: newTicket.status,
        messages: newTicket.messages,
        resolution_note: ""
      });
    }

    recordActivity({
      type: "SUPPORT_TICKET_RAISED",
      supportId: newTicket.id,
      ticketNumber: bookingRef || "",
      category,
      subject: subject.trim(),
      complaintMessage: initialMessage.trim(),
      userId: currentUser.userId,
      fullName: currentUser.fullName,
      mobile: currentUser.mobile,
      email: currentUser.email,
      summary: `Support complaint ${newTicket.id}${bookingRef ? ` on ticket ${bookingRef}` : ""} ("${subject.trim()}") raised by ${currentUser.fullName} (@${currentUser.userId}).`
    });
  };

  const handleFileTicketComplaint = (ticketNumber, { category, subject, message }) =>
    handleCreateSupportTicket({
      category: category || "TICKET_ISSUE",
      bookingRef: ticketNumber,
      subject,
      initialMessage: message
    });

  const handleReplySupportTicket = async (ticketId, sender, text) => {
    const target = supportTickets.find((t) => t.id === ticketId);
    if (!target) return;

    const updatedMessages = [
      ...(target.messages || []),
      {
        sender,
        text,
        time: new Date().toLocaleString("en-IN")
      }
    ];
    const nextStatus =
      target.status === "RESOLVED"
        ? "RESOLVED"
        : sender === "admin"
        ? "IN_PROGRESS"
        : "OPEN";

    setSupportTickets((prev) =>
      prev.map((t) =>
        t.id === ticketId
          ? { ...t, status: nextStatus, messages: updatedMessages }
          : t
      )
    );

    if (target.bookingRef && target.userId) {
      setTicketsByUser((prev) => ({
        ...prev,
        [target.userId]: (prev[target.userId] || []).map((t) =>
          t.ticketNumber === target.bookingRef
            ? {
                ...t,
                complaints: (t.complaints || []).map((c) =>
                  c.id === ticketId
                    ? { ...c, status: nextStatus, messages: updatedMessages }
                    : c
                )
              }
            : t
        )
      }));
    }

    if (supabase) {
      await supabase
        .from("mme_support_tickets")
        .update({
          status: nextStatus,
          messages: updatedMessages,
          updated_at: new Date().toISOString()
        })
        .eq("id", ticketId);
    }
  };

  const handleRectifySupportTicket = async (
    ticketId,
    compensationAmount,
    resolutionNote
  ) => {
    const target = supportTickets.find((t) => t.id === ticketId);
    if (!target) return;

    const refundVal = Number(compensationAmount || 0);
    const fullResolution =
      refundVal > 0
        ? `${resolutionNote} (Issue resolved and refund credited with amount of ₹${refundVal})`
        : `${resolutionNote} (Issue resolved and refund credited with amount of ₹0)`;

    const updatedMessages = [
      ...(target.messages || []),
      {
        sender: "admin",
        text: `Issue Rectified & Resolved: ${fullResolution}`,
        time: new Date().toLocaleString("en-IN")
      }
    ];

    if (refundVal > 0) {
      updateWallet(
        target.userId,
        refundVal,
        `Admin Refund / Compensation (${ticketId} • ${target.bookingRef || "Ticket"})`
      );
    }

    setSupportTickets((prev) =>
      prev.map((t) =>
        t.id === ticketId
          ? {
              ...t,
              status: "RESOLVED",
              refundAmount: refundVal,
              resolutionNote: fullResolution,
              messages: updatedMessages
            }
          : t
      )
    );

    if (target.bookingRef && target.userId) {
      setTicketsByUser((prev) => ({
        ...prev,
        [target.userId]: (prev[target.userId] || []).map((t) =>
          t.ticketNumber === target.bookingRef
            ? {
                ...t,
                adminResolved: true,
                adminRefundAmount: refundVal,
                complaints: (t.complaints || []).map((c) =>
                  c.id === ticketId
                    ? {
                        ...c,
                        status: "RESOLVED",
                        refundAmount: refundVal,
                        resolutionNote: fullResolution,
                        messages: updatedMessages
                      }
                    : c
                )
              }
            : t
        )
      }));
    }

    if (supabase) {
      await supabase
        .from("mme_support_tickets")
        .update({
          status: "RESOLVED",
          resolution_note: fullResolution,
          messages: updatedMessages,
          updated_at: new Date().toISOString()
        })
        .eq("id", ticketId);
    }

    recordActivity({
      type: "ISSUE_RECTIFIED",
      supportId: ticketId,
      ticketNumber: target.bookingRef || "",
      subject: target.subject,
      complaintMessage: target.messages?.[0]?.text || "",
      resolutionNote: fullResolution,
      userId: target.userId,
      fullName: target.fullName,
      mobile: target.mobile,
      email: target.email,
      amount: refundVal,
      summary: `Admin resolved complaint ${ticketId} on ticket ${target.bookingRef || "N/A"} for ${target.fullName} (@${target.userId}): ${fullResolution}`
    });
  };

  const handleRegisterUser = async (newUser) => {
    const nextCount = customerUsersCount + 1;
    setUsers((prev) => [...prev, newUser]);

    if (supabase) {
      await supabase.from("mme_users").upsert({
        user_id: newUser.userId,
        full_name: newUser.fullName,
        mobile: newUser.mobile,
        email: newUser.email,
        dob: newUser.dob,
        password: newUser.password
      });
    }

    recordActivity({
      type: "USER_REGISTERED",
      userId: newUser.userId,
      fullName: newUser.fullName,
      mobile: newUser.mobile,
      email: newUser.email,
      dob: newUser.dob,
      totalRegisteredUsers: nextCount,
      summary: `New user "${newUser.fullName}" (@${newUser.userId}) registered with mobile ${newUser.mobile} & email ${newUser.email}. Total users: ${nextCount}.`
    });
  };

  const handleResetPassword = async (userId, newPassword) => {
    setUsers((prev) =>
      prev.map((u) =>
        u.userId === userId ? { ...u, password: newPassword } : u
      )
    );

    if (supabase) {
      await supabase
        .from("mme_users")
        .update({ password: newPassword })
        .eq("user_id", userId);
    }
  };

  const handleLoginSuccess = (user) => {
    setCurrentUserId(user.userId);
    setIsGuest(false);
    fetchCloudData();
  };

  const handleLogout = () => {
    setCurrentUserId(null);
    setIsGuest(false);
    setIsSupportOpen(false);
  };

  const handleUpdateProfile = async (updatedFields) => {
    if (!currentUser) return;
    setUsers((prev) =>
      prev.map((u) =>
        u.userId === currentUser.userId ? { ...u, ...updatedFields } : u
      )
    );

    if (supabase) {
      await supabase
        .from("mme_users")
        .update({
          full_name: updatedFields.fullName ?? currentUser.fullName,
          mobile: updatedFields.mobile ?? currentUser.mobile,
          email: updatedFields.email ?? currentUser.email,
          dob: updatedFields.dob ?? currentUser.dob
        })
        .eq("user_id", currentUser.userId);
    }
  };

  const handleDepositWallet = (amount, gateway, ref) => {
    if (!currentUser) return;
    updateWallet(
      currentUser.userId,
      amount,
      `Deposit via ${gateway}${ref ? ` (${ref})` : ""}`
    );
  };

  const handleCompleteBooking = (ticket, paidViaWallet) => {
    if (!currentUser) return;
    const baseFare = Number(ticket.baseFare || 0);
    const tax = Number(ticket.tax || 0);
    const processingCharges = Number(ticket.processingCharges || 0);
    const total = baseFare + tax + processingCharges;
    const grandTotal = Number(ticket.grandTotal || total);
    const normalizedTicket = {
      ...ticket,
      baseFare,
      tax,
      processingCharges,
      total,
      grandTotal,
      complaints: ticket.complaints || []
    };

    setTicketsByUser((prev) => ({
      ...prev,
      [currentUser.userId]: [normalizedTicket, ...(prev[currentUser.userId] || [])]
    }));
    if (paidViaWallet) {
      updateWallet(
        currentUser.userId,
        -grandTotal,
        `Ticket Booking: ${ticket.eventTitle} (${ticket.ticketNumber})`
      );
    }
    const attendeePhones = (ticket.attendees || [])
      .map((a) => `${a.name} (${a.phone})`)
      .join(", ");
    recordActivity({
      type: "EVENT_BOOKED",
      userId: currentUser.userId,
      fullName: currentUser.fullName,
      mobile: currentUser.mobile,
      email: currentUser.email,
      ticketNumber: ticket.ticketNumber,
      bookingId: ticket.bookingId,
      eventTitle: ticket.eventTitle,
      venue: `${ticket.venue}, ${ticket.city}`,
      dateTime: `${ticket.date} at ${ticket.time}`,
      seats: (ticket.seatNumbers || []).join(", "),
      paymentMethod: ticket.paymentMethod,
      baseFare,
      tax,
      processingCharges,
      total,
      grandTotal,
      amount: grandTotal,
      attendees: attendeePhones,
      summary: `Ticket ${ticket.ticketNumber} booked for "${ticket.eventTitle}" by ${currentUser.fullName} (@${currentUser.userId}, Mobile: ${currentUser.mobile}, Email: ${currentUser.email}). Attendees: ${attendeePhones}. Seats: ${(ticket.seatNumbers || []).join(", ")}. Base: ₹${baseFare}, Tax: ₹${tax}, Service Charges: ₹${processingCharges}, Total: ₹${total}, Grand Total: ₹${grandTotal} (${ticket.paymentMethod}).`
    });
  };

  const handleCancelTicket = (ticketNumber, refundPercent, refundAmount) => {
    if (!currentUser) return;
    const targetTicket = (ticketsByUser[currentUser.userId] || []).find(
      (t) => t.ticketNumber === ticketNumber
    );
    const alreadyResolvedByAdmin =
      Boolean(targetTicket?.adminResolved) ||
      (targetTicket?.complaints || []).some((c) => c.status === "RESOLVED") ||
      supportTickets.some(
        (st) => st.bookingRef === ticketNumber && st.status === "RESOLVED"
      );

    if (!targetTicket || targetTicket.cancelled || alreadyResolvedByAdmin) {
      return;
    }

    setTicketsByUser((prev) => ({
      ...prev,
      [currentUser.userId]: (prev[currentUser.userId] || []).map((t) =>
        t.ticketNumber === ticketNumber
          ? { ...t, cancelled: true, refundPercent, refundAmount }
          : t
      )
    }));
    if (refundAmount > 0) {
      updateWallet(
        currentUser.userId,
        refundAmount,
        `Cancellation Refund (${refundPercent}%) — ${ticketNumber}`
      );
    }
  };

  const handleBookCab = (tripRecord, paidViaWallet) => {
    if (!currentUser) return;
    const baseFare = Number(tripRecord.baseFare || 0);
    const processingCharges = Number(tripRecord.processingCharges || 0);
    const tax = Number(tripRecord.tax || 0);
    const total = baseFare + processingCharges + tax;
    const grandTotal = Number(tripRecord.totalFare || total);

    setCabBookingsByUser((prev) => ({
      ...prev,
      [currentUser.userId]: [tripRecord, ...(prev[currentUser.userId] || [])]
    }));
    if (paidViaWallet) {
      updateWallet(
        currentUser.userId,
        -grandTotal,
        `Cab Booking: ${tripRecord.vehicleType} (${tripRecord.tripId})`
      );
    }
    recordActivity({
      type: "CAB_BOOKED",
      userId: currentUser.userId,
      fullName: currentUser.fullName,
      mobile: currentUser.mobile,
      email: currentUser.email,
      tripId: tripRecord.tripId,
      vehicleType: tripRecord.vehicleType,
      vehicleClass: tripRecord.vehicleClass,
      pickupLocation: tripRecord.pickupLocation,
      dropLocation: tripRecord.dropLocation,
      tripDate: tripRecord.tripDate,
      tripTime: tripRecord.tripTime,
      paymentMethod: tripRecord.paymentMethod,
      baseFare,
      tax,
      processingCharges,
      total,
      grandTotal,
      amount: grandTotal,
      summary: `Cab ${tripRecord.tripId} (${tripRecord.vehicleType} - ${tripRecord.vehicleClass}) booked by ${currentUser.fullName} (@${currentUser.userId}, Mobile: ${currentUser.mobile}, Email: ${currentUser.email}) from ${tripRecord.pickupLocation} to ${tripRecord.dropLocation} on ${tripRecord.tripDate} at ${tripRecord.tripTime}. Base: ₹${baseFare}, Tax: ₹${tax}, Service Charges: ₹${processingCharges}, Total: ₹${total}, Grand Total: ₹${grandTotal} (${tripRecord.paymentMethod}).`
    });
  };

  const handleCancelCab = (tripId) => {
    if (!currentUser) return;
    const list = cabBookingsByUser[currentUser.userId] || [];
    const target = list.find((c) => c.tripId === tripId);
    if (!target || target.cancelled) return;

    setCabBookingsByUser((prev) => ({
      ...prev,
      [currentUser.userId]: (prev[currentUser.userId] || []).map((c) =>
        c.tripId === tripId ? { ...c, cancelled: true } : c
      )
    }));

    if (target.paymentMethod === "Make My Event Wallet") {
      updateWallet(
        currentUser.userId,
        target.totalFare,
        `Cab Cancellation Refund — ${tripId}`
      );
    }
  };

  const handleCompleteFoodOrder = (order, paidViaWallet) => {
    if (!currentUser) return;
    const baseFare = Number(order.subtotal || 0);
    const tax = Number(order.gst || 0);
    const processingCharges = Number(order.processingCharges || 0);
    const total = baseFare + tax + processingCharges;
    const grandTotal = Number(order.grandTotal || total);

    setFoodOrdersByUser((prev) => ({
      ...prev,
      [currentUser.userId]: [order, ...(prev[currentUser.userId] || [])]
    }));
    if (paidViaWallet) {
      updateWallet(
        currentUser.userId,
        -grandTotal,
        `Venue Food Order (${order.billId})`
      );
    }
    const orderedItems = (order.items || [])
      .map((i) => `${i.name} x${i.qty} (₹${i.lineTotal})`)
      .join(", ");
    recordActivity({
      type: "FOOD_ORDERED",
      userId: currentUser.userId,
      fullName: currentUser.fullName,
      mobile: currentUser.mobile,
      email: currentUser.email,
      billId: order.billId,
      ticketNumber: order.ticketNumber,
      eventTitle: order.eventTitle,
      items: orderedItems,
      paymentMethod: order.paymentMethod,
      baseFare,
      tax,
      processingCharges,
      total,
      grandTotal,
      amount: grandTotal,
      summary: `Food bill ${order.billId} (Ticket ${order.ticketNumber}) ordered by ${currentUser.fullName} (@${currentUser.userId}, Mobile: ${currentUser.mobile}, Email: ${currentUser.email}) for "${order.eventTitle}". Items: ${orderedItems || "N/A"}. Base: ₹${baseFare}, Tax: ₹${tax}, Service Charges: ₹${processingCharges}, Total: ₹${total}, Grand Total: ₹${grandTotal} (${order.paymentMethod}).`
    });
  };

  const handleCreateEvent = (event) => {
    const creator = currentUser || {
      userId: "guest",
      fullName: "Guest User",
      mobile: "—",
      email: "—"
    };
    const enrichedEvent = {
      ...event,
      createdByUserId: creator.userId,
      createdByName: creator.fullName,
      createdByMobile: creator.mobile,
      createdByEmail: creator.email,
      createdAt: new Date().toLocaleString("en-IN")
    };

    setCustomEvents((prev) => [enrichedEvent, ...prev]);

    recordActivity({
      type: "EVENT_CREATED",
      eventId: enrichedEvent.id,
      userId: creator.userId,
      fullName: creator.fullName,
      mobile: creator.mobile,
      email: creator.email,
      eventTitle: enrichedEvent.title,
      category: enrichedEvent.category,
      city: enrichedEvent.city,
      venue: `${enrichedEvent.venue}, ${enrichedEvent.city}`,
      date: enrichedEvent.date,
      time: enrichedEvent.time || "18:00",
      dateTime: `${enrichedEvent.date} at ${enrichedEvent.time || "18:00"}`,
      price: enrichedEvent.price,
      offerText: enrichedEvent.offerText || "",
      summary: `Event "${enrichedEvent.title}" (${enrichedEvent.category}) created by ${creator.fullName} (@${creator.userId}, Mobile: ${creator.mobile}, Email: ${creator.email}) at ${enrichedEvent.venue}, ${enrichedEvent.city} on ${enrichedEvent.date} at ${enrichedEvent.time || "18:00"} for ₹${enrichedEvent.price}.`
    });
  };

  const handleCancelCreatedEvent = (eventId) => {
    const target = customEvents.find((ev) => String(ev.id) === String(eventId));
    if (!target || target.cancelled) return;

    setCustomEvents((prev) =>
      prev.map((ev) =>
        String(ev.id) === String(eventId)
          ? { ...ev, cancelled: true, status: "cancelled" }
          : ev
      )
    );

    recordActivity({
      type: "EVENT_CANCELLED",
      eventId: target.id,
      userId: target.createdByUserId || currentUser?.userId || "user",
      fullName: target.createdByName || currentUser?.fullName || "User",
      mobile: target.createdByMobile || currentUser?.mobile || "—",
      email: target.createdByEmail || currentUser?.email || "—",
      eventTitle: target.title,
      category: target.category,
      venue: `${target.venue}, ${target.city}`,
      dateTime: `${target.date} at ${target.time || "18:00"}`,
      summary: `Created event "${target.title}" (${target.id}) marked as CANCELLED by ${
        target.createdByName || currentUser?.fullName || "User"
      } (@${target.createdByUserId || currentUser?.userId || "user"}).`
    });
  };

  const handleDeleteAccount = async () => {
    if (!currentUser || currentUser.userId === "admin") return;
    const targetId = currentUser.userId;

    if (supabase) {
      await supabase.from("mme_users").delete().eq("user_id", targetId);
    }

    setUsers((prev) => prev.filter((u) => u.userId !== targetId));
    setTicketsByUser((prev) => {
      const next = { ...prev };
      delete next[targetId];
      return next;
    });
    setFoodOrdersByUser((prev) => {
      const next = { ...prev };
      delete next[targetId];
      return next;
    });
    setCabBookingsByUser((prev) => {
      const next = { ...prev };
      delete next[targetId];
      return next;
    });
    setWalletsByUser((prev) => {
      const next = { ...prev };
      delete next[targetId];
      return next;
    });
    setCurrentUserId(null);
    setIsGuest(false);
  };

  if (!currentUser && !isGuest) {
    return (
      <AuthPage
        users={users}
        totalUsersCount={customerUsersCount}
        activityLog={activityLog}
        onLoginSuccess={handleLoginSuccess}
        onRegisterUser={handleRegisterUser}
        onResetPassword={handleResetPassword}
        onViewEventsAsGuest={() => setIsGuest(true)}
      />
    );
  }

  if (currentUser && currentUser.userId === "admin") {
    return (
      <AdminDashboard
        users={users}
        activityLog={activityLog}
        supportTickets={supportTickets}
        onReplySupportTicket={handleReplySupportTicket}
        onRectifySupportTicket={handleRectifySupportTicket}
        onRefresh={fetchCloudData}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <>
      <Dashboard
        currentUser={currentUser}
        events={events}
        tickets={currentTickets}
        foodOrders={currentFoodOrders}
        cabBookings={currentCabBookings}
        walletBalance={currentWallet.balance}
        walletTransactions={currentWallet.transactions}
        totalUsersCount={customerUsersCount}
        activityLog={activityLog}
        supportTickets={supportTickets}
        onCreateSupportTicket={handleCreateSupportTicket}
        onFileTicketComplaint={handleFileTicketComplaint}
        onReplySupportTicket={handleReplySupportTicket}
        onOpenSupportModal={() => {
          fetchCloudData();
          setIsSupportOpen(true);
        }}
        onCompleteBooking={handleCompleteBooking}
        onCancelTicket={handleCancelTicket}
        onBookCab={handleBookCab}
        onCancelCab={handleCancelCab}
        onDepositWallet={handleDepositWallet}
        onUpdateProfile={handleUpdateProfile}
        onCompleteFoodOrder={handleCompleteFoodOrder}
        onCreateEvent={handleCreateEvent}
        onCancelCreatedEvent={handleCancelCreatedEvent}
        onDeleteAccount={handleDeleteAccount}
        onLogout={handleLogout}
      />

      {currentUser && (
        <SupportModal
          isOpen={isSupportOpen}
          onClose={() => setIsSupportOpen(false)}
          currentUser={currentUser}
          tickets={currentTickets}
          cabBookings={currentCabBookings}
          foodOrders={currentFoodOrders}
          supportTickets={supportTickets}
          onCreateSupportTicket={handleCreateSupportTicket}
          onReplySupportTicket={handleReplySupportTicket}
        />
      )}
    </>
  );
}