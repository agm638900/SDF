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

const SESSION_STORAGE_KEY = "mme_session_user_id_v1";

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

const parseEventDateTimeSafe = (dateStr, timeStr = "18:00") => {
  if (!dateStr) return new Date(0);
  const [y, m, d] = String(dateStr).split("-").map(Number);
  const [hh, mm] = String(timeStr || "18:00").split(":").map(Number);
  return new Date(y, (m || 1) - 1, d || 1, hh || 18, mm || 0, 0, 0);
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
  customEvents,
  activityLog,
  supportTickets,
  payoutsByEventId,
  getEventCollectionStats,
  onAdminCreateEvent,
  onTransferCreatorPayout,
  onReplySupportTicket,
  onRectifySupportTicket,
  onRefresh,
  onLogout
}) {
  const [showCompletedPayouts, setShowCompletedPayouts] = useState(false);
  const [filterType, setFilterType] = useState("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedLogId, setExpandedLogId] = useState(null);
  const [showSolvedComplaints, setShowSolvedComplaints] = useState(false);
  const [showAdminCreateForm, setShowAdminCreateForm] = useState(false);
  const [adminEventStatus, setAdminEventStatus] = useState("");
  const [adminEventForm, setAdminEventForm] = useState({
    title: "",
    category: "Music & Concerts",
    city: "Bengaluru",
    venue: "",
    date: "",
    time: "19:00",
    price: "",
    offerText: "",
    image: ""
  });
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
    (t) => t.status === "RESOLVED" && t.category !== "EVENT_PAYOUT"
  );
  const settledCreatorComplaints = supportTickets.filter(
    (t) => t.status === "RESOLVED" && t.category === "EVENT_PAYOUT"
  );
  const totalRevenue = bookingLogs.reduce(
    (sum, item) => sum + Number(item.amount || 0),
    0
  );

  const occurredBookedCreatorEvents = (customEvents || [])
    .filter(
      (ev) =>
        !ev.cancelled &&
        !ev.isAdminCreated &&
        ev.createdByUserId &&
        ev.createdByUserId !== "admin"
    )
    .filter((ev) => parseEventDateTimeSafe(ev.date, ev.time).getTime() <= Date.now())
    .map((ev) => ({ ...ev, ...getEventCollectionStats(ev) }))
    .filter((ev) => ev.bookingCount > 0 && ev.totalCollected > 0);

  const notTransferredEvents = occurredBookedCreatorEvents.filter(
    (ev) => !payoutsByEventId[ev.id]
  );
  const transferredEvents = occurredBookedCreatorEvents.filter((ev) =>
    Boolean(payoutsByEventId[ev.id])
  );
  const completedPayoutsTotalCount =
    transferredEvents.length + settledCreatorComplaints.length;

  const handleAdminImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setAdminEventForm((prev) => ({
        ...prev,
        image: String(reader.result || "")
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitAdminEvent = async (e) => {
    e.preventDefault();
    if (
      !adminEventForm.title.trim() ||
      !adminEventForm.city.trim() ||
      !adminEventForm.venue.trim() ||
      !adminEventForm.date
    ) {
      return;
    }
    await onAdminCreateEvent(adminEventForm);
    setAdminEventStatus(`Event "${adminEventForm.title.trim()}" published to portal.`);
    setAdminEventForm({
      title: "",
      category: "Music & Concerts",
      city: "Bengaluru",
      venue: "",
      date: "",
      time: "19:00",
      price: "",
      offerText: "",
      image: ""
    });
    setShowAdminCreateForm(false);
  };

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
      style={{
        background: "#0f172a",
        padding: "14px",
        borderRadius: "10px",
        border: "1px solid #334155"
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "8px",
          marginBottom: "6px"
        }}
      >
        <div>
          <strong style={{ fontSize: "1rem" }}>{st.subject}</strong>{" "}
          <span style={{ color: "#38bdf8", fontSize: "0.85rem" }}>
            - {st.fullName} (@{st.userId}, {st.mobile})
          </span>
          {st.bookingRef && (
            <span
              style={{
                color: "#facc15",
                fontSize: "0.82rem",
                marginLeft: "8px",
                fontWeight: 700
              }}
            >
              [{st.category === "EVENT_PAYOUT" ? "Event" : "Ticket"}: {st.bookingRef}]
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
        <div
          style={{
            background: "#052e16",
            border: "1px solid #16a34a",
            padding: "8px",
            borderRadius: "6px",
            fontSize: "0.85rem",
            marginBottom: "8px",
            color: "#bbf7d0"
          }}
        >
          Rectified: {st.resolutionNote}
          {Number(st.refundAmount || 0) > 0
            ? ` (Credited to Wallet: ₹${Number(st.refundAmount)})`
            : ""}
        </div>
      )}

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "6px",
          marginBottom: "10px"
        }}
      >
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
          <div
            style={{
              display: "flex",
              gap: "8px",
              marginBottom: "10px",
              flexWrap: "wrap"
            }}
          >
            <input
              type="text"
              placeholder="Write message to user..."
              value={adminReplyById[st.id] || ""}
              onChange={(e) =>
                setAdminReplyById((prev) => ({ ...prev, [st.id]: e.target.value }))
              }
              style={{
                flex: 1,
                minWidth: "220px",
                padding: "8px 10px",
                borderRadius: "8px",
                border: "1px solid #475569",
                background: "#1e293b",
                color: "#f8fafc"
              }}
            />
            <button
              type="button"
              onClick={() => {
                const txt = (adminReplyById[st.id] || "").trim();
                if (!txt) return;
                onReplySupportTicket(st.id, "admin", txt);
                setAdminReplyById((prev) => ({ ...prev, [st.id]: "" }));
              }}
              style={{
                padding: "8px 14px",
                borderRadius: "8px",
                border: "none",
                background: "#2563eb",
                color: "#fff",
                cursor: "pointer",
                fontWeight: 600
              }}
            >
              Send Reply
            </button>
          </div>

          <div
            style={{
              display: "flex",
              gap: "8px",
              flexWrap: "wrap",
              borderTop: "1px solid #1e293b",
              paddingTop: "10px"
            }}
          >
            {st.category === "EVENT_PAYOUT" && (
              <button
                type="button"
                onClick={() => {
                  const customMsg =
                    (resNoteById[st.id] || "").trim() ||
                    "There is no booking from Make My Event website";
                  onRectifySupportTicket(st.id, 0, customMsg);
                }}
                style={{
                  padding: "7px 14px",
                  borderRadius: "8px",
                  border: "none",
                  background: "#0284c7",
                  color: "#fff",
                  cursor: "pointer",
                  fontWeight: 600
                }}
              >
                Mark Due Transfer Completed
              </button>
            )}
            <input
              type="number"
              min="0"
              placeholder="Wallet Refund/Credit ₹"
              value={compAmountById[st.id] || ""}
              onChange={(e) =>
                setCompAmountById((prev) => ({ ...prev, [st.id]: e.target.value }))
              }
              style={{
                width: "170px",
                padding: "7px 10px",
                borderRadius: "8px",
                border: "1px solid #475569",
                background: "#1e293b",
                color: "#f8fafc"
              }}
            />
            <input
              type="text"
              placeholder={
                st.category === "EVENT_PAYOUT"
                  ? "Message (e.g. There is no booking from Make My Event website)"
                  : "Rectification note (e.g. Refunded ₹1629 to wallet)"
              }
              value={resNoteById[st.id] || ""}
              onChange={(e) =>
                setResNoteById((prev) => ({ ...prev, [st.id]: e.target.value }))
              }
              style={{
                flex: 1,
                minWidth: "220px",
                padding: "7px 10px",
                borderRadius: "8px",
                border: "1px solid #475569",
                background: "#1e293b",
                color: "#f8fafc"
              }}
            />
            <button
              type="button"
              onClick={() => {
                const credit = Number(compAmountById[st.id] || 0);
                const note =
                  (resNoteById[st.id] || "").trim() ||
                  (st.category === "EVENT_PAYOUT"
                    ? "There is no booking from Make My Event website"
                    : "Ticket issue verified and rectified by Admin.");
                onRectifySupportTicket(st.id, credit, note);
              }}
              style={{
                padding: "7px 14px",
                borderRadius: "8px",
                border: "none",
                background: "#16a34a",
                color: "#fff",
                cursor: "pointer",
                fontWeight: 600
              }}
            >
              Rectify &amp; Mark Resolved
            </button>
          </div>
        </>
      )}
    </div>
  );

  const inputStyle = {
    padding: "9px 11px",
    borderRadius: "8px",
    border: "1px solid #475569",
    background: "#0f172a",
    color: "#f8fafc",
    width: "100%",
    boxSizing: "border-box"
  };

  return (
    <div style={{ maxWidth: "1100px", margin: "0 auto", padding: "24px 16px", color: "#f8fafc" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "24px",
          borderBottom: "1px solid #334155",
          paddingBottom: "16px"
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: "1.6rem" }}>Make My Event — Admin Control Panel</h1>
          <p style={{ margin: "4px 0 0", color: "#94a3b8", fontSize: "0.9rem" }}>
            Live registered users: {liveUsersCount} • Unsolved complaints: {unsolvedComplaints.length} • Solved &amp; refunded complaints: {solvedComplaints.length}
          </p>
        </div>
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => setShowAdminCreateForm((prev) => !prev)}
            style={{
              padding: "8px 16px",
              borderRadius: "8px",
              border: "1px solid #f97316",
              background: showAdminCreateForm ? "#c2410c" : "#ea580c",
              color: "#fff",
              cursor: "pointer",
              fontWeight: 600
            }}
          >
            {showAdminCreateForm ? "Close Event Upload" : "+ Upload New Event"}
          </button>
          <button
            type="button"
            onClick={() => setShowSolvedComplaints((prev) => !prev)}
            style={{
              padding: "8px 16px",
              borderRadius: "8px",
              border: "1px solid #16a34a",
              background: showSolvedComplaints ? "#166534" : "#14532d",
              color: "#fff",
              cursor: "pointer",
              fontWeight: 600
            }}
          >
            {showSolvedComplaints
              ? `Hide Solved & Refunded (${solvedComplaints.length})`
              : `Solved & Refunded Complaints (${solvedComplaints.length})`}
          </button>
          <button
            type="button"
            onClick={onRefresh}
            style={{
              padding: "8px 16px",
              borderRadius: "8px",
              border: "1px solid #3b82f6",
              background: "#1e3a8a",
              color: "#fff",
              cursor: "pointer",
              fontWeight: 600
            }}
          >
            Refresh Cloud Data
          </button>
          <button
            type="button"
            onClick={onLogout}
            style={{
              padding: "8px 16px",
              borderRadius: "8px",
              border: "1px solid #ef4444",
              background: "#7f1d1d",
              color: "#fff",
              cursor: "pointer",
              fontWeight: 600
            }}
          >
            Logout Admin
          </button>
        </div>
      </div>

      {adminEventStatus && (
        <div
          style={{
            background: "#052e16",
            border: "1px solid #16a34a",
            color: "#bbf7d0",
            padding: "10px 14px",
            borderRadius: "8px",
            marginBottom: "18px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center"
          }}
        >
          <span>{adminEventStatus}</span>
          <button
            type="button"
            onClick={() => setAdminEventStatus("")}
            style={{
              background: "transparent",
              border: "none",
              color: "#bbf7d0",
              cursor: "pointer",
              fontWeight: 700
            }}
          >
            ✕
          </button>
        </div>
      )}

      {showAdminCreateForm && (
        <div
          style={{
            background: "#1e293b",
            padding: "20px",
            borderRadius: "12px",
            border: "1px solid #f97316",
            marginBottom: "28px"
          }}
        >
          <h2 style={{ marginTop: 0, fontSize: "1.2rem", color: "#fb923c" }}>
            Upload / Create New Event (Admin)
          </h2>
          <form onSubmit={handleSubmitAdminEvent} style={{ display: "grid", gap: "12px" }}>
            <input
              type="text"
              placeholder="Event Title *"
              value={adminEventForm.title}
              onChange={(e) =>
                setAdminEventForm((prev) => ({ ...prev, title: e.target.value }))
              }
              required
              style={inputStyle}
            />
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "10px" }}>
              <select
                value={adminEventForm.category}
                onChange={(e) =>
                  setAdminEventForm((prev) => ({ ...prev, category: e.target.value }))
                }
                style={inputStyle}
              >
                <option value="Music & Concerts">Music &amp; Concerts</option>
                <option value="Comedy Shows">Comedy Shows</option>
                <option value="Sports">Sports</option>
                <option value="Tech, Workshops & Education">Tech, Workshops &amp; Education</option>
                <option value="Arts, Theatre & Culture">Arts, Theatre &amp; Culture</option>
                <option value="Food & Nightlife">Food &amp; Nightlife</option>
              </select>
              <input
                type="text"
                placeholder="City (e.g., Bengaluru) *"
                value={adminEventForm.city}
                onChange={(e) =>
                  setAdminEventForm((prev) => ({ ...prev, city: e.target.value }))
                }
                required
                style={inputStyle}
              />
            </div>
            <input
              type="text"
              placeholder="Venue / Place *"
              value={adminEventForm.venue}
              onChange={(e) =>
                setAdminEventForm((prev) => ({ ...prev, venue: e.target.value }))
              }
              required
              style={inputStyle}
            />
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "10px" }}>
              <input
                type="date"
                value={adminEventForm.date}
                onChange={(e) =>
                  setAdminEventForm((prev) => ({ ...prev, date: e.target.value }))
                }
                required
                style={inputStyle}
              />
              <input
                type="time"
                value={adminEventForm.time}
                onChange={(e) =>
                  setAdminEventForm((prev) => ({ ...prev, time: e.target.value }))
                }
                style={inputStyle}
              />
              <input
                type="number"
                min="0"
                placeholder="Ticket Price (₹) *"
                value={adminEventForm.price}
                onChange={(e) =>
                  setAdminEventForm((prev) => ({ ...prev, price: e.target.value }))
                }
                required
                style={inputStyle}
              />
            </div>
            <input
              type="text"
              placeholder="Optional Offer (e.g., 15% OFF or COUPON SAVE200)"
              value={adminEventForm.offerText}
              onChange={(e) =>
                setAdminEventForm((prev) => ({ ...prev, offerText: e.target.value }))
              }
              style={inputStyle}
            />
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "10px" }}>
              <input
                type="url"
                placeholder="Event Poster Image URL (optional)"
                value={adminEventForm.image.startsWith("data:") ? "" : adminEventForm.image}
                onChange={(e) =>
                  setAdminEventForm((prev) => ({ ...prev, image: e.target.value }))
                }
                style={inputStyle}
              />
              <input
                type="file"
                accept="image/*"
                onChange={handleAdminImageUpload}
                style={inputStyle}
              />
            </div>
            <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
              <button
                type="button"
                onClick={() => setShowAdminCreateForm(false)}
                style={{
                  padding: "9px 16px",
                  borderRadius: "8px",
                  border: "1px solid #475569",
                  background: "#0f172a",
                  color: "#f8fafc",
                  cursor: "pointer"
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                style={{
                  padding: "9px 18px",
                  borderRadius: "8px",
                  border: "none",
                  background: "#f97316",
                  color: "#fff",
                  cursor: "pointer",
                  fontWeight: 700
                }}
              >
                Publish Event to Website
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Summary Metrics */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
          gap: "16px",
          marginBottom: "28px"
        }}
      >
        <div style={{ background: "#1e293b", padding: "18px", borderRadius: "12px", border: "1px solid #334155" }}>
          <div style={{ color: "#94a3b8", fontSize: "0.85rem" }}>Live Created User Accounts</div>
          <div style={{ fontSize: "2rem", fontWeight: 700, marginTop: "6px", color: "#38bdf8" }}>
            {liveUsersCount}
          </div>
        </div>
        <div style={{ background: "#1e293b", padding: "18px", borderRadius: "12px", border: "1px solid #334155" }}>
          <div style={{ color: "#94a3b8", fontSize: "0.85rem" }}>Total Bookings &amp; Orders</div>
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

      {/* Event Creator Payouts: Not Yet Transferred + Completed Payouts & Settled Complaints Toggle */}
      <div
        style={{
          background: "#1e293b",
          padding: "20px",
          borderRadius: "12px",
          border: "1px solid #334155",
          marginBottom: "28px"
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "10px",
            marginBottom: "14px"
          }}
        >
          <h2 style={{ margin: 0, fontSize: "1.2rem" }}>
            Event Creator Payouts (87% to Event Creator Wallet • 13% Make My Event Profit)
          </h2>
          <button
            type="button"
            onClick={() => setShowCompletedPayouts((prev) => !prev)}
            style={{
              padding: "7px 14px",
              borderRadius: "8px",
              border: "1px solid #22c55e",
              background: showCompletedPayouts ? "#166534" : "#14532d",
              color: "#fff",
              cursor: "pointer",
              fontWeight: 600,
              fontSize: "0.85rem"
            }}
          >
            {showCompletedPayouts
              ? `Hide Completed Payouts & Settled Complaints (${completedPayoutsTotalCount})`
              : `Completed Payouts & Settled Complaints (${completedPayoutsTotalCount})`}
          </button>
        </div>

        <div>
          <h3 style={{ margin: "0 0 10px", fontSize: "1rem", color: "#f59e0b" }}>
            Not Yet Transferred ({notTransferredEvents.length})
          </h3>
          {notTransferredEvents.length === 0 ? (
            <p style={{ color: "#94a3b8", margin: 0, fontSize: "0.9rem" }}>
              No pending payouts for occurred events booked through Make My Event.
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {notTransferredEvents.map((ev) => (
                <div
                  key={ev.id}
                  style={{
                    background: "#0f172a",
                    padding: "14px",
                    borderRadius: "10px",
                    border: "1px solid #f59e0b",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "12px"
                  }}
                >
                  <div>
                    <strong style={{ fontSize: "1rem" }}>{ev.title}</strong>{" "}
                    <span style={{ color: "#38bdf8", fontSize: "0.85rem" }}>
                      — Creator: {ev.createdByName || ev.createdByUserId} (@{ev.createdByUserId})
                    </span>
                    <div style={{ color: "#94a3b8", fontSize: "0.84rem", marginTop: "4px" }}>
                      Date: {ev.date} {ev.time || "18:00"} • {ev.venue}, {ev.city} • Booked Tickets: {ev.bookingCount}
                    </div>
                    <div style={{ fontSize: "0.88rem", marginTop: "6px", color: "#e2e8f0" }}>
                      Total Collected: <strong>₹{ev.totalCollected}</strong> | Make My Event Profit (13%):{" "}
                      <strong style={{ color: "#c084fc" }}>₹{ev.platformProfit}</strong> | Creator Share (87%):{" "}
                      <strong style={{ color: "#4ade80" }}>₹{ev.creatorPayout}</strong>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onTransferCreatorPayout(ev)}
                    style={{
                      padding: "9px 16px",
                      borderRadius: "8px",
                      border: "none",
                      background: "#16a34a",
                      color: "#fff",
                      cursor: "pointer",
                      fontWeight: 700
                    }}
                  >
                    Transfer ₹{ev.creatorPayout} to Wallet
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {showCompletedPayouts && (
          <div
            style={{
              marginTop: "16px",
              paddingTop: "16px",
              borderTop: "1px solid #334155",
              display: "flex",
              flexDirection: "column",
              gap: "10px"
            }}
          >
            <h3 style={{ margin: 0, fontSize: "1rem", color: "#4ade80" }}>
              Completed Payouts &amp; Settled Creator Complaints ({completedPayoutsTotalCount})
            </h3>
            {completedPayoutsTotalCount === 0 ? (
              <p style={{ color: "#94a3b8", margin: 0, fontSize: "0.9rem" }}>
                No completed creator payouts or settled creator complaints yet.
              </p>
            ) : (
              <>
                {transferredEvents.map((ev) => {
                  const record = payoutsByEventId[ev.id];
                  return (
                    <div
                      key={ev.id}
                      style={{
                        background: "#052e16",
                        padding: "14px",
                        borderRadius: "10px",
                        border: "1px solid #16a34a",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: "12px"
                      }}
                    >
                      <div>
                        <strong style={{ fontSize: "1rem" }}>{ev.title}</strong>{" "}
                        <span style={{ color: "#86efac", fontSize: "0.85rem" }}>
                          — Creator: {record.creatorName || ev.createdByUserId} (@{ev.createdByUserId})
                        </span>
                        <div style={{ color: "#bbf7d0", fontSize: "0.84rem", marginTop: "4px" }}>
                          Date: {ev.date} • Booked Tickets: {record.bookingCount} • Total Collected: ₹{record.totalCollected} | Profit (13%): ₹{record.platformProfit} | Transferred (87%):{" "}
                          <strong>₹{record.creatorPayout}</strong>
                        </div>
                      </div>
                      <span
                        style={{
                          padding: "5px 14px",
                          borderRadius: "999px",
                          fontSize: "0.8rem",
                          fontWeight: 700,
                          background: "#166534",
                          color: "#dcfce7",
                          border: "1px solid #22c55e"
                        }}
                      >
                        Transferred
                      </span>
                    </div>
                  );
                })}
                {settledCreatorComplaints.map((st) => renderComplaintCard(st, true))}
              </>
            )}
          </div>
        )}
      </div>

      {/* Unsolved Complaints Only */}
      <div
        style={{
          background: "#1e293b",
          padding: "20px",
          borderRadius: "12px",
          border: "1px solid #334155",
          marginBottom: "28px"
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "10px",
            marginBottom: "12px"
          }}
        >
          <h2 style={{ margin: 0, fontSize: "1.2rem" }}>
            Unsolved Complaints &amp; Live Chat ({unsolvedComplaints.length})
          </h2>
          <button
            type="button"
            onClick={() => setShowSolvedComplaints((prev) => !prev)}
            style={{
              padding: "7px 14px",
              borderRadius: "8px",
              border: "1px solid #22c55e",
              background: "#14532d",
              color: "#fff",
              cursor: "pointer",
              fontWeight: 600,
              fontSize: "0.85rem"
            }}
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
        <div
          style={{
            background: "#1e293b",
            padding: "20px",
            borderRadius: "12px",
            border: "1px solid #334155",
            marginBottom: "28px"
          }}
        >
          <h2 style={{ marginTop: 0, fontSize: "1.2rem" }}>
            Solved &amp; Refunded Complaints ({solvedComplaints.length})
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
      <div
        style={{
          background: "#1e293b",
          padding: "20px",
          borderRadius: "12px",
          border: "1px solid #334155",
          marginBottom: "28px",
          overflowX: "auto"
        }}
      >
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
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "12px",
            marginBottom: "16px"
          }}
        >
          <h2 style={{ margin: 0, fontSize: "1.2rem" }}>
            All Bookings, Created Events &amp; User Activities ({filteredLogs.length})
          </h2>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <input
              type="text"
              placeholder="Search name, ID, mobile, event..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                padding: "7px 12px",
                borderRadius: "8px",
                border: "1px solid #475569",
                background: "#0f172a",
                color: "#f8fafc"
              }}
            />
            {[
              "ALL",
              "EVENT_CREATED",
              "EVENT_CANCELLED",
              "EVENT_BOOKED",
              "TICKET_CANCELLED",
              "CREATOR_PAYOUT_TRANSFERRED",
              "CAB_BOOKED",
              "FOOD_ORDERED",
              "ISSUE_RECTIFIED",
              "SUPPORT_TICKET_RAISED",
              "USER_REGISTERED"
            ].map((type) => (
              <button
                key={type}
                type="button"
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
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      flexWrap: "wrap",
                      gap: "8px",
                      marginBottom: "6px"
                    }}
                  >
                    <span style={{ fontWeight: 700, color: "#38bdf8", fontSize: "0.82rem" }}>
                      {item.type} {item.userId ? `• @${item.userId}` : ""} • (
                      {isExpanded ? "Tap to hide details" : "Tap to view all details"})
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

                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                          gap: "8px",
                          marginBottom: "8px"
                        }}
                      >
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
                            <strong>Venue &amp; City:</strong> {item.venue}
                          </div>
                        )}
                        {item.dateTime && (
                          <div>
                            <strong>Event Date &amp; Time:</strong> {item.dateTime}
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

                      {item.cancellationReason && (
                        <div style={{ marginTop: "6px", color: "#fca5a5" }}>
                          <strong>Cancellation Reason:</strong> {item.cancellationReason}
                        </div>
                      )}
                      {item.type === "CREATOR_PAYOUT_TRANSFERRED" && (
                        <div style={{ marginTop: "6px", color: "#4ade80" }}>
                          <strong>Total Collected:</strong> ₹{Number(item.totalCollected || 0)} |{" "}
                          <strong>Make My Event Profit (13%):</strong> ₹{Number(item.platformProfit || 0)} |{" "}
                          <strong>Transferred to Creator Wallet (87%):</strong> ₹{Number(item.amount || 0)}
                        </div>
                      )}
                      {(item.subject || matchedSupport?.subject) && (
                        <div style={{ marginTop: "6px" }}>
                          <strong>Complaint Subject:</strong> {item.subject || matchedSupport?.subject}
                        </div>
                      )}
                      {(item.complaintMessage || matchedSupport?.messages?.[0]?.text) && (
                        <div style={{ marginTop: "4px" }}>
                          <strong>Customer Message:</strong>{" "}
                          {item.complaintMessage || matchedSupport?.messages?.[0]?.text}
                        </div>
                      )}
                      {(item.resolutionNote || matchedSupport?.resolutionNote) && (
                        <div style={{ marginTop: "4px", color: "#bbf7d0" }}>
                          <strong>Admin Resolution:</strong>{" "}
                          {item.resolutionNote || matchedSupport?.resolutionNote}
                        </div>
                      )}
                      {item.type === "ISSUE_RECTIFIED" && (
                        <div style={{ marginTop: "4px", color: "#4ade80" }}>
                          <strong>Refund Credited to Wallet:</strong> ₹{Number(item.amount || 0)}
                        </div>
                      )}

                      {isOrderOrBooking && (
                        <div
                          style={{
                            marginTop: "10px",
                            paddingTop: "8px",
                            borderTop: "1px solid #334155",
                            display: "grid",
                            gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
                            gap: "8px"
                          }}
                        >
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
  const [currentUserId, setCurrentUserId] = useState(() => {
    try {
      return localStorage.getItem(SESSION_STORAGE_KEY) || null;
    } catch {
      return null;
    }
  });
  const [isGuest, setIsGuest] = useState(false);
  const [isSupportOpen, setIsSupportOpen] = useState(false);
  const [customEvents, setCustomEvents] = useState(() =>
    loadStored("mme_custom_events_v1", [])
  );
  const [payoutsByEventId, setPayoutsByEventId] = useState(() =>
    loadStored("mme_creator_payouts_v1", {})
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
    try {
      if (currentUserId) {
        localStorage.setItem(SESSION_STORAGE_KEY, currentUserId);
      } else {
        localStorage.removeItem(SESSION_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, [currentUserId]);

  useEffect(() => {
    localStorage.setItem("mme_users_v2", JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    localStorage.setItem("mme_custom_events_v1", JSON.stringify(customEvents));
  }, [customEvents]);

  useEffect(() => {
    localStorage.setItem("mme_creator_payouts_v1", JSON.stringify(payoutsByEventId));
  }, [payoutsByEventId]);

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

  const applyCloudCreditsToWallets = (logsList, supportList, payoutsMap) => {
    setWalletsByUser((prev) => {
      const next = { ...prev };

      const creditIfMissing = (userId, amount, creditKey, note, dateLabel) => {
        const val = Number(amount || 0);
        if (!userId || val <= 0 || !creditKey) return;
        const existing = next[userId] || { balance: 0, transactions: [] };
        const alreadyCredited = existing.transactions.some(
          (tx) =>
            tx.creditKey === creditKey ||
            String(tx.note || "").includes(`[${creditKey}]`)
        );
        if (!alreadyCredited) {
          const tx = {
            id: Date.now() + Math.floor(Math.random() * 10000),
            creditKey,
            type: "credit",
            amount: val,
            note: `${note} [${creditKey}]`,
            date: dateLabel || new Date().toLocaleString("en-IN")
          };
          next[userId] = {
            balance: Number(existing.balance || 0) + val,
            transactions: [tx, ...existing.transactions]
          };
        }
      };

      Object.values(payoutsMap || {}).forEach((p) => {
        creditIfMissing(
          p.creatorUserId,
          p.creatorPayout,
          `PAYOUT:${p.eventId}`,
          `Event Payout (87% of ₹${p.totalCollected}) — ${p.eventTitle}`,
          p.transferredAt ? new Date(p.transferredAt).toLocaleString("en-IN") : undefined
        );
      });

      (supportList || []).forEach((st) => {
        const amt = Number(st.refundAmount ?? st.refund_amount ?? 0);
        if (st.status === "RESOLVED" && amt > 0 && st.userId) {
          creditIfMissing(
            st.userId,
            amt,
            `SUPPORT_REFUND:${st.id}`,
            `Admin Complaint Refund (${st.id}${st.bookingRef ? ` • ${st.bookingRef}` : ""})`
          );
        }
      });

      (logsList || []).forEach((log) => {
        const amt = Number(log.amount || 0);
        if (log.type === "ISSUE_RECTIFIED" && amt > 0 && log.userId) {
          const refKey = log.supportId
            ? `SUPPORT_REFUND:${log.supportId}`
            : `LOG_REFUND:${log.id}`;
          creditIfMissing(
            log.userId,
            amt,
            refKey,
            `Admin Complaint Refund (${log.supportId || log.id})`,
            log.timestamp
          );
        }
        if (log.type === "TICKET_CANCELLED" && amt > 0 && log.userId && log.ticketNumber) {
          creditIfMissing(
            log.userId,
            amt,
            `CANCEL_REFUND:${log.ticketNumber}`,
            `Cancellation Refund — ${log.ticketNumber}`,
            log.timestamp
          );
        }
      });

      return next;
    });
  };

  const fetchCloudData = async () => {
    if (!supabase) return;

    const { data: cloudUsers } = await supabase
      .from("mme_users")
      .select("*")
      .order("created_at", { ascending: true });

    let activeUserIds = null;
    if (cloudUsers) {
      activeUserIds = new Set(cloudUsers.map((u) => u.user_id));
      const mapped = cloudUsers.map((u) => ({
        fullName: u.full_name,
        mobile: u.mobile,
        email: u.email,
        dob: u.dob || "",
        userId: u.user_id,
        password: u.password
      }));
      setUsers((prev) => {
        const map = new Map();
        map.set("admin", ADMIN_USER);
        prev.forEach((u) => {
          if (u.userId === "demo" && (!activeUserIds || activeUserIds.size === 0)) {
            map.set(u.userId, u);
          }
        });
        mapped.forEach((u) => map.set(u.userId, u));
        return Array.from(map.values());
      });
    }

    const { data: cloudLogs } = await supabase
      .from("mme_activity_log")
      .select("*")
      .order("created_at", { ascending: false });

    const mappedLogs =
      cloudLogs && cloudLogs.length > 0
        ? cloudLogs.map((row) => ({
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
        : [];

    if (mappedLogs.length > 0) {
      setActivityLog(mappedLogs);
    }

    const { data: cloudEvents, error: eventsErr } = await supabase
      .from("mme_custom_events")
      .select("*")
      .order("created_at", { ascending: false });

    if (!eventsErr && cloudEvents && cloudEvents.length > 0) {
      const mappedEvents = cloudEvents.map((row) => ({
        id: row.id,
        title: row.title,
        category: row.category,
        city: row.city,
        venue: row.venue,
        date: row.date,
        time: row.time || "18:00",
        price: Number(row.price || 0),
        offerText: row.offer || "",
        offer: row.offer || "",
        image: row.image || "",
        createdByUserId: row.created_by_user_id,
        createdByName: row.created_by_name,
        isAdminCreated: Boolean(row.is_admin_created),
        cancelled: Boolean(row.cancelled),
        status: row.cancelled ? "cancelled" : "active"
      }));
      setCustomEvents((prev) => {
        const map = new Map(prev.map((ev) => [String(ev.id), ev]));
        mappedEvents.forEach((ev) => map.set(String(ev.id), ev));
        return Array.from(map.values());
      });
    }

    let mappedPayouts = {};
    const { data: cloudPayouts, error: payoutsErr } = await supabase
      .from("mme_creator_payouts")
      .select("*");

    if (!payoutsErr && cloudPayouts && cloudPayouts.length > 0) {
      cloudPayouts.forEach((p) => {
        mappedPayouts[p.event_id] = {
          eventId: p.event_id,
          creatorUserId: p.creator_user_id,
          creatorName: p.creator_name,
          eventTitle: p.event_title,
          bookingCount: Number(p.booking_count || 0),
          totalCollected: Number(p.total_collected || 0),
          platformProfit: Number(p.platform_profit || 0),
          creatorPayout: Number(p.creator_payout || 0),
          transferredAt: p.transferred_at
        };
      });
      setPayoutsByEventId((prev) => ({ ...prev, ...mappedPayouts }));
    }

    const { data: cloudSupport } = await supabase
      .from("mme_support_tickets")
      .select("*")
      .order("created_at", { ascending: false });

    const mappedSupport = (cloudSupport || []).map((row) => ({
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

    if (cloudSupport) {
      setSupportTickets(mappedSupport);

      setTicketsByUser((prev) => {
        const next = { ...prev };
        mappedSupport.forEach((st) => {
          if (!st.bookingRef || !next[st.userId] || st.category === "EVENT_PAYOUT") return;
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
            return {
              ...t,
              adminResolved: st.status === "RESOLVED" ? true : t.adminResolved,
              adminRefundAmount:
                st.status === "RESOLVED" ? st.refundAmount : t.adminRefundAmount,
              complaints: updatedComplaints
            };
          });
        });
        return next;
      });
    }

    applyCloudCreditsToWallets(mappedLogs, mappedSupport, mappedPayouts);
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

  const getEventCollectionStats = (ev) => {
    const cancelledTicketNumbers = new Set(
      (activityLog || [])
        .filter((a) => a.type === "TICKET_CANCELLED" && a.ticketNumber)
        .map((a) => String(a.ticketNumber))
    );

    const localTickets = Object.values(ticketsByUser || {})
      .flat()
      .filter((t) => !t.cancelled && !cancelledTicketNumbers.has(String(t.ticketNumber)));

    const matchedByTicketNumber = new Map();

    localTickets.forEach((t) => {
      const sameId = t.eventId !== undefined && String(t.eventId) === String(ev.id);
      const sameTitleDate =
        String(t.eventTitle || "").trim().toLowerCase() === String(ev.title || "").trim().toLowerCase() &&
        String(t.date || "") === String(ev.date || "");
      if (sameId || sameTitleDate) {
        matchedByTicketNumber.set(
          String(t.ticketNumber),
          Number(t.grandTotal ?? t.total ?? 0)
        );
      }
    });

    (activityLog || []).forEach((a) => {
      if (a.type !== "EVENT_BOOKED") return;
      const tNo = String(a.ticketNumber || a.id);
      if (cancelledTicketNumbers.has(tNo)) return;
      const sameId = a.eventId !== undefined && String(a.eventId) === String(ev.id);
      const sameTitleDate =
        String(a.eventTitle || "").trim().toLowerCase() === String(ev.title || "").trim().toLowerCase() &&
        String(a.dateTime || "").includes(String(ev.date || ""));
      if ((sameId || sameTitleDate) && !matchedByTicketNumber.has(tNo)) {
        matchedByTicketNumber.set(tNo, Number(a.grandTotal ?? a.amount ?? 0));
      }
    });

    const amounts = Array.from(matchedByTicketNumber.values());
    const bookingCount = amounts.length;
    const totalCollected = Math.round(amounts.reduce((sum, val) => sum + val, 0));
    const platformProfit = Math.round(totalCollected * 0.13);
    const creatorPayout = Math.max(0, totalCollected - platformProfit);

    return {
      bookingCount,
      totalCollected,
      platformProfit,
      creatorPayout
    };
  };

  const events = [...customEvents.filter((ev) => !ev.cancelled), ...INITIAL_EVENTS];

  const currentUser = users.find((u) => u.userId === currentUserId) || null;

  const customerUsersCount = users.filter((u) => u.userId !== "admin").length;

  const currentWallet = currentUser
    ? walletsByUser[currentUser.userId] || { balance: 0, transactions: [] }
    : { balance: 0, transactions: [] };

  const currentTickets = currentUser
    ? (ticketsByUser[currentUser.userId] || []).map((t) => {
        const linkedComplaints = supportTickets.filter(
          (st) =>
            st.userId === currentUser.userId &&
            st.bookingRef === t.ticketNumber &&
            st.category !== "EVENT_PAYOUT"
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

  const updateWallet = (userId, delta, note, extraFields = {}) => {
    setWalletsByUser((prev) => {
      const existing = prev[userId] || { balance: 0, transactions: [] };
      const key = extraFields.creditKey;
      if (key && existing.transactions.some((tx) => tx.creditKey === key)) {
        return prev;
      }
      const tx = {
        id: Date.now() + Math.floor(Math.random() * 10000),
        type: delta >= 0 ? "credit" : "debit",
        amount: Math.abs(delta),
        note: key ? `${note} [${key}]` : note,
        date: new Date().toLocaleString("en-IN"),
        ...extraFields
      };
      return {
        ...prev,
        [userId]: {
          balance: Number(existing.balance || 0) + delta,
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

    if (bookingRef && category !== "EVENT_PAYOUT") {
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
        refund_amount: 0,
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
      summary: `Support complaint ${newTicket.id}${
        bookingRef ? ` on ${category === "EVENT_PAYOUT" ? "event" : "ticket"} ${bookingRef}` : ""
      } ("${subject.trim()}") raised by ${currentUser.fullName} (@${currentUser.userId}).`
    });
  };

  const handleFileTicketComplaint = (ticketNumber, { category, subject, message }) =>
    handleCreateSupportTicket({
      category: category || "TICKET_ISSUE",
      bookingRef: ticketNumber,
      subject,
      initialMessage: message
    });

  const handleFileCreatedEventPayoutHelp = async (ev, userMessage = "") => {
    if (!currentUser || !ev) return;
    const alreadyFiled = supportTickets.some(
      (st) =>
        st.category === "EVENT_PAYOUT" && String(st.bookingRef) === String(ev.id)
    );
    if (alreadyFiled) return;

    const msg =
      userMessage.trim() ||
      `Amount not received for occurred event "${ev.title}" (${ev.date}). Requesting Admin to verify bookings and transfer 87% share to Make My Event Wallet.`;

    await handleCreateSupportTicket({
      category: "EVENT_PAYOUT",
      bookingRef: String(ev.id),
      subject: `Payout Not Received: ${ev.title}`,
      initialMessage: msg
    });
  };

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

    if (target.bookingRef && target.userId && target.category !== "EVENT_PAYOUT") {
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

    const refundVal = Math.max(0, Number(compensationAmount || 0));
    const fullResolution =
      target.category === "EVENT_PAYOUT" && refundVal === 0
        ? resolutionNote
        : refundVal > 0
        ? `${resolutionNote} (Issue resolved and refund credited to Make My Event Wallet: ₹${refundVal})`
        : `${resolutionNote} (Issue resolved; wallet refund: ₹0)`;

    const updatedMessages = [
      ...(target.messages || []),
      {
        sender: "admin",
        text: `Solved by Admin: ${fullResolution}`,
        time: new Date().toLocaleString("en-IN")
      }
    ];

    if (refundVal > 0 && target.userId) {
      updateWallet(
        target.userId,
        refundVal,
        `Admin Complaint Refund (${ticketId}${target.bookingRef ? ` • ${target.bookingRef}` : ""})`,
        { creditKey: `SUPPORT_REFUND:${ticketId}` }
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

    if (target.bookingRef && target.userId && target.category !== "EVENT_PAYOUT") {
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
          refund_amount: refundVal,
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
      summary: `Admin resolved complaint ${ticketId} on ${
        target.category === "EVENT_PAYOUT" ? "event" : "ticket"
      } ${target.bookingRef || "N/A"} for ${target.fullName} (@${target.userId}): ${fullResolution}`
    });
  };

  const handleTransferCreatorPayout = async (evWithStats) => {
    if (!evWithStats || !evWithStats.createdByUserId || payoutsByEventId[evWithStats.id]) return;
    if (evWithStats.bookingCount <= 0 || evWithStats.creatorPayout <= 0) return;

    const payoutRecord = {
      eventId: String(evWithStats.id),
      creatorUserId: evWithStats.createdByUserId,
      creatorName: evWithStats.createdByName || evWithStats.createdByUserId,
      eventTitle: evWithStats.title,
      bookingCount: evWithStats.bookingCount,
      totalCollected: evWithStats.totalCollected,
      platformProfit: evWithStats.platformProfit,
      creatorPayout: evWithStats.creatorPayout,
      transferredAt: new Date().toISOString()
    };

    updateWallet(
      payoutRecord.creatorUserId,
      payoutRecord.creatorPayout,
      `Event Payout (87% of ₹${payoutRecord.totalCollected}) — ${payoutRecord.eventTitle}`,
      { creditKey: `PAYOUT:${payoutRecord.eventId}` }
    );

    setPayoutsByEventId((prev) => ({
      ...prev,
      [payoutRecord.eventId]: payoutRecord
    }));

    const openPayoutComplaints = supportTickets.filter(
      (st) =>
        st.category === "EVENT_PAYOUT" &&
        String(st.bookingRef) === String(payoutRecord.eventId) &&
        st.status !== "RESOLVED"
    );

    if (openPayoutComplaints.length > 0) {
      const autoNote = `Transferred ₹${payoutRecord.creatorPayout} (87% of ₹${payoutRecord.totalCollected}) to Make My Event Wallet.`;
      setSupportTickets((prev) =>
        prev.map((st) =>
          st.category === "EVENT_PAYOUT" && String(st.bookingRef) === String(payoutRecord.eventId)
            ? {
                ...st,
                status: "RESOLVED",
                refundAmount: payoutRecord.creatorPayout,
                resolutionNote: autoNote,
                messages: [
                  ...(st.messages || []),
                  {
                    sender: "admin",
                    text: autoNote,
                    time: new Date().toLocaleString("en-IN")
                  }
                ]
              }
            : st
        )
      );
      if (supabase) {
        for (const st of openPayoutComplaints) {
          await supabase
            .from("mme_support_tickets")
            .update({
              status: "RESOLVED",
              refund_amount: payoutRecord.creatorPayout,
              resolution_note: autoNote,
              updated_at: new Date().toISOString()
            })
            .eq("id", st.id);
        }
      }
    }

    if (supabase) {
      await supabase.from("mme_creator_payouts").upsert({
        event_id: payoutRecord.eventId,
        creator_user_id: payoutRecord.creatorUserId,
        creator_name: payoutRecord.creatorName,
        event_title: payoutRecord.eventTitle,
        booking_count: payoutRecord.bookingCount,
        total_collected: payoutRecord.totalCollected,
        platform_profit: payoutRecord.platformProfit,
        creator_payout: payoutRecord.creatorPayout,
        transferred_at: payoutRecord.transferredAt
      });
    }

    recordActivity({
      type: "CREATOR_PAYOUT_TRANSFERRED",
      eventId: payoutRecord.eventId,
      userId: payoutRecord.creatorUserId,
      fullName: payoutRecord.creatorName,
      eventTitle: payoutRecord.eventTitle,
      totalCollected: payoutRecord.totalCollected,
      platformProfit: payoutRecord.platformProfit,
      amount: payoutRecord.creatorPayout,
      summary: `Admin transferred ₹${payoutRecord.creatorPayout} (87% of ₹${payoutRecord.totalCollected}) to @${payoutRecord.creatorUserId} for "${payoutRecord.eventTitle}". Make My Event profit (13%): ₹${payoutRecord.platformProfit}.`
    });
  };

  const handleAdminCreateEvent = async (payload) => {
    const newEvent = {
      id: `ADM-EVT-${Date.now()}`,
      title: payload.title.trim(),
      category: payload.category,
      city: payload.city.trim(),
      venue: payload.venue.trim(),
      date: payload.date,
      time: payload.time || "19:00",
      price: Number(payload.price || 0),
      offerText: (payload.offerText || "").trim(),
      offer: (payload.offerText || "").trim(),
      image: payload.image || "",
      createdByUserId: "admin",
      createdByName: "System Administrator",
      createdByMobile: ADMIN_USER.mobile,
      createdByEmail: ADMIN_USER.email,
      isAdminCreated: true,
      cancelled: false,
      createdAt: new Date().toLocaleString("en-IN")
    };

    setCustomEvents((prev) => [newEvent, ...prev]);

    if (supabase) {
      await supabase.from("mme_custom_events").upsert({
        id: newEvent.id,
        title: newEvent.title,
        category: newEvent.category,
        city: newEvent.city,
        venue: newEvent.venue,
        date: newEvent.date,
        time: newEvent.time,
        price: newEvent.price,
        offer: newEvent.offerText,
        image: newEvent.image,
        created_by_user_id: "admin",
        created_by_name: "System Administrator",
        is_admin_created: true,
        cancelled: false
      });
    }

    recordActivity({
      type: "EVENT_CREATED",
      eventId: newEvent.id,
      userId: "admin",
      fullName: "System Administrator",
      mobile: ADMIN_USER.mobile,
      email: ADMIN_USER.email,
      eventTitle: newEvent.title,
      category: newEvent.category,
      city: newEvent.city,
      venue: `${newEvent.venue}, ${newEvent.city}`,
      date: newEvent.date,
      time: newEvent.time,
      dateTime: `${newEvent.date} at ${newEvent.time}`,
      price: newEvent.price,
      offerText: newEvent.offerText,
      summary: `Admin uploaded new event "${newEvent.title}" (${newEvent.category}) at ${newEvent.venue}, ${newEvent.city} on ${newEvent.date} at ${newEvent.time} for ₹${newEvent.price}.`
    });
  };

  const handleRegisterUser = async (newUser) => {
    const nextCount = customerUsersCount + 1;
    setUsers((prev) => [...prev, newUser]);
    setWalletsByUser((prev) => ({
      ...prev,
      [newUser.userId]: prev[newUser.userId] || { balance: 0, transactions: [] }
    }));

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
      eventId: ticket.eventId,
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

  const handleCancelTicket = (
    ticketNumber,
    refundPercent,
    refundAmount,
    cancellationReason = ""
  ) => {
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

    const finalReason =
      String(cancellationReason || "").trim() || "Cancelled by user";
    const refundVal = Math.max(0, Number(refundAmount || 0));

    setTicketsByUser((prev) => ({
      ...prev,
      [currentUser.userId]: (prev[currentUser.userId] || []).map((t) =>
        t.ticketNumber === ticketNumber
          ? {
              ...t,
              cancelled: true,
              refundPercent,
              refundAmount: refundVal,
              cancellationReason: finalReason
            }
          : t
      )
    }));

    if (refundVal > 0) {
      updateWallet(
        currentUser.userId,
        refundVal,
        `Cancellation Refund (${refundPercent}%) — ${ticketNumber}`,
        { creditKey: `CANCEL_REFUND:${ticketNumber}` }
      );
    }

    recordActivity({
      type: "TICKET_CANCELLED",
      eventId: targetTicket.eventId,
      ticketNumber,
      userId: currentUser.userId,
      fullName: currentUser.fullName,
      mobile: currentUser.mobile,
      email: currentUser.email,
      eventTitle: targetTicket.eventTitle,
      amount: refundVal,
      cancellationReason: finalReason,
      summary: `Ticket ${ticketNumber} for "${targetTicket.eventTitle}" cancelled by ${currentUser.fullName} (@${currentUser.userId}). Reason: ${finalReason}. Refund to Wallet: ₹${refundVal} (${refundPercent}%).`
    });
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

  const handleCreateEvent = async (event) => {
    const creator = currentUser || {
      userId: "guest",
      fullName: "Guest User",
      mobile: "—",
      email: "—"
    };
    const enrichedEvent = {
      ...event,
      id: String(event.id || `EVT-${Date.now()}`),
      createdByUserId: creator.userId,
      createdByName: creator.fullName,
      createdByMobile: creator.mobile,
      createdByEmail: creator.email,
      isAdminCreated: false,
      cancelled: false,
      createdAt: new Date().toLocaleString("en-IN")
    };

    setCustomEvents((prev) => [enrichedEvent, ...prev]);

    if (supabase) {
      await supabase.from("mme_custom_events").upsert({
        id: enrichedEvent.id,
        title: enrichedEvent.title,
        category: enrichedEvent.category,
        city: enrichedEvent.city,
        venue: enrichedEvent.venue,
        date: enrichedEvent.date,
        time: enrichedEvent.time || "18:00",
        price: Number(enrichedEvent.price || 0),
        offer: enrichedEvent.offerText || enrichedEvent.offer || "",
        image: enrichedEvent.image || "",
        created_by_user_id: creator.userId,
        created_by_name: creator.fullName,
        is_admin_created: false,
        cancelled: false
      });
    }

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

  const handleCancelCreatedEvent = async (eventId) => {
    const target = customEvents.find((ev) => String(ev.id) === String(eventId));
    if (!target || target.cancelled) return;

    setCustomEvents((prev) =>
      prev.map((ev) =>
        String(ev.id) === String(eventId)
          ? { ...ev, cancelled: true, status: "cancelled" }
          : ev
      )
    );

    if (supabase) {
      await supabase
        .from("mme_custom_events")
        .update({ cancelled: true })
        .eq("id", String(eventId));
    }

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
      await supabase.from("mme_support_tickets").delete().eq("user_id", targetId);
      await supabase.from("mme_custom_events").delete().eq("created_by_user_id", targetId);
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
    setSupportTickets((prev) => prev.filter((st) => st.userId !== targetId));
    setCurrentUserId(null);
    setIsGuest(false);
    try {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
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
        customEvents={customEvents}
        activityLog={activityLog}
        supportTickets={supportTickets}
        payoutsByEventId={payoutsByEventId}
        getEventCollectionStats={getEventCollectionStats}
        onAdminCreateEvent={handleAdminCreateEvent}
        onTransferCreatorPayout={handleTransferCreatorPayout}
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
        customEvents={customEvents}
        tickets={currentTickets}
        foodOrders={currentFoodOrders}
        cabBookings={currentCabBookings}
        walletBalance={currentWallet.balance}
        walletTransactions={currentWallet.transactions}
        totalUsersCount={customerUsersCount}
        activityLog={activityLog}
        supportTickets={supportTickets}
        payoutsByEventId={payoutsByEventId}
        onCreateSupportTicket={handleCreateSupportTicket}
        onFileTicketComplaint={handleFileTicketComplaint}
        onFileCreatedEventPayoutHelp={handleFileCreatedEventPayoutHelp}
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