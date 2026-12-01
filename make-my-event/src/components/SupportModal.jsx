import { useState } from "react";

export default function SupportModal({
  isOpen,
  onClose,
  currentUser,
  tickets,
  cabBookings,
  foodOrders,
  supportTickets,
  onCreateSupportTicket,
  onReplySupportTicket
}) {
  const [category, setCategory] = useState("TICKET_ISSUE");
  const [bookingRef, setBookingRef] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [replyTextById, setReplyTextById] = useState({});

  if (!isOpen || !currentUser) return null;

  const mySupportTickets = (supportTickets || []).filter(
    (t) => t.userId === currentUser.userId
  );

  const refOptions = [
    ...(tickets || []).map((t) => `${t.ticketNumber} (${t.eventTitle})`),
    ...(cabBookings || []).map((c) => `${c.tripId} (${c.vehicleType})`),
    ...(foodOrders || []).map((f) => `${f.billId} (${f.eventTitle})`)
  ];

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    onCreateSupportTicket({
      category,
      bookingRef,
      subject: subject.trim(),
      initialMessage: message.trim()
    });
    setSubject("");
    setMessage("");
    setBookingRef("");
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(2, 6, 23, 0.8)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
        padding: "16px"
      }}
    >
      <div
        style={{
          background: "#0f172a",
          color: "#f8fafc",
          border: "1px solid #334155",
          borderRadius: "14px",
          width: "100%",
          maxWidth: "680px",
          maxHeight: "88vh",
          overflowY: "auto",
          padding: "20px"
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderBottom: "1px solid #334155",
            paddingBottom: "12px",
            marginBottom: "16px"
          }}
        >
          <h2 style={{ margin: 0, fontSize: "1.25rem" }}>
            Help & Support Chat
          </h2>
          <button
            onClick={onClose}
            style={{
              background: "#1e293b",
              color: "#f8fafc",
              border: "1px solid #475569",
              borderRadius: "8px",
              padding: "6px 12px",
              cursor: "pointer"
            }}
          >
            Close
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ marginBottom: "24px" }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: "10px",
              marginBottom: "10px"
            }}
          >
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              style={{
                padding: "9px",
                borderRadius: "8px",
                background: "#1e293b",
                color: "#f8fafc",
                border: "1px solid #475569"
              }}
            >
              <option value="TICKET_ISSUE">Event Ticket Issue</option>
              <option value="CAB_DELAY">Cab / Pickup Issue</option>
              <option value="FOOD_ISSUE">Venue Food Issue</option>
              <option value="REFUND_QUERY">Wallet / Refund Query</option>
              <option value="GENERAL">General Inconvenience</option>
            </select>

            <select
              value={bookingRef}
              onChange={(e) => setBookingRef(e.target.value)}
              style={{
                padding: "9px",
                borderRadius: "8px",
                background: "#1e293b",
                color: "#f8fafc",
                border: "1px solid #475569"
              }}
            >
              <option value="">Link Booking (Optional)</option>
              {refOptions.map((ref) => (
                <option key={ref} value={ref}>
                  {ref}
                </option>
              ))}
            </select>
          </div>

          <input
            type="text"
            placeholder="Issue Subject (e.g. Seat mismatch / Cab arrived late)"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            required
            style={{
              width: "100%",
              boxSizing: "border-box",
              padding: "9px",
              borderRadius: "8px",
              background: "#1e293b",
              color: "#f8fafc",
              border: "1px solid #475569",
              marginBottom: "10px"
            }}
          />

          <textarea
            rows={3}
            placeholder="Describe the inconvenience so our Admin can rectify it..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            required
            style={{
              width: "100%",
              boxSizing: "border-box",
              padding: "9px",
              borderRadius: "8px",
              background: "#1e293b",
              color: "#f8fafc",
              border: "1px solid #475569",
              marginBottom: "10px"
            }}
          />

          <button
            type="submit"
            style={{
              padding: "9px 18px",
              borderRadius: "8px",
              border: "none",
              background: "#2563eb",
              color: "#fff",
              fontWeight: 600,
              cursor: "pointer"
            }}
          >
            Submit Complaint to Admin
          </button>
        </form>

        <h3 style={{ fontSize: "1.05rem", marginBottom: "10px" }}>
          My Support Conversations ({mySupportTickets.length})
        </h3>

        {mySupportTickets.length === 0 ? (
          <p style={{ color: "#94a3b8", fontSize: "0.9rem" }}>
            No complaints raised yet.
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {mySupportTickets.map((st) => (
              <div
                key={st.id}
                style={{
                  background: "#1e293b",
                  border: "1px solid #334155",
                  borderRadius: "10px",
                  padding: "12px"
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "6px"
                  }}
                >
                  <strong>{st.subject}</strong>
                  <span
                    style={{
                      fontSize: "0.75rem",
                      padding: "2px 8px",
                      borderRadius: "999px",
                      background:
                        st.status === "RESOLVED" ? "#166534" : "#92400e",
                      color: "#fff"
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
                    Admin Rectification: {st.resolutionNote}
                  </div>
                )}

                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "6px",
                    marginBottom: "8px"
                  }}
                >
                  {(st.messages || []).map((m, idx) => (
                    <div
                      key={idx}
                      style={{
                        background:
                          m.sender === "admin" ? "#1e3a8a" : "#0f172a",
                        padding: "7px 10px",
                        borderRadius: "8px",
                        fontSize: "0.86rem"
                      }}
                    >
                      <strong style={{ color: "#38bdf8" }}>
                        {m.sender === "admin" ? "Admin" : "You"}
                      </strong>{" "}
                      <span style={{ color: "#94a3b8", fontSize: "0.75rem" }}>
                        ({m.time})
                      </span>
                      : {m.text}
                    </div>
                  ))}
                </div>

                <div style={{ display: "flex", gap: "8px" }}>
                  <input
                    type="text"
                    placeholder="Reply to admin..."
                    value={replyTextById[st.id] || ""}
                    onChange={(e) =>
                      setReplyTextById((prev) => ({
                        ...prev,
                        [st.id]: e.target.value
                      }))
                    }
                    style={{
                      flex: 1,
                      padding: "7px 10px",
                      borderRadius: "8px",
                      background: "#0f172a",
                      color: "#f8fafc",
                      border: "1px solid #475569"
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const txt = (replyTextById[st.id] || "").trim();
                      if (!txt) return;
                      onReplySupportTicket(st.id, "user", txt);
                      setReplyTextById((prev) => ({ ...prev, [st.id]: "" }));
                    }}
                    style={{
                      padding: "7px 14px",
                      borderRadius: "8px",
                      background: "#2563eb",
                      color: "#fff",
                      border: "none",
                      cursor: "pointer"
                    }}
                  >
                    Send
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}