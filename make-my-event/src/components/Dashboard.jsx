import { useState } from "react";
import { INDIAN_CITIES } from "../data/indianCities";
import { CAB_OPTIONS, EVENT_CATEGORIES, FOOD_MENU } from "../data/mockEvents";
import BookingModal from "./BookingModal";
import HamburgerMenu from "./HamburgerMenu";
import TicketReceipt from "./TicketReceipt";

const CANCELLATION_REASONS = [
  "Change of personal plans / Schedule conflict",
  "Found a better event or preferred date",
  "Health or family emergency",
  "Travel or venue accessibility issue",
  "Booked by mistake (wrong date or seat selected)"
];

const parseEventDateTime = (dateStr, timeStr = "18:00") => {
  if (!dateStr) return new Date(0);
  const [year, month, day] = dateStr.split("-").map(Number);
  const [hour, minute] = (timeStr || "18:00").split(":").map(Number);
  return new Date(year, (month || 1) - 1, day || 1, hour || 0, minute || 0, 0);
};

export const getTicketStatus = (ticket) => {
  if (ticket.cancelled) return "canceled";
  const start = parseEventDateTime(ticket.date, ticket.time).getTime();
  const end = start + 3 * 60 * 60 * 1000;
  const now = Date.now();
  if (now >= start && now <= end) return "live";
  if (now < start) return "upcoming";
  return "attended";
};

const canFileTicketComplaint = (ticket) => {
  const status = getTicketStatus(ticket);
  return status === "upcoming" || status === "live";
};

const isFutureEvent = (event) => {
  if (!event?.date) return false;
  const eventMs = parseEventDateTime(event.date, event.time || "23:59").getTime();
  return eventMs >= Date.now();
};

const parseEventOfferDiscount = (basePrice, offerText = "") => {
  const price = Number(basePrice || 0);
  const raw = String(offerText || "").trim();
  if (!price || !raw) {
    return {
      discountAmount: 0,
      discountedPrice: price,
      offerLabel: "",
      couponCode: ""
    };
  }

  const pctMatch = raw.match(/(\d+(?:\.\d+)?)\s*%/);
  const flatMatch =
    raw.match(/(?:₹|rs\.?|inr|flat|coupon|code)\s*(\d+(?:\.\d+)?)/i) ||
    raw.match(/(\d+(?:\.\d+)?)\s*(?:off)/i);
  const codeMatch = raw.match(/\b[A-Z]{2,}[A-Z0-9_-]{2,}\b/);

  let discountAmount = 0;
  if (pctMatch) {
    const pct = Math.min(100, Math.max(0, Number(pctMatch[1])));
    discountAmount = Math.round((price * pct) / 100);
  } else if (flatMatch) {
    discountAmount = Math.round(Number(flatMatch[1]));
  }

  discountAmount = Math.min(price, Math.max(0, discountAmount));
  return {
    discountAmount,
    discountedPrice: Math.max(0, price - discountAmount),
    offerLabel: raw,
    couponCode: codeMatch ? codeMatch[0] : ""
  };
};

const getCreatedEventDivision = (ev) => {
  if (ev.cancelled) return "cancelled";
  const dt = parseEventDateTime(ev.date, ev.time || "18:00").getTime();
  if (dt >= Date.now()) return "upcoming";
  return "attended";
};

const getCabStatus = (cab) => {
  if (cab.cancelled) return "cancelled";
  const tripTimeMs = parseEventDateTime(cab.tripDate, cab.tripTime).getTime();
  if (Date.now() > tripTimeMs) return "completed";
  return "upcoming";
};

const getFoodOrderStatus = (order, tickets) => {
  if (order.status === "Completed") return "completed";
  const linked = tickets.find((t) => t.ticketNumber === order.ticketNumber);
  if (!linked) return "confirmed";
  const tStatus = getTicketStatus(linked);
  if (tStatus === "attended") return "completed";
  if (tStatus === "live") return "live";
  if (tStatus === "canceled") return "cancelled";
  return "confirmed";
};

const calculateCancellationRefund = (ticket) => {
  const start = parseEventDateTime(ticket.date, ticket.time).getTime();
  const hoursLeft = (start - Date.now()) / (1000 * 60 * 60);

  if (hoursLeft <= 3) {
    return { percent: 0, amount: 0, hoursLeft, label: "Within 3 hours before start" };
  }
  if (hoursLeft <= 8) {
    return {
      percent: 40,
      amount: Math.round(ticket.grandTotal * 0.4),
      hoursLeft,
      label: "Before 8 hours"
    };
  }
  if (hoursLeft < 48) {
    return {
      percent: 70,
      amount: Math.round(ticket.grandTotal * 0.7),
      hoursLeft,
      label: "Before 1 day"
    };
  }
  return {
    percent: 90,
    amount: Math.round(ticket.grandTotal * 0.9),
    hoursLeft,
    label: "Before 2 or more days"
  };
};

const downloadTicketPdf = (ticket) => {
  const lines = [
    "MAKE MY EVENT - E-TICKET RECEIPT",
    "----------------------------------------",
    `Ticket Number : ${ticket.ticketNumber}`,
    `Booking ID    : ${ticket.bookingId}`,
    `Event         : ${ticket.eventTitle}`,
    `Category      : ${ticket.category}`,
    `Venue & City  : ${ticket.venue}, ${ticket.city}`,
    `Date & Time   : ${ticket.date} at ${ticket.time}`,
    `Members       : ${ticket.memberCount}`,
    `Seats         : ${(ticket.seatNumbers || []).join(", ")}`,
    `Attendees     : ${(ticket.attendees || [])
      .map((a) => `${a.name} (Age ${a.age}, ${a.phone})`)
      .join("; ")}`,
    `Base Fare     : Rs.${ticket.baseFare}`,
    `Tax (13%)     : Rs.${ticket.tax}`,
    `Processing    : Rs.${ticket.processingCharges}`,
    `Grand Total   : Rs.${ticket.grandTotal}`,
    `Payment Mode  : ${ticket.paymentMethod}`,
    `Sent To       : Mobile ${ticket.sentToMobile} (WhatsApp & SMS) & ${ticket.sentToEmail}`
  ];

  const escapePdf = (str) =>
    String(str).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");

  let y = 760;
  const contentOps = ["BT", "/F1 11 Tf"];
  lines.forEach((line, idx) => {
    contentOps.push(`1 0 0 1 50 ${y - idx * 20} Tm (${escapePdf(line)}) Tj`);
  });
  contentOps.push("ET");
  const streamData = contentOps.join("\n");

  const objects = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj",
    "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >> endobj",
    "4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj",
    `5 0 obj << /Length ${streamData.length} >> stream\n${streamData}\nendstream endobj`
  ];

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((obj) => {
    offsets.push(pdf.length);
    pdf += obj + "\n";
  });
  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  const blob = new Blob([pdf], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${ticket.ticketNumber}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export default function Dashboard({
  currentUser,
  events,
  customEvents = [],
  tickets,
  foodOrders,
  cabBookings,
  walletBalance,
  walletTransactions,
  totalUsersCount = 1,
  activityLog = [],
  supportTickets = [],
  payoutsByEventId = {},
  onFileTicketComplaint,
  onFileCreatedEventPayoutHelp,
  onReplySupportTicket,
  onOpenSupportModal,
  onCompleteBooking,
  onCancelTicket,
  onBookCab,
  onCancelCab,
  onDepositWallet,
  onUpdateProfile,
  onCompleteFoodOrder,
  onCreateEvent,
  onCancelCreatedEvent,
  onDeleteAccount,
  onLogout
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedEventDate, setSelectedEventDate] = useState("");
  const [dateInputType, setDateInputType] = useState("text");
  const [selectedCity, setSelectedCity] = useState("All Cities");
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [bottomFilter, setBottomFilter] = useState("all");
  const [activeModal, setActiveModal] = useState(null);
  const [bookingEvent, setBookingEvent] = useState(null);
  const [selectedTicketReceipt, setSelectedTicketReceipt] = useState(null);
  const [cancelModalTicket, setCancelModalTicket] = useState(null);
  const [selectedCancelReason, setSelectedCancelReason] = useState("");
  const [toast, setToast] = useState("");

  // Ticket-specific Complaint States
  const [complaintTicketNumber, setComplaintTicketNumber] = useState(null);
  const [complaintSubject, setComplaintSubject] = useState("");
  const [complaintMessage, setComplaintMessage] = useState("");
  const [complaintReplyText, setComplaintReplyText] = useState({});

  // Cab Booking Modal States
  const [cabModalTicket, setCabModalTicket] = useState(null);
  const [cabPickup, setCabPickup] = useState("");
  const [locatingCab, setLocatingCab] = useState(false);
  const [cabTripDate, setCabTripDate] = useState("");
  const [cabTripTime, setCabTripTime] = useState("");
  const [selectedCabId, setSelectedCabId] = useState(CAB_OPTIONS[0].id);
  const [cabPayMethod, setCabPayMethod] = useState("UPI");
  const [cabPayDetail, setCabPayDetail] = useState("");
  const [cabError, setCabError] = useState("");
  const [latestCabReceipt, setLatestCabReceipt] = useState(null);

  // Records Modal States (Cab, Food & Created Events)
  const [recordsTab, setRecordsTab] = useState("cab");
  const [selectedCabRecordId, setSelectedCabRecordId] = useState(null);
  const [selectedFoodRecordId, setSelectedFoodRecordId] = useState(null);
  const [selectedCreatedEventId, setSelectedCreatedEventId] = useState(null);
  const [locallyCancelledEventIds, setLocallyCancelledEventIds] = useState([]);

  // Profile & Account Deletion States
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    fullName: "",
    mobile: "",
    email: "",
    dob: ""
  });
  const [deleteStepOpen, setDeleteStepOpen] = useState(false);
  const [walletRefundInitiated, setWalletRefundInitiated] = useState(false);
  const [deleteOtpSent, setDeleteOtpSent] = useState("");
  const [deleteOtpInput, setDeleteOtpInput] = useState("");
  const [deleteError, setDeleteError] = useState("");

  const [depositAmount, setDepositAmount] = useState("");
  const [depositGateway, setDepositGateway] = useState("UPI");
  const [depositRef, setDepositRef] = useState("");

  const [foodTicketInput, setFoodTicketInput] = useState("");
  const [verifiedFoodTicket, setVerifiedFoodTicket] = useState(null);
  const [foodCart, setFoodCart] = useState({});
  const [foodPayMethod, setFoodPayMethod] = useState("UPI");
  const [foodPayDetail, setFoodPayDetail] = useState("");
  const [foodError, setFoodError] = useState("");
  const [latestFoodBill, setLatestFoodBill] = useState(null);

  const [newEvent, setNewEvent] = useState({
    title: "",
    category: EVENT_CATEGORIES[0].name,
    city: "Bengaluru",
    venue: "",
    date: "",
    time: "18:00",
    price: "",
    offerText: ""
  });

  const [supportMsg, setSupportMsg] = useState("");

  const activeReceiptTicket = selectedTicketReceipt
    ? tickets.find((t) => t.ticketNumber === selectedTicketReceipt.ticketNumber) ||
      selectedTicketReceipt
    : null;

  const selectedCabRecord = selectedCabRecordId
    ? cabBookings.find((c) => c.tripId === selectedCabRecordId) || null
    : null;

  const selectedFoodRecord = selectedFoodRecordId
    ? foodOrders.find((f) => f.billId === selectedFoodRecordId) || null
    : null;

  const cancelledEventIdsFromLogs = new Set(
    activityLog
      .filter((log) => log.type === "EVENT_CANCELLED" && log.eventId)
      .map((log) => String(log.eventId))
  );

  const isCreatedEventCancelled = (ev) =>
    Boolean(ev.cancelled) ||
    locallyCancelledEventIds.includes(String(ev.id)) ||
    cancelledEventIdsFromLogs.has(String(ev.id));

   const normalizeVenueKey = (venueStr = "", cityStr = "") => {
    let v = String(venueStr || "").trim().toLowerCase();
    const c = String(cityStr || "").trim().toLowerCase();
    if (c && v.endsWith(`, ${c}`)) {
      v = v.slice(0, -(c.length + 2)).trim();
    }
    return v;
  };

  const myCreatedEvents = currentUser
    ? (() => {
        const fromCustom = customEvents.filter(
          (ev) => ev.createdByUserId === currentUser.userId
        );
        const fromEvents = events.filter(
          (ev) => ev.createdByUserId === currentUser.userId
        );
        const fromLogs = activityLog
          .filter(
            (log) =>
              log.type === "EVENT_CREATED" &&
              log.userId === currentUser.userId
          )
          .map((log) => ({
            id: log.eventId || log.id,
            title: log.eventTitle || "Untitled Event",
            category: log.category || "General",
            city:
              log.city ||
              (log.venue ? log.venue.split(",").pop().trim() : ""),
            venue: log.venue || "—",
            date:
              log.date ||
              (log.dateTime ? log.dateTime.split(" at ")[0] : "—"),
            time:
              log.time ||
              (log.dateTime ? log.dateTime.split(" at ")[1] : "18:00"),
            price: Number(log.price || 0),
            offerText: log.offerText || "",
            createdByUserId: log.userId,
            createdByName: log.fullName || currentUser.fullName,
            createdByMobile: log.mobile || currentUser.mobile,
            createdByEmail: log.email || currentUser.email,
            createdAt: log.timestamp || "—"
          }));

        const merged = new Map();
        [...fromCustom, ...fromEvents, ...fromLogs].forEach((ev) => {
          const normVenue = normalizeVenueKey(ev.venue, ev.city);
          const key = `${String(ev.title || "").trim().toLowerCase()}|${String(ev.date || "").trim()}|${normVenue}`;
          const cityClean = String(ev.city || "").trim();
          const venueDisplay =
            ev.venue &&
            cityClean &&
            !String(ev.venue).toLowerCase().endsWith(`, ${cityClean.toLowerCase()}`)
              ? `${ev.venue}, ${cityClean}`
              : ev.venue;

          const normalized = {
            ...ev,
            venue: venueDisplay,
            cancelled: isCreatedEventCancelled(ev)
          };

          if (!merged.has(key)) {
            merged.set(key, normalized);
          } else {
            const existing = merged.get(key);
            merged.set(key, {
              ...existing,
              ...normalized,
              createdAt:
                existing.createdAt && existing.createdAt !== "—"
                  ? existing.createdAt
                  : normalized.createdAt,
              cancelled: Boolean(existing.cancelled || normalized.cancelled)
            });
          }
        });
        return Array.from(merged.values());
      })()
    : [];

  const selectedCreatedEvent = selectedCreatedEventId
    ? myCreatedEvents.find(
        (ev) => String(ev.id) === String(selectedCreatedEventId)
      ) || null
    : null;

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const getCategoryImage = (categoryName) => {
    const found = EVENT_CATEGORIES.find((c) => c.name === categoryName);
    return found ? found.image : EVENT_CATEGORIES[0].image;
  };

  const getTicketComplaints = (ticket) => {
    const linkedFromSupport = supportTickets.filter(
      (st) =>
        st.bookingRef === ticket.ticketNumber &&
        st.category !== "EVENT_PAYOUT" &&
        (!currentUser || !st.userId || st.userId === currentUser.userId)
    );
    if (linkedFromSupport.length > 0) return linkedFromSupport;
    return ticket.complaints || [];
  };

  const hasFiledComplaint = (ticket) => getTicketComplaints(ticket).length > 0;

  const isTicketResolvedByAdmin = (ticket) =>
    Boolean(ticket?.adminResolved) ||
    getTicketComplaints(ticket).some((c) => c.status === "RESOLVED");

  const canManageUpcomingTicketActions = (ticket) =>
    getTicketStatus(ticket) === "upcoming" &&
    !hasFiledComplaint(ticket) &&
    !isTicketResolvedByAdmin(ticket);

  const openCancelModal = (ticket) => {
    setSelectedCancelReason("");
    setCancelModalTicket(ticket);
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      showToast("Geolocation is not supported in this browser.");
      return;
    }
    setLocatingCab(true);
    setCabError("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(5);
        const lng = pos.coords.longitude.toFixed(5);
        setCabPickup(`Current Location (${lat}, ${lng})`);
        setLocatingCab(false);
        showToast("Current location detected and set as pickup.");
      },
      () => {
        setLocatingCab(false);
        setCabError(
          "Unable to fetch current location. Please check location permission or enter pickup manually."
        );
      }
    );
  };

  const openCabBookingModal = (ticket) => {
    if (!canManageUpcomingTicketActions(ticket)) return;
    setCabModalTicket(ticket);
    setCabPickup("");
    setLocatingCab(false);
    setCabTripDate(ticket.date);
    setCabTripTime(ticket.time || "18:00");
    setSelectedCabId(CAB_OPTIONS[0].id);
    setCabPayMethod("UPI");
    setCabPayDetail("");
    setCabError("");
    setLatestCabReceipt(null);
  };

  const openModal = (modalName) => {
    if (modalName === "profile" && currentUser) {
      setProfileForm({
        fullName: currentUser.fullName,
        mobile: currentUser.mobile,
        email: currentUser.email,
        dob: currentUser.dob
      });
      setIsEditingProfile(false);
      setDeleteStepOpen(false);
      setWalletRefundInitiated(false);
      setDeleteOtpSent("");
      setDeleteOtpInput("");
      setDeleteError("");
    }
    if (modalName === "tickets") {
      setSelectedTicketReceipt(null);
      setComplaintTicketNumber(null);
    }
    if (modalName === "records" || modalName === "createEvent") {
      setRecordsTab("cab");
      setSelectedCabRecordId(null);
      setSelectedFoodRecordId(null);
      setSelectedCreatedEventId(null);
    }
    if (modalName === "orderFood") {
      setFoodTicketInput("");
      setVerifiedFoodTicket(null);
      setFoodCart({});
      setFoodError("");
      setFoodPayDetail("");
      setLatestFoodBill(null);
    }
    setActiveModal(modalName);
  };

  const handleTicketComplaintSubmit = (e, ticket) => {
    e.preventDefault();
    if (!canFileTicketComplaint(ticket)) return;
    const subj = complaintSubject.trim();
    const msg = complaintMessage.trim();
    if (!subj || !msg) return;

    onFileTicketComplaint?.(ticket.ticketNumber, {
      category: "TICKET_ISSUE",
      subject: subj,
      message: msg
    });

    setComplaintSubject("");
    setComplaintMessage("");
    setComplaintTicketNumber(null);
    showToast(`Complaint recorded on ticket ${ticket.ticketNumber}.`);
  };

  const renderTicketComplaintsBlock = (ticket) => {
    const eligible =
      canFileTicketComplaint(ticket) && !hasFiledComplaint(ticket);
    const isFormOpen = eligible && complaintTicketNumber === ticket.ticketNumber;
    const ticketComplaints = getTicketComplaints(ticket);

    return (
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ marginTop: "8px" }}
      >
        {eligible && (
          <button
            type="button"
            className="btn-secondary btn-xs"
            onClick={() => {
              setComplaintTicketNumber(isFormOpen ? null : ticket.ticketNumber);
              setComplaintSubject("");
              setComplaintMessage("");
            }}
          >
            {isFormOpen ? "Cancel Complaint Form" : "File Complaint"}
          </button>
        )}

        {isFormOpen && (
          <form
            className="auth-subform"
            style={{ marginTop: "8px" }}
            onSubmit={(e) => handleTicketComplaintSubmit(e, ticket)}
          >
            <input
              type="text"
              placeholder="Complaint subject"
              value={complaintSubject}
              onChange={(e) => setComplaintSubject(e.target.value)}
              required
            />
            <textarea
              rows={2}
              placeholder={`Describe your issue for ${ticket.ticketNumber}...`}
              value={complaintMessage}
              onChange={(e) => setComplaintMessage(e.target.value)}
              required
            />
            <button type="submit" className="btn-primary btn-sm">
              Submit Complaint for {ticket.ticketNumber}
            </button>
          </form>
        )}

        {ticketComplaints.length > 0 && (
          <div style={{ marginTop: "8px" }}>
            {ticketComplaints.map((c) => {
              const isResolved = c.status === "RESOLVED";
              const refundedAmt = Number(c.refundAmount ?? c.amount ?? 0);
              return (
                <div
                  key={c.id}
                  style={{
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #334155",
                    marginTop: "6px",
                    fontSize: "0.85rem"
                  }}
                >
                  <div>
                    <strong>
                      {isResolved
                        ? `Issue resolved and refund credited with amount of ₹${refundedAmt}`
                        : "Filed complaint to Admin"}
                    </strong>{" "}
                    — <span>{c.subject}</span>
                  </div>
                  {c.resolutionNote && (
                    <div style={{ marginTop: "4px" }}>
                      <strong>Note:</strong> {c.resolutionNote}
                    </div>
                  )}
                  {(c.messages || []).map((m, idx) => (
                    <div key={idx} style={{ marginTop: "4px" }}>
                      <strong>{m.sender === "admin" ? "Admin" : "You"}:</strong>{" "}
                      {m.text}
                    </div>
                  ))}
                  {!isResolved && (
                    <div style={{ display: "flex", gap: "6px", marginTop: "6px" }}>
                      <input
                        type="text"
                        placeholder="Reply to admin..."
                        value={complaintReplyText[c.id] || ""}
                        onChange={(e) =>
                          setComplaintReplyText((prev) => ({
                            ...prev,
                            [c.id]: e.target.value
                          }))
                        }
                      />
                      <button
                        type="button"
                        className="btn-secondary btn-xs"
                        onClick={() => {
                          const reply = (complaintReplyText[c.id] || "").trim();
                          if (!reply) return;
                          onReplySupportTicket?.(c.id, "user", reply);
                          setComplaintReplyText((prev) => ({
                            ...prev,
                            [c.id]: ""
                          }));
                        }}
                      >
                        Send
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const renderCreatedEventPayoutStatus = (ev) => {
    if (getCreatedEventDivision(ev) !== "attended") return null;

    const payout = payoutsByEventId?.[ev.id];
    const payoutComplaint = (supportTickets || []).find(
      (st) =>
        st.category === "EVENT_PAYOUT" &&
        String(st.bookingRef) === String(ev.id)
    );

    if (payout) {
      return (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{ marginTop: "8px" }}
        >
          <span
            style={{
              display: "inline-block",
              background: "#166534",
              color: "#dcfce7",
              padding: "4px 10px",
              borderRadius: "6px",
              fontSize: "0.78rem",
              fontWeight: 700
            }}
          >
            Received ₹{payout.creatorPayout} (Credited to Make My Event Wallet)
          </span>
        </div>
      );
    }

    if (payoutComplaint && payoutComplaint.status === "RESOLVED") {
      return (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            marginTop: "8px",
            padding: "8px 10px",
            borderRadius: "7px",
            background: "rgba(22, 101, 52, 0.22)",
            border: "1px solid #16a34a"
          }}
        >
          <span
            style={{
              display: "inline-block",
              background: "#166534",
              color: "#dcfce7",
              padding: "2px 9px",
              borderRadius: "999px",
              fontSize: "0.74rem",
              fontWeight: 700
            }}
          >
            Solved
          </span>
          <div style={{ color: "#bbf7d0", fontSize: "0.82rem", marginTop: "4px" }}>
            {payoutComplaint.resolutionNote ||
              "There is no booking from Make My Event website"}
          </div>
        </div>
      );
    }

    return (
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          marginTop: "8px",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: "8px"
        }}
      >
        <span
          style={{
            display: "inline-block",
            background: "#991b1b",
            color: "#fee2e2",
            padding: "4px 10px",
            borderRadius: "6px",
            fontSize: "0.78rem",
            fontWeight: 700
          }}
        >
          Not Received
        </span>

        {payoutComplaint ? (
          <span style={{ fontSize: "0.8rem", color: "#fde68a", fontWeight: 600 }}>
            Complaint Sent to Admin ({payoutComplaint.id}) — Pending Review
          </span>
        ) : (
          <button
            type="button"
            style={{
              background: "#f97316",
              color: "#fff",
              border: "none",
              padding: "5px 11px",
              borderRadius: "6px",
              fontSize: "0.78rem",
              fontWeight: 700,
              cursor: "pointer"
            }}
            onClick={(e) => {
              e.stopPropagation();
              onFileCreatedEventPayoutHelp?.(ev);
              showToast(`Payout help complaint sent to Admin for "${ev.title}".`);
            }}
          >
            Help / File Complaint
          </button>
        )}
      </div>
    );
  };

  const handleCancelUserCreatedEvent = (ev) => {
    const division = getCreatedEventDivision(ev);
    if (division !== "upcoming") return;

    setLocallyCancelledEventIds((prev) =>
      prev.includes(String(ev.id)) ? prev : [...prev, String(ev.id)]
    );
    onCancelCreatedEvent?.(ev.id, ev);
    showToast(`Event "${ev.title}" marked as Cancelled.`);
  };

  const renderCreatedEventDetail = (ev) => {
    const division = getCreatedEventDivision(ev);
    const badgeClass =
      division === "cancelled"
        ? "status-canceled"
        : division === "attended"
        ? "status-attended"
        : "status-upcoming";

    return (
      <div className="auth-subform">
        <button
          type="button"
          className="back-btn"
          onClick={() => setSelectedCreatedEventId(null)}
        >
          ← Back to Created Events ({myCreatedEvents.length})
        </button>

        <div className="receipt-card">
          <div className="modal-header">
            <div>
              <span className="receipt-brand">Created Event Details</span>
              <h3>{ev.title}</h3>
            </div>
            <span className={`status-badge ${badgeClass}`}>
              {division.toUpperCase()}
            </span>
          </div>

          <div className="receipt-meta-grid">
            <div>
              <span className="meta-label">Event ID</span>
              <strong>{ev.id}</strong>
            </div>
            <div>
              <span className="meta-label">Event Status</span>
              <strong>{division.toUpperCase()}</strong>
            </div>
            <div>
              <span className="meta-label">Category</span>
              <strong>{ev.category}</strong>
            </div>
            <div>
              <span className="meta-label">Venue &amp; City</span>
              <strong>
                {ev.venue}
                {ev.city && !String(ev.venue).includes(ev.city)
                  ? `, ${ev.city}`
                  : ""}
              </strong>
            </div>
            <div>
              <span className="meta-label">Event Date &amp; Time</span>
              <strong>
                {ev.date} at {ev.time || "18:00"}
              </strong>
            </div>
            <div>
              <span className="meta-label">Ticket Price</span>
              <strong>₹{ev.price}</strong>
            </div>
            <div>
              <span className="meta-label">Offer / Coupon</span>
              <strong>{ev.offerText || "None"}</strong>
            </div>
            <div>
              <span className="meta-label">Created By</span>
              <strong>
                {ev.createdByName || currentUser.fullName} (@
                {ev.createdByUserId || currentUser.userId})
              </strong>
            </div>
            <div>
              <span className="meta-label">Created On</span>
              <strong>{ev.createdAt || "—"}</strong>
            </div>
          </div>

          {renderCreatedEventPayoutStatus(ev)}

          {division === "upcoming" && (
            <div className="modal-actions-row" style={{ marginTop: "12px" }}>
              <button
                type="button"
                className="btn-danger"
                onClick={() => handleCancelUserCreatedEvent(ev)}
              >
                Cancel Event
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderCreatedEventGroup = (title, items, badgeLabel, badgeClass, emptyText) => (
    <div style={{ marginTop: "14px" }}>
      <h4 style={{ marginBottom: "8px" }}>
        {title} ({items.length})
      </h4>
      {items.length === 0 ? (
        <p className="empty-state">{emptyText}</p>
      ) : (
        <div className="my-tickets-list">
          {items.map((ev) => (
            <div
              key={ev.id}
              role="button"
              tabIndex={0}
              className="my-ticket-row"
              onClick={() => setSelectedCreatedEventId(ev.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setSelectedCreatedEventId(ev.id);
                }
              }}
            >
              <div className="my-ticket-main">
                <strong>{ev.title}</strong>
                <span>
                  {ev.category} • {ev.venue}
                </span>
                <span>
                  {ev.date} at {ev.time || "18:00"} • ₹{ev.price}
                  {ev.offerText ? ` • Offer: ${ev.offerText}` : ""}
                </span>
                {ev.createdAt && <small>Created on: {ev.createdAt}</small>}
                {renderCreatedEventPayoutStatus(ev)}
              </div>
              <div className="my-ticket-right">
                <span className={`status-badge ${badgeClass}`}>
                  {badgeLabel}
                </span>
                <small>Tap for details</small>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderCreatedEventsList = () => {
    const upcomingCreated = myCreatedEvents.filter(
      (ev) => getCreatedEventDivision(ev) === "upcoming"
    );
    const attendedCreated = myCreatedEvents.filter(
      (ev) => getCreatedEventDivision(ev) === "attended"
    );
    const cancelledCreated = myCreatedEvents.filter(
      (ev) => getCreatedEventDivision(ev) === "cancelled"
    );

    return (
      <div className="auth-subform">
        <p className="event-meta">
          Total Events Created by You: <strong>{myCreatedEvents.length}</strong>{" "}
          (Tap any event to view full details)
        </p>

        {renderCreatedEventGroup(
          "Upcoming Created Events",
          upcomingCreated,
          "UPCOMING",
          "status-upcoming",
          "No upcoming created events."
        )}

        {renderCreatedEventGroup(
          "Attended Created Events",
          attendedCreated,
          "ATTENDED",
          "status-attended",
          "No attended created events yet."
        )}

        {renderCreatedEventGroup(
          "Cancelled Created Events",
          cancelledCreated,
          "CANCELLED",
          "status-canceled",
          "No cancelled created events."
        )}
      </div>
    );
  };

  const handleWalletRefundBeforeDelete = () => {
    setWalletRefundInitiated(true);
    setDeleteError("");
    showToast(
      `Refund of ₹${walletBalance} will be initiated within 4 working days to your Bank account through your original payment gateway.`
    );
  };

  const handleSendDeleteOtp = () => {
    if (!currentUser) return;
    if (walletBalance > 0 && !walletRefundInitiated) {
      setDeleteError(
        `Wallet balance ₹${walletBalance} is present. Please click Refund first so refund is initiated within 4 working days to your Bank account through your original payment gateway.`
      );
      return;
    }
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    setDeleteOtpSent(otp);
    setDeleteError("");
    showToast(
      `Deletion OTP ${otp} sent to mobile ${currentUser.mobile} (WhatsApp & SMS) and email ${currentUser.email}.`
    );
  };

  const handleConfirmAccountDeletion = async (e) => {
   e.preventDefault();
   if (!deleteOtpSent) {
     setDeleteError(
      "OTP verification is mandatory. Click Send Deletion OTP first."
     );
     return;
    }
    if (deleteOtpInput.trim() !== deleteOtpSent) {
      setDeleteError(
      "Invalid OTP. Account deletion cannot proceed without valid OTP verification."
      );
      return;
    }
    if (walletBalance > 0 && !walletRefundInitiated) {
      setDeleteError(
      "Please initiate wallet refund before final account deletion."
       );
       return;
    }
    setActiveModal(null);
    await onDeleteAccount?.();
  };
  const activeEvents = events.filter((ev) => !isCreatedEventCancelled(ev));

  const cityEvents = activeEvents.filter(
    (event) => selectedCity === "All Cities" || event.city === selectedCity
  );

  const categoriesWithCounts = EVENT_CATEGORIES.map((cat) => ({
    ...cat,
    count: cityEvents.filter((event) => event.category === cat.name).length
  }));

  const visibleCategories =
    selectedCity === "All Cities"
      ? categoriesWithCounts
      : categoriesWithCounts.filter((cat) => cat.count > 0);

  const upcomingBookedTickets = tickets.filter((t) =>
    canManageUpcomingTicketActions(t)
  );

  const eligibleFoodTickets = tickets.filter((t) => {
    const status = getTicketStatus(t);
    return (
      (status === "upcoming" || status === "live") && !hasFiledComplaint(t)
    );
  });

  const isShowingEvents = Boolean(
    selectedCategory ||
      searchQuery.trim() ||
      selectedEventDate ||
      bottomFilter !== "all"
  );

  const filteredEvents = cityEvents.filter((event) => {
    const matchesSearch =
      !searchQuery.trim() ||
      event.title.toLowerCase().includes(searchQuery.trim().toLowerCase());
    const matchesCategory =
      !selectedCategory || event.category === selectedCategory;

    const matchesSelectedDate =
      !selectedEventDate ||
      (isFutureEvent(event) && event.date === selectedEventDate);

    let matchesBottom = true;
    if (bottomFilter === "offers") matchesBottom = Boolean(event.offerText);
    if (bottomFilter === "popular") matchesBottom = event.isPopular;

    return (
      matchesSearch && matchesCategory && matchesSelectedDate && matchesBottom
    );
  });

  const handleBackToCategories = () => {
    setSelectedCategory(null);
    setSearchQuery("");
    setSelectedEventDate("");
    setDateInputType("text");
    setBottomFilter("all");
  };

  const handleCityChange = (city) => {
    setSelectedCity(city);
    setSelectedCategory(null);
  };

  const handleOpenBooking = (event) => {
    if (!currentUser) {
      showToast("Please log in to book tickets.");
      return;
    }
    const offerInfo = parseEventOfferDiscount(event.price, event.offerText);
    setBookingEvent({
      ...event,
      originalPrice: event.price,
      price: offerInfo.discountedPrice,
      offerDiscountAmount: offerInfo.discountAmount,
      couponApplied: offerInfo.couponCode
    });
  };

  const handleProfileSave = (e) => {
    e.preventDefault();
    if (!/^\d{10}$/.test(profileForm.mobile.trim())) {
      showToast("Enter a valid 10-digit mobile number.");
      return;
    }
    onUpdateProfile({
      fullName: profileForm.fullName.trim(),
      mobile: profileForm.mobile.trim(),
      email: profileForm.email.trim(),
      dob: profileForm.dob
    });
    setIsEditingProfile(false);
    showToast("Personal information updated successfully.");
  };

  const handleWalletDepositSubmit = (e) => {
    e.preventDefault();
    const amount = Number(depositAmount);
    if (!amount || amount < 10) {
      showToast("Enter a valid deposit amount (minimum ₹10).");
      return;
    }
    onDepositWallet(amount, depositGateway, depositRef.trim());
    setDepositAmount("");
    setDepositRef("");
    showToast(
      `₹${amount} added to your Make My Event Wallet via ${depositGateway}.`
    );
  };

  const chosenCab =
    CAB_OPTIONS.find((c) => c.id === selectedCabId) || CAB_OPTIONS[0];
  const cabBaseFare = chosenCab.fare;
  const cabProcessingCharges = Math.round(cabBaseFare * 0.05);
  const cabTax = Math.round(cabBaseFare * 0.07);
  const cabGrandTotal = cabBaseFare + cabProcessingCharges + cabTax;

  const handleConfirmCabBooking = (e) => {
    e.preventDefault();
    if (!cabPickup.trim()) {
      setCabError(
        "Please enter your pickup address or landmark or use current location."
      );
      return;
    }
    if (!cabTripDate || !cabTripTime) {
      setCabError("Please select pickup date and time.");
      return;
    }
    if (
      cabPayMethod === "Make My Event Wallet" &&
      walletBalance < cabGrandTotal
    ) {
      setCabError(`Insufficient Wallet Balance (₹${walletBalance}).`);
      return;
    }
    if (cabPayMethod !== "Make My Event Wallet" && !cabPayDetail.trim()) {
      setCabError(`Please enter your ${cabPayMethod} details to pay.`);
      return;
    }

    const now = new Date();
    const tripRecord = {
      tripId: `CAB-${Math.floor(100000 + Math.random() * 900000)}`,
      ticketNumber: cabModalTicket.ticketNumber,
      eventTitle: cabModalTicket.eventTitle,
      pickupLocation: cabPickup.trim(),
      dropLocation: `${cabModalTicket.venue}, ${cabModalTicket.city}`,
      vehicleType: chosenCab.type,
      vehicleClass: chosenCab.vehicleClass,
      seats: chosenCab.seats,
      tripDate: cabTripDate,
      tripTime: cabTripTime,
      baseFare: cabBaseFare,
      processingCharges: cabProcessingCharges,
      tax: cabTax,
      totalFare: cabGrandTotal,
      paymentMethod: cabPayMethod,
      bookedAt: now.toLocaleString("en-IN"),
      cancelled: false
    };

    onBookCab(tripRecord, cabPayMethod === "Make My Event Wallet");
    setLatestCabReceipt(tripRecord);
    setCabError("");
    showToast(
      `Cab booked (${tripRecord.tripId})! Details sent via WhatsApp/SMS & Email.`
    );
  };

  const handleCancelCabTrip = (trip) => {
    onCancelCab(trip.tripId);
    showToast(
      `Cab trip ${trip.tripId} cancelled.${
        trip.paymentMethod === "Make My Event Wallet"
          ? ` ₹${trip.totalFare} refunded to Wallet.`
          : ""
      }`
    );
  };

  const handleConfirmCancellation = () => {
    if (!selectedCancelReason) return;
    if (!canManageUpcomingTicketActions(cancelModalTicket)) {
      setCancelModalTicket(null);
      setSelectedCancelReason("");
      return;
    }
    const info = calculateCancellationRefund(cancelModalTicket);
    onCancelTicket(
      cancelModalTicket.ticketNumber,
      info.percent,
      info.amount,
      selectedCancelReason
    );
    showToast(
      `Ticket ${cancelModalTicket.ticketNumber} cancelled. ₹${info.amount} (${info.percent}%) refunded to Wallet.`
    );
    setCancelModalTicket(null);
    setSelectedCancelReason("");
  };

  const handleVerifyFoodTicket = (e) => {
    e.preventDefault();
    const code = foodTicketInput.trim().toUpperCase();
    const match = tickets.find((t) => t.ticketNumber.toUpperCase() === code);
    if (!match) {
      setFoodError(
        "Ticket number not found. Please check your booked tickets."
      );
      return;
    }
    if (hasFiledComplaint(match)) {
      setFoodError(
        "Food ordering is disabled for tickets with a filed or resolved complaint."
      );
      return;
    }
    const status = getTicketStatus(match);
    if (status !== "upcoming" && status !== "live") {
      setFoodError(
        `Food ordering is only allowed for Upcoming or Live events. This ticket is ${status.toUpperCase()}.`
      );
      return;
    }
    setFoodError("");
    setVerifiedFoodTicket(match);
  };

  const updateFoodQty = (itemId, delta) => {
    setFoodCart((prev) => {
      const next = (prev[itemId] || 0) + delta;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[itemId];
        return copy;
      }
      return { ...prev, [itemId]: next };
    });
  };

  const selectedFoodItems = FOOD_MENU.filter(
    (item) => foodCart[item.id] > 0
  ).map((item) => ({
    ...item,
    qty: foodCart[item.id],
    lineTotal: item.price * foodCart[item.id]
  }));

  const foodTotalQty = selectedFoodItems.reduce(
    (sum, item) => sum + item.qty,
    0
  );
  const foodSubtotal = selectedFoodItems.reduce(
    (sum, item) => sum + item.lineTotal,
    0
  );
  const foodGst = Math.round(foodSubtotal * 0.05);
  const foodGrandTotal = foodSubtotal + foodGst;

  const handleFoodPayment = (e) => {
    e.preventDefault();
    if (selectedFoodItems.length === 0) {
      setFoodError("Add at least one food item to place an order.");
      return;
    }
    if (
      foodPayMethod === "Make My Event Wallet" &&
      walletBalance < foodGrandTotal
    ) {
      setFoodError(`Insufficient Wallet balance (₹${walletBalance}).`);
      return;
    }
    if (foodPayMethod !== "Make My Event Wallet" && !foodPayDetail.trim()) {
      setFoodError(`Enter your ${foodPayMethod} details to pay.`);
      return;
    }

    const now = new Date();
    const orderRecord = {
      billId: `FOOD-${Math.floor(100000 + Math.random() * 900000)}`,
      ticketNumber: verifiedFoodTicket.ticketNumber,
      eventTitle: verifiedFoodTicket.eventTitle,
      items: selectedFoodItems,
      totalQuantity: foodTotalQty,
      subtotal: foodSubtotal,
      gst: foodGst,
      grandTotal: foodGrandTotal,
      paymentMethod: foodPayMethod,
      orderedDate: now.toLocaleDateString("en-IN"),
      orderedTime: now.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit"
      }),
      orderedAt: now.toLocaleString("en-IN")
    };

    onCompleteFoodOrder(orderRecord, foodPayMethod === "Make My Event Wallet");
    setLatestFoodBill(orderRecord);
    setFoodCart({});
    setFoodError("");
    showToast(
      "Food payment successful! Bill sent via WhatsApp/SMS & Email and saved in Records."
    );
  };

  const handleCreateEventSubmit = (e) => {
    e.preventDefault();
    onCreateEvent({
      id: Date.now(),
      title: newEvent.title.trim(),
      category: newEvent.category,
      city: newEvent.city,
      venue: newEvent.venue.trim(),
      date: newEvent.date,
      time: newEvent.time || "18:00",
      price: Number(newEvent.price),
      offerText: newEvent.offerText.trim(),
      isPopular: false,
      isUpcoming: true,
      cancelled: false
    });
    setNewEvent({
      title: "",
      category: EVENT_CATEGORIES[0].name,
      city: selectedCity !== "All Cities" ? selectedCity : "Bengaluru",
      venue: "",
      date: "",
      time: "18:00",
      price: "",
      offerText: ""
    });
    showToast(
      "Your event has been saved to your Create Event records and published."
    );
  };

  const handleSupportSubmit = (e) => {
    e.preventDefault();
    const trimmed = supportMsg.trim();
    if (!trimmed) return;
    if (currentUser && onFileTicketComplaint) {
      const targetTicket = eligibleFoodTickets[0] || tickets[0];
      if (targetTicket) {
        onFileTicketComplaint(targetTicket.ticketNumber, {
          category: "GENERAL",
          subject: `Support Query (${targetTicket.ticketNumber})`,
          message: trimmed
        });
      }
    }
    setSupportMsg("");
    setActiveModal(null);
    showToast("Support ticket submitted. Our team will contact you shortly.");
  };

  const getTicketStatusText = (ticket, status) => {
    const p = ticket.memberCount === 1 ? "person" : "persons";
    if (status === "live") return `${ticket.memberCount} ${p} attending (Live)`;
    if (status === "upcoming") return `${ticket.memberCount} ${p} going to attend`;
    if (status === "attended") return `${ticket.memberCount} ${p} attended`;
    return `${ticket.memberCount} ${p} not attending (Cancelled)`;
  };

  const getEventsHeading = () => {
    if (bottomFilter === "upcoming") return "Your Booked Upcoming Events";
    const dateSuffix = selectedEventDate ? ` on ${selectedEventDate}` : "";
    if (selectedCategory) {
      return `${selectedCategory}${
        selectedCity !== "All Cities" ? ` in ${selectedCity}` : ""
      }${dateSuffix}`;
    }
    if (bottomFilter === "offers") return `Best Offer Events${dateSuffix}`;
    if (bottomFilter === "popular") return `Most Popular Events${dateSuffix}`;
    if (searchQuery.trim()) {
      return `Search Results for "${searchQuery.trim()}"${dateSuffix}`;
    }
    return `Future Events${dateSuffix}`;
  };

  return (
    <div className="dashboard">
      <header className="top-bar">
        <div className="top-bar-left">
          <button
            className="hamburger-btn"
            aria-label="Open menu"
            onClick={() => setMenuOpen(true)}
          >
            ☰
          </button>
          <span
            className="top-brand"
            style={{ cursor: "pointer" }}
            onClick={handleBackToCategories}
          >
            Make My Event
          </span>
        </div>

        <div className="top-bar-controls">
          <input
            type="text"
            className="search-input"
            placeholder="Search event by name..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              if (bottomFilter === "upcoming") setBottomFilter("all");
            }}
          />

          <input
            type={dateInputType}
            className="search-input"
            placeholder="Date (dd/mm/yyyy)"
            aria-label="Filter future events by date"
            value={selectedEventDate}
            onFocus={() => setDateInputType("date")}
            onBlur={() => {
              if (!selectedEventDate) setDateInputType("text");
            }}
            onChange={(e) => {
              setSelectedEventDate(e.target.value);
              if (bottomFilter === "upcoming") setBottomFilter("all");
            }}
          />

          <select
            className="city-select"
            value={selectedCity}
            onChange={(e) => handleCityChange(e.target.value)}
          >
            <option value="All Cities">All Cities (India)</option>
            {INDIAN_CITIES.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
        </div>
      </header>

      <HamburgerMenu
        isOpen={menuOpen}
        onClose={() => setMenuOpen(false)}
        currentUser={currentUser}
        walletBalance={walletBalance}
        totalUsersCount={totalUsersCount}
        onSelectOption={openModal}
        onOpenSupportModal={onOpenSupportModal}
        onLogout={onLogout}
      />

      {toast && <div className="toast">{toast}</div>}

      <main className="main-content" style={{ paddingBottom: "160px" }}>
        {!isShowingEvents ? (
          <section className="category-home">
            <div className="section-heading">
              <h2>
                {selectedCity === "All Cities"
                  ? "Browse Event Categories"
                  : `Event Categories in ${selectedCity}`}
              </h2>
              <p>
                Select a category below to explore live events
                {selectedCity !== "All Cities"
                  ? ` happening in ${selectedCity}`
                  : " across India"}
                .
              </p>
            </div>

            {visibleCategories.length === 0 ? (
              <div className="city-empty-box">
                <h3>No events listed in {selectedCity} yet</h3>
                <p>
                  Switch back to All Cities to browse all categories, or host the
                  first event in {selectedCity}.
                </p>
                <div className="city-empty-actions">
                  <button
                    className="btn-primary"
                    onClick={() => setSelectedCity("All Cities")}
                  >
                    Show All Cities
                  </button>
                  <button
                    className="btn-outline"
                    onClick={() => {
                      setNewEvent((prev) => ({ ...prev, city: selectedCity }));
                      openModal("createEvent");
                    }}
                  >
                    Create Event in {selectedCity}
                  </button>
                </div>
              </div>
            ) : (
              <div className="category-photo-grid">
                {visibleCategories.map((category) => (
                  <button
                    key={category.name}
                    type="button"
                    className="category-photo-card"
                    style={{ backgroundImage: `url(${category.image})` }}
                    onClick={() => setSelectedCategory(category.name)}
                  >
                    <div className="category-card-overlay">
                      <span className="category-count-pill">
                        {category.count}{" "}
                        {category.count === 1 ? "Event" : "Events"}
                        {selectedCity !== "All Cities"
                          ? ` in ${selectedCity}`
                          : ""}
                      </span>
                      <div className="category-card-text">
                        <h3>{category.name}</h3>
                        <p>{category.tagline}</p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        ) : bottomFilter === "upcoming" ? (
          <section className="events-view">
            <div className="events-view-header">
              <button
                type="button"
                className="back-btn"
                onClick={handleBackToCategories}
              >
                ← Back to Categories
              </button>
              <h2>{getEventsHeading()}</h2>
            </div>

            {!currentUser ? (
              <div className="city-empty-box">
                <h3>Login Required</h3>
                <p>Please log in to view your booked upcoming events.</p>
              </div>
            ) : upcomingBookedTickets.length === 0 ? (
              <div className="city-empty-box">
                <h3>No Booked Upcoming Events</h3>
                <p>
                  You have no active upcoming tickets without a filed complaint.
                  Check My Tickets for any complaint status or browse categories
                  to book an event.
                </p>
                <button
                  className="btn-primary"
                  onClick={handleBackToCategories}
                >
                  Explore Categories
                </button>
              </div>
            ) : (
              <div className="events-grid">
                {upcomingBookedTickets.map((ticket) => (
                  <div key={ticket.ticketNumber} className="event-card">
                    <div className="event-card-image-wrap">
                      <img
                        src={getCategoryImage(ticket.category)}
                        alt={ticket.category}
                        className="event-card-img"
                      />
                      <span className="status-badge status-upcoming event-offer-float">
                        Upcoming
                      </span>
                    </div>
                    <div className="event-card-body">
                      <span className="event-badge">
                        Ticket: {ticket.ticketNumber}
                      </span>
                      <h3>{ticket.eventTitle}</h3>
                      <p className="event-meta">
                        {ticket.venue}, <strong>{ticket.city}</strong>
                      </p>
                      <p className="event-meta">
                        {ticket.date} at {ticket.time} • {ticket.memberCount}{" "}
                        {ticket.memberCount === 1 ? "Member" : "Members"}
                      </p>
                      <p className="event-meta">
                        Seats: <strong>{ticket.seatNumbers.join(", ")}</strong>
                      </p>

                      {canManageUpcomingTicketActions(ticket) && (
                        <div className="upcoming-card-actions">
                          <button
                            type="button"
                            className="btn-primary"
                            onClick={() => openCabBookingModal(ticket)}
                          >
                            Book Nearest Cab Service
                          </button>
                          <button
                            type="button"
                            className="btn-danger-outline"
                            onClick={() => openCancelModal(ticket)}
                          >
                            Cancel Booking
                          </button>
                        </div>
                      )}

                      {renderTicketComplaintsBlock(ticket)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        ) : (
          <section className="events-view">
            <div className="events-view-header">
              <button
                type="button"
                className="back-btn"
                onClick={handleBackToCategories}
              >
                ← Back to Categories
              </button>
              <h2>{getEventsHeading()}</h2>
            </div>

            <div className="events-grid">
              {filteredEvents.length === 0 ? (
                <p className="empty-state">
                  No future events match your current search, date, or filter.
                </p>
              ) : (
                filteredEvents.map((event) => {
                  const offerInfo = parseEventOfferDiscount(
                    event.price,
                    event.offerText
                  );
                  return (
                    <div key={event.id} className="event-card">
                      <div className="event-card-image-wrap">
                        <img
                          src={event.image || getCategoryImage(event.category)}
                          alt={event.category}
                          className="event-card-img"
                        />
                        {event.offerText && (
                          <span className="offer-badge event-offer-float">
                            {event.offerText}
                          </span>
                        )}
                      </div>
                      <div className="event-card-body">
                        <span className="event-badge">{event.category}</span>
                        <h3>{event.title}</h3>
                        <p className="event-meta">
                          Place:{" "}
                          <strong>
                            {event.venue}, {event.city}
                          </strong>
                        </p>
                        <p className="event-meta">
                          Date: <strong>{event.date}</strong> •{" "}
                          {event.time || "18:00"}
                        </p>
                        <div className="event-card-footer">
                          <span className="event-price">
                            ₹{offerInfo.discountedPrice}
                            {offerInfo.discountAmount > 0 && (
                              <small
                                style={{
                                  marginLeft: "6px",
                                  textDecoration: "line-through",
                                  opacity: 0.7
                                }}
                              >
                                ₹{event.price}
                              </small>
                            )}
                          </span>
                          <button
                            className="btn-primary btn-sm"
                            onClick={() => handleOpenBooking(event)}
                          >
                            Book Now
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        )}
      </main>

      <footer className="bottom-bar">
        <button
          className={`bottom-btn ${bottomFilter === "offers" ? "active" : ""}`}
          onClick={() => {
            setSelectedCategory(null);
            setSearchQuery("");
            setSelectedEventDate("");
            setDateInputType("text");
            setBottomFilter(bottomFilter === "offers" ? "all" : "offers");
          }}
        >
          Best Offer Events
        </button>
        <button
          className="bottom-btn"
          onClick={() => openModal("orderFood")}
        >
          Order Food
        </button>
        <button
          className={`bottom-btn ${bottomFilter === "popular" ? "active" : ""}`}
          onClick={() => {
            setSelectedCategory(null);
            setSearchQuery("");
            setSelectedEventDate("");
            setDateInputType("text");
            setBottomFilter(bottomFilter === "popular" ? "all" : "popular");
          }}
        >
          Most Popular Events
        </button>
        <button
          className={`bottom-btn ${bottomFilter === "upcoming" ? "active" : ""}`}
          onClick={() => {
            setSelectedCategory(null);
            setSearchQuery("");
            setSelectedEventDate("");
            setDateInputType("text");
            setBottomFilter(bottomFilter === "upcoming" ? "all" : "upcoming");
          }}
        >
          View Upcoming Events
        </button>
      </footer>

      {bookingEvent && (
        <BookingModal
          event={bookingEvent}
          currentUser={currentUser}
          walletBalance={walletBalance}
          onCompleteBooking={(ticket, paidViaWallet) => {
            onCompleteBooking(ticket, paidViaWallet);
            showToast(
              `Ticket ${ticket.ticketNumber} generated & sent via WhatsApp/SMS & Email.`
            );
          }}
          onClose={() => setBookingEvent(null)}
        />
      )}

      {activeModal && (
        <div className="modal-overlay" onClick={() => setActiveModal(null)}>
          <div
            className={`modal-box ${
              activeModal === "tickets" ||
              activeModal === "orderFood" ||
              activeModal === "records" ||
              activeModal === "createEvent"
                ? "modal-box-lg"
                : ""
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h2>
                {activeModal === "profile" && "Personal Information"}
                {activeModal === "wallet" && "Make My Event Wallet"}
                {activeModal === "tickets" &&
                  (activeReceiptTicket ? "Ticket Receipt" : "My Tickets")}
                {activeModal === "records" && "Cab, Food & Event Records"}
                {activeModal === "support" && "Customer Support"}
                {activeModal === "createEvent" && "Create an Event"}
                {activeModal === "orderFood" && "Order Venue Food"}
              </h2>
              <button
                className="close-btn"
                onClick={() => setActiveModal(null)}
              >
                ✕
              </button>
            </div>

            {activeModal === "profile" && (
              <div className="modal-body">
                {!currentUser ? (
                  <p>
                    You are browsing as a guest. Please log in to view or edit
                    your profile.
                  </p>
                ) : !isEditingProfile ? (
                  <div className="profile-details">
                    <p>
                      <strong>Full Name:</strong> {currentUser.fullName}
                    </p>
                    <p>
                      <strong>User ID:</strong> {currentUser.userId}
                    </p>
                    <p>
                      <strong>Mobile:</strong> {currentUser.mobile}
                    </p>
                    <p>
                      <strong>Email:</strong> {currentUser.email}
                    </p>
                    <p>
                      <strong>Date of Birth:</strong> {currentUser.dob}
                    </p>
                    <div
                      className="modal-actions-row"
                      style={{ marginTop: "10px" }}
                    >
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={() => setIsEditingProfile(true)}
                      >
                        Edit Details
                      </button>
                      <button
                        type="button"
                        className="btn-danger-outline"
                        onClick={() => {
                          setDeleteStepOpen((prev) => !prev);
                          setDeleteError("");
                        }}
                      >
                        Delete My Account
                      </button>
                    </div>

                    {deleteStepOpen && (
                      <div className="auth-subform" style={{ marginTop: "14px" }}>
                        {deleteError && (
                          <div className="alert error">{deleteError}</div>
                        )}
                        <div className="alert error">
                          Warning: Deleting your account may permanently remove
                          your past data, including booked events, ordered food
                          records, and cab booking records.
                        </div>

                        {walletBalance > 0 && (
                          <div className="event-mini-summary">
                            <p>
                              Current Wallet Balance:{" "}
                              <strong>₹{walletBalance}</strong>
                            </p>
                            {!walletRefundInitiated ? (
                              <button
                                type="button"
                                className="btn-primary"
                                onClick={handleWalletRefundBeforeDelete}
                              >
                                Refund Wallet Balance (₹{walletBalance})
                              </button>
                            ) : (
                              <p>
                                Refund of <strong>₹{walletBalance}</strong>{" "}
                                will be initiated within{" "}
                                <strong>4 working days</strong> to your{" "}
                                <strong>Bank account</strong> through your{" "}
                                <strong>original payment gateway</strong>.
                              </p>
                            )}
                          </div>
                        )}

                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={handleSendDeleteOtp}
                        >
                          {deleteOtpSent
                            ? "Resend OTP (WhatsApp/SMS & Email)"
                            : "Send OTP to Mobile (WhatsApp/SMS) & Email"}
                        </button>

                        {deleteOtpSent && (
                          <form
                            className="auth-subform"
                            onSubmit={handleConfirmAccountDeletion}
                          >
                            <label>
                              Enter OTP for Final Account Deletion
                              <input
                                type="text"
                                placeholder="Enter 6-digit OTP"
                                value={deleteOtpInput}
                                onChange={(e) =>
                                  setDeleteOtpInput(e.target.value)
                                }
                                required
                              />
                            </label>
                            <button type="submit" className="btn-danger">
                              Confirm Delete My Account
                            </button>
                          </form>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <form className="auth-subform" onSubmit={handleProfileSave}>
                    <label>
                      Full Name
                      <input
                        type="text"
                        value={profileForm.fullName}
                        onChange={(e) =>
                          setProfileForm({
                            ...profileForm,
                            fullName: e.target.value
                          })
                        }
                        required
                      />
                    </label>
                    <label>
                      Mobile Number
                      <input
                        type="tel"
                        maxLength={10}
                        value={profileForm.mobile}
                        onChange={(e) =>
                          setProfileForm({
                            ...profileForm,
                            mobile: e.target.value
                          })
                        }
                        required
                      />
                    </label>
                    <label>
                      Email Address
                      <input
                        type="email"
                        value={profileForm.email}
                        onChange={(e) =>
                          setProfileForm({
                            ...profileForm,
                            email: e.target.value
                          })
                        }
                        required
                      />
                    </label>
                    <label>
                      Date of Birth
                      <input
                        type="date"
                        value={profileForm.dob}
                        onChange={(e) =>
                          setProfileForm({
                            ...profileForm,
                            dob: e.target.value
                          })
                        }
                        required
                      />
                    </label>
                    <div className="modal-actions-row">
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => setIsEditingProfile(false)}
                      >
                        Cancel
                      </button>
                      <button type="submit" className="btn-primary">
                        Save Changes
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {activeModal === "wallet" && (
              <div className="modal-body auth-subform">
                {!currentUser ? (
                  <p>Please log in to access your wallet.</p>
                ) : (
                  <>
                    <div className="wallet-balance-card">
                      <span>Available Balance</span>
                      <h3>₹{walletBalance}</h3>
                    </div>

                    {walletBalance > 0 && (
                      <div className="event-mini-summary">
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={handleWalletRefundBeforeDelete}
                        >
                          Refund Wallet Balance to Bank
                        </button>
                        {walletRefundInitiated && (
                          <p style={{ marginTop: "8px" }}>
                            Refund of <strong>₹{walletBalance}</strong> will be
                            initiated within <strong>4 working days</strong> to
                            your <strong>Bank account</strong> through your{" "}
                            <strong>original payment gateway</strong>.
                          </p>
                        )}
                      </div>
                    )}

                    <form
                      className="auth-subform"
                      onSubmit={handleWalletDepositSubmit}
                    >
                      <h4>Deposit Money (Payment Gateway)</h4>
                      <div className="quick-amounts">
                        {[500, 1000, 2000, 5000].map((amt) => (
                          <button
                            key={amt}
                            type="button"
                            className="btn-secondary"
                            onClick={() => setDepositAmount(String(amt))}
                          >
                            +₹{amt}
                          </button>
                        ))}
                      </div>
                      <input
                        type="number"
                        min="10"
                        placeholder="Enter amount (₹)"
                        value={depositAmount}
                        onChange={(e) => setDepositAmount(e.target.value)}
                        required
                      />
                      <select
                        value={depositGateway}
                        onChange={(e) => setDepositGateway(e.target.value)}
                      >
                        <option value="UPI">UPI (GPay / PhonePe / Paytm)</option>
                        <option value="NetBanking">NetBanking</option>
                        <option value="Debit / Credit Card">
                          Debit / Credit Card
                        </option>
                      </select>
                      <input
                        type="text"
                        placeholder={
                          depositGateway === "UPI"
                            ? "Enter UPI ID (e.g. user@oksbi)"
                            : depositGateway === "NetBanking"
                            ? "Enter Bank Name"
                            : "Enter Card Number"
                        }
                        value={depositRef}
                        onChange={(e) => setDepositRef(e.target.value)}
                        required
                      />
                      <button type="submit" className="btn-primary">
                        Add Money to Wallet
                      </button>
                    </form>

                    {walletTransactions.length > 0 && (
                      <div className="wallet-history">
                        <h4>Recent Wallet Activity</h4>
                        <ul>
                          {walletTransactions.slice(0, 6).map((tx) => (
                            <li key={tx.id}>
                              <span>
                                <strong>{tx.note}</strong>
                                <small>{tx.date}</small>
                              </span>
                              <span
                                className={
                                  tx.type === "credit"
                                    ? "tx-credit"
                                    : "tx-debit"
                                }
                              >
                                {tx.type === "credit" ? "+" : "-"}₹{tx.amount}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {activeModal === "tickets" && (
              <div className="modal-body">
                {!currentUser ? (
                  <p>Please log in to view your tickets.</p>
                ) : activeReceiptTicket ? (
                  <div className="auth-subform">
                    <button
                      type="button"
                      className="back-btn"
                      onClick={() => setSelectedTicketReceipt(null)}
                    >
                      ← Back to My Tickets
                    </button>
                    <TicketReceipt
                      ticket={activeReceiptTicket}
                      showCustomerCare={false}
                    />
                    <div className="modal-actions-row">
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => downloadTicketPdf(activeReceiptTicket)}
                      >
                        Download Ticket PDF
                      </button>
                      {canManageUpcomingTicketActions(activeReceiptTicket) && (
                        <>
                          <button
                            type="button"
                            className="btn-primary"
                            onClick={() =>
                              openCabBookingModal(activeReceiptTicket)
                            }
                          >
                            Book Nearest Cab
                          </button>
                          <button
                            type="button"
                            className="btn-danger-outline"
                            onClick={() => openCancelModal(activeReceiptTicket)}
                          >
                            Cancel Booking
                          </button>
                        </>
                      )}
                    </div>
                    {renderTicketComplaintsBlock(activeReceiptTicket)}
                  </div>
                ) : tickets.length === 0 ? (
                  <p>No tickets booked yet.</p>
                ) : (
                  <div className="my-tickets-list">
                    {tickets.map((ticket) => {
                      const status = getTicketStatus(ticket);
                      const showTicketActions =
                        canManageUpcomingTicketActions(ticket);
                      return (
                        <div
                          key={ticket.ticketNumber}
                          role="button"
                          tabIndex={0}
                          className={`my-ticket-row status-row-${status}`}
                          style={{ flexWrap: "wrap", gap: "10px" }}
                          onClick={() => setSelectedTicketReceipt(ticket)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setSelectedTicketReceipt(ticket);
                            }
                          }}
                        >
                          <div
                            className="my-ticket-main"
                            style={{ flex: "1 1 220px", minWidth: 0 }}
                          >
                            <strong>{ticket.eventTitle}</strong>
                            <span>
                              {ticket.date} • {ticket.time} | {ticket.city}
                            </span>
                            <span className="my-ticket-members">
                              {getTicketStatusText(ticket, status)}
                            </span>
                            {ticket.cancelled && ticket.cancellationReason && (
                              <small style={{ color: "#fca5a5" }}>
                                Reason: {ticket.cancellationReason}
                              </small>
                            )}
                            {renderTicketComplaintsBlock(ticket)}
                          </div>
                          <div
                            className="my-ticket-right"
                            style={{ flexShrink: 0 }}
                          >
                            <span className={`status-badge status-${status}`}>
                              {status.toUpperCase()}
                            </span>
                            <small>{ticket.ticketNumber}</small>
                            {showTicketActions && (
                              <div className="ticket-row-actions">
                                <button
                                  type="button"
                                  className="btn-primary btn-xs"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openCabBookingModal(ticket);
                                  }}
                                >
                                  Book Cab
                                </button>
                                <button
                                  type="button"
                                  className="btn-danger-outline btn-xs"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openCancelModal(ticket);
                                  }}
                                >
                                  Cancel Booking
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {activeModal === "records" && (
              <div className="modal-body auth-subform">
                {!currentUser ? (
                  <p>
                    Please log in to view your cab, food, and created event
                    records.
                  </p>
                ) : (
                  <>
                    <div className="records-tabs">
                      <button
                        type="button"
                        className={`records-tab-btn ${
                          recordsTab === "cab" ? "active" : ""
                        }`}
                        onClick={() => {
                          setRecordsTab("cab");
                          setSelectedCabRecordId(null);
                          setSelectedFoodRecordId(null);
                          setSelectedCreatedEventId(null);
                        }}
                      >
                        Cab Booking Records ({cabBookings.length})
                      </button>
                      <button
                        type="button"
                        className={`records-tab-btn ${
                          recordsTab === "food" ? "active" : ""
                        }`}
                        onClick={() => {
                          setRecordsTab("food");
                          setSelectedCabRecordId(null);
                          setSelectedFoodRecordId(null);
                          setSelectedCreatedEventId(null);
                        }}
                      >
                        Food Order Records ({foodOrders.length})
                      </button>
                      <button
                        type="button"
                        className={`records-tab-btn ${
                          recordsTab === "createdEvents" ? "active" : ""
                        }`}
                        onClick={() => {
                          setRecordsTab("createdEvents");
                          setSelectedCabRecordId(null);
                          setSelectedFoodRecordId(null);
                          setSelectedCreatedEventId(null);
                        }}
                      >
                        Created Events ({myCreatedEvents.length})
                      </button>
                    </div>

                    {recordsTab === "cab" && (
                      <>
                        {selectedCabRecord ? (
                          (() => {
                            const status = getCabStatus(selectedCabRecord);
                            return (
                              <div className="auth-subform">
                                <button
                                  type="button"
                                  className="back-btn"
                                  onClick={() => setSelectedCabRecordId(null)}
                                >
                                  ← Back to Cab Records
                                </button>

                                <div className="receipt-card">
                                  <div className="modal-header">
                                    <div>
                                      <span className="receipt-brand">
                                        Cab Trip Details
                                      </span>
                                      <h3>{selectedCabRecord.eventTitle}</h3>
                                    </div>
                                    <span
                                      className={`status-badge status-${status}`}
                                    >
                                      {status.toUpperCase()}
                                    </span>
                                  </div>

                                  <div className="receipt-meta-grid">
                                    <div>
                                      <span className="meta-label">Trip ID</span>
                                      <strong>{selectedCabRecord.tripId}</strong>
                                    </div>
                                    <div>
                                      <span className="meta-label">
                                        Linked Ticket
                                      </span>
                                      <strong>
                                        {selectedCabRecord.ticketNumber}
                                      </strong>
                                    </div>
                                    <div>
                                      <span className="meta-label">
                                        Vehicle Type
                                      </span>
                                      <strong>
                                        {selectedCabRecord.vehicleType}
                                      </strong>
                                    </div>
                                    <div>
                                      <span className="meta-label">
                                        Vehicle Class
                                      </span>
                                      <strong>
                                        {selectedCabRecord.vehicleClass}
                                      </strong>
                                    </div>
                                    <div>
                                      <span className="meta-label">
                                        Trip Date &amp; Time
                                      </span>
                                      <strong>
                                        {selectedCabRecord.tripDate} at{" "}
                                        {selectedCabRecord.tripTime}
                                      </strong>
                                    </div>
                                    <div>
                                      <span className="meta-label">
                                        Payment Mode
                                      </span>
                                      <strong>
                                        {selectedCabRecord.paymentMethod}
                                      </strong>
                                    </div>
                                  </div>

                                  <div className="event-mini-summary">
                                    <p>
                                      <strong>Pickup:</strong>{" "}
                                      {selectedCabRecord.pickupLocation}
                                    </p>
                                    <p>
                                      <strong>Drop:</strong>{" "}
                                      {selectedCabRecord.dropLocation}
                                    </p>
                                    <p>
                                      <strong>Booked On:</strong>{" "}
                                      {selectedCabRecord.bookedAt}
                                    </p>
                                  </div>

                                  <div className="bill-table">
                                    <h4>Cab Fare Breakdown</h4>
                                    <div className="bill-row">
                                      <span>Base Cab Fare</span>
                                      <span>₹{selectedCabRecord.baseFare}</span>
                                    </div>
                                    <div className="bill-row">
                                      <span>Processing Charges (5%)</span>
                                      <span>
                                        ₹{selectedCabRecord.processingCharges}
                                      </span>
                                    </div>
                                    <div className="bill-row">
                                      <span>Taxes (7%)</span>
                                      <span>₹{selectedCabRecord.tax}</span>
                                    </div>
                                    <div className="bill-row bill-grand-total">
                                      <span>Total Fare</span>
                                      <span>
                                        ₹{selectedCabRecord.totalFare}
                                      </span>
                                    </div>
                                  </div>

                                  {status === "upcoming" && (
                                    <button
                                      type="button"
                                      className="btn-danger"
                                      onClick={() =>
                                        handleCancelCabTrip(selectedCabRecord)
                                      }
                                    >
                                      Cancel Trip
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })()
                        ) : cabBookings.length === 0 ? (
                          <p className="empty-state">
                            No cab bookings yet. Book a cab from My Tickets or
                            View Upcoming Events.
                          </p>
                        ) : (
                          <div className="my-tickets-list">
                            {cabBookings.map((cab) => {
                              const status = getCabStatus(cab);
                              return (
                                <div
                                  key={cab.tripId}
                                  role="button"
                                  tabIndex={0}
                                  className="my-ticket-row"
                                  onClick={() =>
                                    setSelectedCabRecordId(cab.tripId)
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter" || e.key === " ") {
                                      e.preventDefault();
                                      setSelectedCabRecordId(cab.tripId);
                                    }
                                  }}
                                >
                                  <div className="my-ticket-main">
                                    <strong>{cab.eventTitle}</strong>
                                    <span>
                                      {cab.vehicleType} ({cab.vehicleClass})
                                    </span>
                                    <span>
                                      {cab.tripDate} at {cab.tripTime} • Total:
                                      ₹{cab.totalFare}
                                    </span>
                                  </div>
                                  <div className="my-ticket-right">
                                    <span
                                      className={`status-badge status-${status}`}
                                    >
                                      {status.toUpperCase()}
                                    </span>
                                    <small>{cab.tripId}</small>
                                    {status === "upcoming" && (
                                      <button
                                        type="button"
                                        className="btn-danger-outline btn-xs"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleCancelCabTrip(cab);
                                        }}
                                      >
                                        Cancel Trip
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </>
                    )}

                    {recordsTab === "food" && (
                      <>
                        {selectedFoodRecord ? (
                          (() => {
                            const status = getFoodOrderStatus(
                              selectedFoodRecord,
                              tickets
                            );
                            const totalQty =
                              selectedFoodRecord.totalQuantity ??
                              selectedFoodRecord.items.reduce(
                                (sum, item) => sum + item.qty,
                                0
                              );
                            return (
                              <div className="auth-subform">
                                <button
                                  type="button"
                                  className="back-btn"
                                  onClick={() => setSelectedFoodRecordId(null)}
                                >
                                  ← Back to Food Records
                                </button>

                                <div className="receipt-card">
                                  <div className="modal-header">
                                    <div>
                                      <span className="receipt-brand">
                                        Food Order Details
                                      </span>
                                      <h3>{selectedFoodRecord.eventTitle}</h3>
                                    </div>
                                    <span
                                      className={`status-badge status-${status}`}
                                    >
                                      {status.toUpperCase()}
                                    </span>
                                  </div>

                                  <div className="receipt-meta-grid">
                                    <div>
                                      <span className="meta-label">Bill ID</span>
                                      <strong>
                                        {selectedFoodRecord.billId}
                                      </strong>
                                    </div>
                                    <div>
                                      <span className="meta-label">
                                        Ticket Number
                                      </span>
                                      <strong>
                                        {selectedFoodRecord.ticketNumber}
                                      </strong>
                                    </div>
                                    <div>
                                      <span className="meta-label">
                                        Order Date
                                      </span>
                                      <strong>
                                        {selectedFoodRecord.orderedDate ||
                                          selectedFoodRecord.orderedAt}
                                      </strong>
                                    </div>
                                    <div>
                                      <span className="meta-label">
                                        Order Time
                                      </span>
                                      <strong>
                                        {selectedFoodRecord.orderedTime ||
                                          selectedFoodRecord.orderedAt}
                                      </strong>
                                    </div>
                                    <div>
                                      <span className="meta-label">
                                        Total Quantity
                                      </span>
                                      <strong>{totalQty} Items</strong>
                                    </div>
                                    <div>
                                      <span className="meta-label">
                                        Payment Mode
                                      </span>
                                      <strong>
                                        {selectedFoodRecord.paymentMethod}
                                      </strong>
                                    </div>
                                  </div>

                                  <div className="bill-table">
                                    <h4>Items &amp; Fare Breakdown</h4>
                                    {selectedFoodRecord.items.map((item) => (
                                      <div key={item.id} className="bill-row">
                                        <span>
                                          {item.name} × {item.qty} (₹
                                          {item.price} each)
                                        </span>
                                        <span>₹{item.lineTotal}</span>
                                      </div>
                                    ))}
                                    <div className="bill-row">
                                      <span>Subtotal</span>
                                      <span>
                                        ₹{selectedFoodRecord.subtotal}
                                      </span>
                                    </div>
                                    <div className="bill-row">
                                      <span>GST (5%)</span>
                                      <span>₹{selectedFoodRecord.gst}</span>
                                    </div>
                                    <div className="bill-row bill-grand-total">
                                      <span>Grand Total Paid</span>
                                      <span>
                                        ₹{selectedFoodRecord.grandTotal}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })()
                        ) : foodOrders.length === 0 ? (
                          <p className="empty-state">
                            No food orders yet. Place an order from the Order
                            Food button at the bottom.
                          </p>
                        ) : (
                          <div className="my-tickets-list">
                            {foodOrders.map((ord) => {
                              const status = getFoodOrderStatus(ord, tickets);
                              const totalQty =
                                ord.totalQuantity ??
                                ord.items.reduce((s, i) => s + i.qty, 0);
                              return (
                                <div
                                  key={ord.billId}
                                  role="button"
                                  tabIndex={0}
                                  className="my-ticket-row"
                                  onClick={() =>
                                    setSelectedFoodRecordId(ord.billId)
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter" || e.key === " ") {
                                      e.preventDefault();
                                      setSelectedFoodRecordId(ord.billId);
                                    }
                                  }}
                                >
                                  <div className="my-ticket-main">
                                    <strong>{ord.eventTitle}</strong>
                                    <span>
                                      {totalQty}{" "}
                                      {totalQty === 1 ? "Item" : "Items"} •
                                      Total: ₹{ord.grandTotal}
                                    </span>
                                    <span>
                                      {ord.orderedDate
                                        ? `${ord.orderedDate} at ${ord.orderedTime}`
                                        : ord.orderedAt}
                                    </span>
                                  </div>
                                  <div className="my-ticket-right">
                                    <span
                                      className={`status-badge status-${status}`}
                                    >
                                      {status.toUpperCase()}
                                    </span>
                                    <small>{ord.billId}</small>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </>
                    )}

                    {recordsTab === "createdEvents" && (
                      <>
                        {selectedCreatedEvent ? (
                          renderCreatedEventDetail(selectedCreatedEvent)
                        ) : myCreatedEvents.length === 0 ? (
                          <p className="empty-state">
                            You have created 0 events so far. Open Create an
                            Event from the menu to host one.
                          </p>
                        ) : (
                          renderCreatedEventsList()
                        )}
                      </>
                    )}
                  </>
                )}
              </div>
            )}

            {activeModal === "support" && (
              <form
                className="modal-body auth-subform"
                onSubmit={handleSupportSubmit}
              >
                <p>
                  Helpline: <strong>1800-123-4567</strong> | Email:{" "}
                  <strong>support@makemyevent.in</strong>
                </p>
                <textarea
                  rows={4}
                  placeholder="Describe your issue or query..."
                  value={supportMsg}
                  onChange={(e) => setSupportMsg(e.target.value)}
                  required
                />
                <div className="modal-actions-row">
                  <button type="submit" className="btn-primary">
                    Submit Support Request
                  </button>
                  {onOpenSupportModal && (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => {
                        setActiveModal(null);
                        onOpenSupportModal();
                      }}
                    >
                      File Complaint
                    </button>
                  )}
                </div>
              </form>
            )}

            {activeModal === "createEvent" && (
              <div className="modal-body auth-subform">
                {!currentUser ? (
                  <p>Please log in first to create an event.</p>
                ) : selectedCreatedEvent ? (
                  renderCreatedEventDetail(selectedCreatedEvent)
                ) : (
                  <>
                    <form
                      className="auth-subform"
                      onSubmit={handleCreateEventSubmit}
                    >
                      <input
                        type="text"
                        placeholder="Event Name"
                        value={newEvent.title}
                        onChange={(e) =>
                          setNewEvent({ ...newEvent, title: e.target.value })
                        }
                        required
                      />
                      <select
                        value={newEvent.category}
                        onChange={(e) =>
                          setNewEvent({ ...newEvent, category: e.target.value })
                        }
                      >
                        {EVENT_CATEGORIES.map((cat) => (
                          <option key={cat.name} value={cat.name}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                      <select
                        value={newEvent.city}
                        onChange={(e) =>
                          setNewEvent({ ...newEvent, city: e.target.value })
                        }
                      >
                        {INDIAN_CITIES.map((city) => (
                          <option key={city} value={city}>
                            {city}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        placeholder="Venue Name"
                        value={newEvent.venue}
                        onChange={(e) =>
                          setNewEvent({ ...newEvent, venue: e.target.value })
                        }
                        required
                      />
                      <div className="form-row-2">
                        <input
                          type="date"
                          value={newEvent.date}
                          onChange={(e) =>
                            setNewEvent({ ...newEvent, date: e.target.value })
                          }
                          required
                        />
                        <input
                          type="time"
                          value={newEvent.time}
                          onChange={(e) =>
                            setNewEvent({ ...newEvent, time: e.target.value })
                          }
                          required
                        />
                      </div>
                      <input
                        type="number"
                        placeholder="Ticket Price (₹)"
                        min="0"
                        value={newEvent.price}
                        onChange={(e) =>
                          setNewEvent({ ...newEvent, price: e.target.value })
                        }
                        required
                      />
                      <input
                        type="text"
                        placeholder="Offer / Coupon (Optional, e.g. 15% OFF or COUPON SAVE200)"
                        value={newEvent.offerText}
                        onChange={(e) =>
                          setNewEvent({
                            ...newEvent,
                            offerText: e.target.value
                          })
                        }
                      />
                      <button type="submit" className="btn-primary">
                        Publish &amp; Save Event Record
                      </button>
                    </form>

                    <div style={{ marginTop: "16px" }}>
                      <h4>Your Created Events ({myCreatedEvents.length})</h4>
                      {myCreatedEvents.length === 0 ? (
                        <p className="empty-state">
                          No events created by you yet. Fill the form above to
                          save a new event record here.
                        </p>
                      ) : (
                        renderCreatedEventsList()
                      )}
                    </div>
                  </>
                )}
              </div>
            )}

            {activeModal === "orderFood" && (
              <div className="modal-body auth-subform">
                {!currentUser ? (
                  <p>Please log in to order venue food.</p>
                ) : latestFoodBill ? (
                  <div className="receipt-card">
                    <span className="receipt-brand">
                      Venue Food Bill — Paid
                    </span>
                    <h3>{latestFoodBill.eventTitle}</h3>
                    <p className="receipt-sub">
                      Bill ID: <strong>{latestFoodBill.billId}</strong> |
                      Ticket: <strong>{latestFoodBill.ticketNumber}</strong>
                    </p>
                    <p className="receipt-sub">
                      Date: <strong>{latestFoodBill.orderedDate}</strong> |
                      Time: <strong>{latestFoodBill.orderedTime}</strong> | Qty:{" "}
                      <strong>{latestFoodBill.totalQuantity}</strong>
                    </p>
                    <p className="receipt-sub">
                      Paid via <strong>{latestFoodBill.paymentMethod}</strong>
                    </p>
                    <div className="bill-table">
                      {latestFoodBill.items.map((item) => (
                        <div key={item.id} className="bill-row">
                          <span>
                            {item.name} × {item.qty}
                          </span>
                          <span>₹{item.lineTotal}</span>
                        </div>
                      ))}
                      <div className="bill-row">
                        <span>Subtotal</span>
                        <span>₹{latestFoodBill.subtotal}</span>
                      </div>
                      <div className="bill-row">
                        <span>GST (5%)</span>
                        <span>₹{latestFoodBill.gst}</span>
                      </div>
                      <div className="bill-row bill-grand-total">
                        <span>Grand Total Paid</span>
                        <span>₹{latestFoodBill.grandTotal}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => setActiveModal(null)}
                    >
                      Done
                    </button>
                  </div>
                ) : !verifiedFoodTicket ? (
                  <>
                    {foodError && <div className="alert error">{foodError}</div>}
                    <form
                      className="auth-subform"
                      onSubmit={handleVerifyFoodTicket}
                    >
                      <p className="event-meta">
                        Enter your Ticket Number for an{" "}
                        <strong>Upcoming</strong> or <strong>Live</strong> event
                        to order food.
                      </p>
                      <input
                        type="text"
                        placeholder="Enter Ticket Number (e.g. TKT-123456)"
                        value={foodTicketInput}
                        onChange={(e) => setFoodTicketInput(e.target.value)}
                        required
                      />
                      <button type="submit" className="btn-primary">
                        Verify Ticket Number
                      </button>
                    </form>

                    {eligibleFoodTickets.length > 0 && (
                      <div className="eligible-tickets-hint">
                        <span>Your eligible tickets (click to fill):</span>
                        <div className="eligible-pills">
                          {eligibleFoodTickets.map((t) => (
                            <button
                              key={t.ticketNumber}
                              type="button"
                              className="btn-secondary"
                              onClick={() => setFoodTicketInput(t.ticketNumber)}
                            >
                              {t.ticketNumber} ({getTicketStatus(t).toUpperCase()})
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <form className="auth-subform" onSubmit={handleFoodPayment}>
                    {foodError && <div className="alert error">{foodError}</div>}
                    <div className="event-mini-summary">
                      <p>
                        Ticket Verified:{" "}
                        <strong>{verifiedFoodTicket.ticketNumber}</strong>
                      </p>
                      <p>
                        Event: <strong>{verifiedFoodTicket.eventTitle}</strong>
                      </p>
                    </div>

                    <div className="food-list">
                      {FOOD_MENU.map((item) => (
                        <div key={item.id} className="food-item">
                          <div>
                            <strong>{item.name}</strong>
                            <p>₹{item.price}</p>
                          </div>
                          <div className="qty-controls">
                            <button
                              type="button"
                              className="btn-secondary btn-sm"
                              onClick={() => updateFoodQty(item.id, -1)}
                            >
                              -
                            </button>
                            <span>{foodCart[item.id] || 0}</span>
                            <button
                              type="button"
                              className="btn-primary btn-sm"
                              onClick={() => updateFoodQty(item.id, 1)}
                            >
                              +
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {selectedFoodItems.length > 0 && (
                      <>
                        <div className="bill-table">
                          <div className="bill-row">
                            <span>Food Subtotal ({foodTotalQty} items)</span>
                            <span>₹{foodSubtotal}</span>
                          </div>
                          <div className="bill-row">
                            <span>GST (5%)</span>
                            <span>₹{foodGst}</span>
                          </div>
                          <div className="bill-row bill-grand-total">
                            <span>Grand Total</span>
                            <span>₹{foodGrandTotal}</span>
                          </div>
                        </div>

                        <div className="payment-methods-box">
                          <h4>Payment Method</h4>
                          <div className="payment-options">
                            {[
                              "UPI",
                              "NetBanking",
                              "Credit / Debit Card",
                              "Make My Event Wallet"
                            ].map((method) => (
                              <button
                                key={method}
                                type="button"
                                className={`pay-option-btn ${
                                  foodPayMethod === method ? "active" : ""
                                }`}
                                onClick={() => {
                                  setFoodPayMethod(method);
                                  setFoodPayDetail("");
                                  setFoodError("");
                                }}
                              >
                                {method}
                                {method === "Make My Event Wallet" &&
                                  ` (₹${walletBalance})`}
                              </button>
                            ))}
                          </div>

                          {foodPayMethod !== "Make My Event Wallet" && (
                            <input
                              type="text"
                              placeholder={`Enter ${foodPayMethod} details`}
                              value={foodPayDetail}
                              onChange={(e) => setFoodPayDetail(e.target.value)}
                              required
                            />
                          )}
                        </div>

                        <button type="submit" className="btn-primary">
                          Pay ₹{foodGrandTotal} &amp; Generate Food Bill
                        </button>
                      </>
                    )}
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {cabModalTicket && (
        <div
          className="modal-overlay modal-overlay-top"
          onClick={() => setCabModalTicket(null)}
        >
          <div
            className="modal-box modal-box-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h2>
                {latestCabReceipt
                  ? "Cab Booking Confirmed"
                  : "Book Nearest Cab Service"}
              </h2>
              <button
                className="close-btn"
                onClick={() => setCabModalTicket(null)}
              >
                ✕
              </button>
            </div>

            <div className="modal-body auth-subform">
              {latestCabReceipt ? (
                <div className="receipt-card">
                  <div className="modal-header">
                    <div>
                      <span className="receipt-brand">Cab Trip Confirmed</span>
                      <h3>{latestCabReceipt.eventTitle}</h3>
                    </div>
                    <span className="status-badge status-upcoming">
                      UPCOMING
                    </span>
                  </div>

                  <div className="receipt-meta-grid">
                    <div>
                      <span className="meta-label">Trip ID</span>
                      <strong>{latestCabReceipt.tripId}</strong>
                    </div>
                    <div>
                      <span className="meta-label">Vehicle Type</span>
                      <strong>{latestCabReceipt.vehicleType}</strong>
                    </div>
                    <div>
                      <span className="meta-label">Vehicle Class</span>
                      <strong>{latestCabReceipt.vehicleClass}</strong>
                    </div>
                    <div>
                      <span className="meta-label">Date &amp; Time</span>
                      <strong>
                        {latestCabReceipt.tripDate} at{" "}
                        {latestCabReceipt.tripTime}
                      </strong>
                    </div>
                  </div>

                  <div className="event-mini-summary">
                    <p>
                      <strong>Pickup:</strong> {latestCabReceipt.pickupLocation}
                    </p>
                    <p>
                      <strong>Drop:</strong> {latestCabReceipt.dropLocation}
                    </p>
                    <p>
                      <strong>Payment Mode:</strong>{" "}
                      {latestCabReceipt.paymentMethod}
                    </p>
                  </div>

                  <div className="bill-table">
                    <div className="bill-row">
                      <span>Base Cab Fare</span>
                      <span>₹{latestCabReceipt.baseFare}</span>
                    </div>
                    <div className="bill-row">
                      <span>Processing Charges (5%)</span>
                      <span>₹{latestCabReceipt.processingCharges}</span>
                    </div>
                    <div className="bill-row">
                      <span>Taxes (7%)</span>
                      <span>₹{latestCabReceipt.tax}</span>
                    </div>
                    <div className="bill-row bill-grand-total">
                      <span>Total Fare Paid</span>
                      <span>₹{latestCabReceipt.totalFare}</span>
                    </div>
                  </div>

                  <div className="modal-actions-row">
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => {
                        setCabModalTicket(null);
                        openModal("records");
                      }}
                    >
                      View in Cab Records
                    </button>
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => setCabModalTicket(null)}
                    >
                      Done
                    </button>
                  </div>
                </div>
              ) : (
                <form
                  className="auth-subform"
                  onSubmit={handleConfirmCabBooking}
                >
                  {cabError && <div className="alert error">{cabError}</div>}

                  <div className="event-mini-summary">
                    <p>
                      <strong>Event:</strong> {cabModalTicket.eventTitle} (
                      {cabModalTicket.ticketNumber})
                    </p>
                    <p>
                      <strong>Drop Location:</strong> {cabModalTicket.venue},{" "}
                      {cabModalTicket.city}
                    </p>
                  </div>

                  <label>
                    Pickup Location
                    <input
                      type="text"
                      placeholder="Enter pickup address / landmark"
                      value={cabPickup}
                      onChange={(e) => setCabPickup(e.target.value)}
                      required
                    />
                  </label>

                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={handleUseCurrentLocation}
                    disabled={locatingCab}
                  >
                    {locatingCab
                      ? "Fetching Current Location..."
                      : "Use Current Location"}
                  </button>

                  <div className="form-row-2">
                    <label>
                      Trip Date
                      <input
                        type="date"
                        value={cabTripDate}
                        onChange={(e) => setCabTripDate(e.target.value)}
                        required
                      />
                    </label>
                    <label>
                      Pickup Time
                      <input
                        type="time"
                        value={cabTripTime}
                        onChange={(e) => setCabTripTime(e.target.value)}
                        required
                      />
                    </label>
                  </div>

                  <div>
                    <h4 style={{ marginBottom: "8px", fontSize: "0.92rem" }}>
                      Select Vehicle Type &amp; Class
                    </h4>
                    <div className="cab-options-list">
                      {CAB_OPTIONS.map((cab) => (
                        <button
                          key={cab.id}
                          type="button"
                          className={`cab-option-card ${
                            selectedCabId === cab.id ? "active" : ""
                          }`}
                          onClick={() => setSelectedCabId(cab.id)}
                        >
                          <div>
                            <strong>{cab.type}</strong>
                            <span className="cab-class-tag">
                              {cab.vehicleClass}
                            </span>
                            <p className="event-meta">
                              {cab.seats} • {cab.eta}
                            </p>
                          </div>
                          <strong className="cab-base-price">
                            ₹{cab.fare}
                          </strong>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="bill-table">
                    <h4>Cab Fare Breakdown</h4>
                    <div className="bill-row">
                      <span>
                        Base Fare ({chosenCab.type} — {chosenCab.vehicleClass})
                      </span>
                      <span>₹{cabBaseFare}</span>
                    </div>
                    <div className="bill-row">
                      <span>Processing Charges (5%)</span>
                      <span>₹{cabProcessingCharges}</span>
                    </div>
                    <div className="bill-row">
                      <span>Taxes (7%)</span>
                      <span>₹{cabTax}</span>
                    </div>
                    <div className="bill-row bill-grand-total">
                      <span>Total Payable</span>
                      <span>₹{cabGrandTotal}</span>
                    </div>
                  </div>

                  <div className="payment-methods-box">
                    <h4>Payment Method</h4>
                    <div className="payment-options">
                      {[
                        "UPI",
                        "NetBanking",
                        "Credit / Debit Card",
                        "Make My Event Wallet"
                      ].map((method) => (
                        <button
                          key={method}
                          type="button"
                          className={`pay-option-btn ${
                            cabPayMethod === method ? "active" : ""
                          }`}
                          onClick={() => {
                            setCabPayMethod(method);
                            setCabPayDetail("");
                            setCabError("");
                          }}
                        >
                          {method}
                          {method === "Make My Event Wallet" &&
                            ` (₹${walletBalance})`}
                        </button>
                      ))}
                    </div>

                    {cabPayMethod !== "Make My Event Wallet" && (
                      <input
                        type="text"
                        placeholder={`Enter ${cabPayMethod} details`}
                        value={cabPayDetail}
                        onChange={(e) => setCabPayDetail(e.target.value)}
                        required
                      />
                    )}
                  </div>

                  <button type="submit" className="btn-primary">
                    Pay ₹{cabGrandTotal} &amp; Confirm Cab
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {cancelModalTicket && (
        <div
          className="modal-overlay modal-overlay-top"
          onClick={() => {
            setCancelModalTicket(null);
            setSelectedCancelReason("");
          }}
        >
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Cancel Booking &amp; Refund Policy</h2>
              <button
                className="close-btn"
                onClick={() => {
                  setCancelModalTicket(null);
                  setSelectedCancelReason("");
                }}
              >
                ✕
              </button>
            </div>
            <div className="modal-body auth-subform">
              <p>
                Event: <strong>{cancelModalTicket.eventTitle}</strong> (
                {cancelModalTicket.date} at {cancelModalTicket.time})
              </p>

              <div className="policy-box">
                <h4>Cancellation Refund Policy</h4>
                <ul>
                  <li>
                    Within 3 hours before event starts:{" "}
                    <strong>0% refund</strong>
                  </li>
                  <li>
                    Before 8 hours of event start: <strong>40% refund</strong>
                  </li>
                  <li>
                    Before 1 day of event start: <strong>70% refund</strong>
                  </li>
                  <li>
                    Before 2 or more days of event start:{" "}
                    <strong>90% refund</strong>
                  </li>
                </ul>
              </div>

              {(() => {
                const refund = calculateCancellationRefund(cancelModalTicket);
                return (
                  <div className="refund-preview">
                    <p>
                      Applicable Tier: <strong>{refund.label}</strong>
                    </p>
                    <p>
                      Amount Paid:{" "}
                      <strong>₹{cancelModalTicket.grandTotal}</strong>
                    </p>
                    <p>
                      Refund to Wallet:{" "}
                      <strong>
                        ₹{refund.amount} ({refund.percent}%)
                      </strong>
                    </p>
                  </div>
                );
              })()}

              <div>
                <h4 style={{ marginBottom: "8px", fontSize: "0.92rem" }}>
                  Select a Reason for Cancellation (Required)
                </h4>
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {CANCELLATION_REASONS.map((reason) => (
                    <label
                      key={reason}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        padding: "8px 10px",
                        borderRadius: "8px",
                        border:
                          selectedCancelReason === reason
                            ? "1px solid #f97316"
                            : "1px solid #334155",
                        background:
                          selectedCancelReason === reason
                            ? "rgba(249, 115, 22, 0.12)"
                            : "rgba(15, 23, 42, 0.6)",
                        cursor: "pointer",
                        fontSize: "0.88rem"
                      }}
                    >
                      <input
                        type="radio"
                        name="cancellationReason"
                        value={reason}
                        checked={selectedCancelReason === reason}
                        onChange={() => setSelectedCancelReason(reason)}
                      />
                      <span>{reason}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="modal-actions-row">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setCancelModalTicket(null);
                    setSelectedCancelReason("");
                  }}
                >
                  Keep Ticket
                </button>
                <button
                  type="button"
                  className="btn-danger"
                  disabled={!selectedCancelReason}
                  style={{
                    opacity: selectedCancelReason ? 1 : 0.5,
                    cursor: selectedCancelReason ? "pointer" : "not-allowed"
                  }}
                  onClick={handleConfirmCancellation}
                >
                  Confirm Cancellation
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}