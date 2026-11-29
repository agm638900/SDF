import { useState } from "react";
import {
  downloadReceiptPdf,
  sendMultiChannelDispatch
} from "../utils/notificationService";
import TicketReceipt from "./TicketReceipt";

const PROCESSING_CHARGE = 49;

const generateSeats = (count) => {
  const rows = ["A", "B", "C", "D", "E", "F", "G"];
  const row = rows[Math.floor(Math.random() * rows.length)];
  const startSeat = Math.floor(Math.random() * 20) + 1;
  return Array.from({ length: count }, (_, idx) => `${row}-${startSeat + idx}`);
};

export default function BookingModal({
  event,
  currentUser,
  walletBalance,
  onCompleteBooking,
  onClose
}) {
  const [step, setStep] = useState("members");
  const [memberCount, setMemberCount] = useState(1);
  const [bookingForOther, setBookingForOther] = useState(false);
  const [attendees, setAttendees] = useState([
    {
      name: currentUser.fullName,
      age: "",
      phone: currentUser.mobile
    }
  ]);
  const [paymentMethod, setPaymentMethod] = useState("UPI");
  const [paymentDetail, setPaymentDetail] = useState("");
  const [error, setError] = useState("");
  const [confirmedTicket, setConfirmedTicket] = useState(null);

  const handleMemberCountChange = (count) => {
    setMemberCount(count);
    setAttendees((prev) => {
      const updated = [...prev];
      while (updated.length < count) {
        updated.push({ name: "", age: "", phone: "" });
      }
      return updated.slice(0, count);
    });
  };

  const handleToggleOther = (checked) => {
    setBookingForOther(checked);
    setAttendees((prev) => {
      const updated = [...prev];
      updated[0] = checked
        ? { name: "", age: "", phone: "" }
        : {
            name: currentUser.fullName,
            age: prev[0]?.age || "",
            phone: currentUser.mobile
          };
      return updated;
    });
  };

  const handleAttendeeChange = (index, field, value) => {
    setAttendees((prev) =>
      prev.map((att, idx) =>
        idx === index ? { ...att, [field]: value } : att
      )
    );
  };

  const baseFare = memberCount * event.price;
  const tax = Math.round(baseFare * 0.13);
  const grandTotal = baseFare + tax + PROCESSING_CHARGE;

  const handleProceedToCheckout = (e) => {
    e.preventDefault();
    setError("");
    for (let i = 0; i < attendees.length; i += 1) {
      const att = attendees[i];
      if (!att.name.trim()) {
        setError(`Enter full name for Member ${i + 1}.`);
        return;
      }
      const ageNum = Number(att.age);
      if (!ageNum || ageNum < 1 || ageNum > 120) {
        setError(`Enter a valid age for Member ${i + 1}.`);
        return;
      }
      if (!/^\d{10}$/.test(att.phone.trim())) {
        setError(`Enter a valid 10-digit phone number for Member ${i + 1}.`);
        return;
      }
    }
    setStep("checkout");
  };

  const handleConfirmPayment = async (e) => {
    e.preventDefault();
    setError("");

    if (
      paymentMethod === "Make My Event Wallet" &&
      walletBalance < grandTotal
    ) {
      setError(
        `Insufficient Wallet Balance (₹${walletBalance}). Please add money in Wallet or choose another payment method.`
      );
      return;
    }

    if (
      paymentMethod !== "Make My Event Wallet" &&
      !paymentDetail.trim()
    ) {
      setError(`Please enter your ${paymentMethod} details to pay.`);
      return;
    }

    const ticketNumber = `TKT-${Math.floor(100000 + Math.random() * 900000)}`;
    const bookingId = `BK-${Math.random()
      .toString(36)
      .substring(2, 8)
      .toUpperCase()}`;
    const seats = generateSeats(memberCount);

    const dispatch = await sendMultiChannelDispatch({
      mobile: currentUser.mobile,
      email: currentUser.email,
      subject: `Make My Event E-Ticket — ${event.title} (${ticketNumber})`,
      message: `Ticket Confirmed! Event: ${event.title} | Ticket No: ${ticketNumber} | Seats: ${seats.join(", ")} | Date: ${event.date} ${event.time || "18:00"} | Paid: Rs.${grandTotal}`
    });

    const ticket = {
      ticketNumber,
      bookingId,
      eventId: event.id,
      eventTitle: event.title,
      category: event.category,
      venue: event.venue,
      city: event.city,
      date: event.date,
      time: event.time || "18:00",
      memberCount,
      attendees: attendees.map((a) => ({
        name: a.name.trim(),
        age: Number(a.age),
        phone: a.phone.trim()
      })),
      seatNumbers: seats,
      pricePerPerson: event.price,
      baseFare,
      tax,
      processingCharges: PROCESSING_CHARGE,
      grandTotal,
      paymentMethod,
      bookedAt: new Date().toISOString(),
      sentToMobile: currentUser.mobile,
      sentToEmail: currentUser.email,
      whatsappUrl: dispatch.whatsappUrl,
      cancelled: false,
      refundPercent: 0,
      refundAmount: 0
    };

    onCompleteBooking(ticket, paymentMethod === "Make My Event Wallet");
    setConfirmedTicket(ticket);
    setStep("receipt");
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-box modal-box-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2>
            {step === "members" && `Book Tickets — ${event.title}`}
            {step === "checkout" && "Final Checkout"}
            {step === "receipt" && "Booking Confirmed"}
          </h2>
          <button className="close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        {error && <div className="alert error">{error}</div>}

        {step === "members" && (
          <form onSubmit={handleProceedToCheckout} className="modal-body">
            <div className="event-mini-summary">
              <p>
                <strong>{event.venue}</strong>, {event.city}
              </p>
              <p>
                {event.date} • {event.time || "18:00"} | Fare per person:{" "}
                <strong>₹{event.price}</strong>
              </p>
            </div>

            <div className="member-selector">
              <label>Number of Members (Max 6):</label>
              <div className="count-pills">
                {[1, 2, 3, 4, 5, 6].map((num) => (
                  <button
                    key={num}
                    type="button"
                    className={`pill-btn ${memberCount === num ? "active" : ""}`}
                    onClick={() => handleMemberCountChange(num)}
                  >
                    {num}
                  </button>
                ))}
              </div>
            </div>

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={bookingForOther}
                onChange={(e) => handleToggleOther(e.target.checked)}
              />
              <span>Booking for someone else</span>
            </label>

            <div className="attendees-list">
              {attendees.map((att, idx) => (
                <div key={idx} className="attendee-card">
                  <h4>Member {idx + 1} Details</h4>
                  <div className="attendee-grid">
                    <input
                      type="text"
                      placeholder="Full Name"
                      value={att.name}
                      onChange={(e) =>
                        handleAttendeeChange(idx, "name", e.target.value)
                      }
                      required
                    />
                    <input
                      type="number"
                      placeholder="Age"
                      min="1"
                      max="120"
                      value={att.age}
                      onChange={(e) =>
                        handleAttendeeChange(idx, "age", e.target.value)
                      }
                      required
                    />
                    <input
                      type="tel"
                      placeholder="10-digit Phone"
                      maxLength={10}
                      value={att.phone}
                      onChange={(e) =>
                        handleAttendeeChange(idx, "phone", e.target.value)
                      }
                      required
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="fare-preview-bar">
              <div>
                <span>
                  Base Fare ({memberCount} × ₹{event.price})
                </span>
                <strong>₹{baseFare}</strong>
              </div>
              <button type="submit" className="btn-primary">
                Proceed to Final Checkout
              </button>
            </div>
          </form>
        )}

        {step === "checkout" && (
          <form onSubmit={handleConfirmPayment} className="modal-body">
            <div className="bill-table">
              <h4>Final Price Breakdown</h4>
              <div className="bill-row">
                <span>
                  Event Fare ({memberCount} × ₹{event.price})
                </span>
                <span>₹{baseFare}</span>
              </div>
              <div className="bill-row">
                <span>Tax (13%)</span>
                <span>₹{tax}</span>
              </div>
              <div className="bill-row">
                <span>Processing Charges</span>
                <span>₹{PROCESSING_CHARGE}</span>
              </div>
              <div className="bill-row bill-grand-total">
                <span>Grand Total</span>
                <span>₹{grandTotal}</span>
              </div>
            </div>

            <div className="payment-methods-box">
              <h4>Select Payment Method</h4>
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
                      paymentMethod === method ? "active" : ""
                    }`}
                    onClick={() => {
                      setPaymentMethod(method);
                      setPaymentDetail("");
                      setError("");
                    }}
                  >
                    {method}
                    {method === "Make My Event Wallet" &&
                      ` (₹${walletBalance})`}
                  </button>
                ))}
              </div>

              {paymentMethod !== "Make My Event Wallet" && (
                <input
                  type="text"
                  placeholder={
                    paymentMethod === "UPI"
                      ? "Enter UPI ID (e.g. name@okaxis)"
                      : paymentMethod === "NetBanking"
                      ? "Enter Bank Name (e.g. SBI, HDFC)"
                      : "Enter 16-digit Card Number"
                  }
                  value={paymentDetail}
                  onChange={(e) => setPaymentDetail(e.target.value)}
                  required
                />
              )}
            </div>

            <div className="modal-actions-row">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setStep("members")}
              >
                ← Edit Members
              </button>
              <button type="submit" className="btn-primary">
                Pay ₹{grandTotal} & Generate Ticket
              </button>
            </div>
          </form>
        )}

        {step === "receipt" && confirmedTicket && (
          <div className="modal-body">
            <TicketReceipt ticket={confirmedTicket} showCustomerCare={true} />
            <div className="modal-actions-row" style={{ marginTop: "14px" }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={() =>
                  downloadReceiptPdf({
                    title: `${confirmedTicket.eventTitle} — E-Ticket`,
                    subtitle: `Ticket No: ${confirmedTicket.ticketNumber} | Booking ID: ${confirmedTicket.bookingId}`,
                    rows: [
                      [
                        "Venue & City",
                        `${confirmedTicket.venue}, ${confirmedTicket.city}`
                      ],
                      [
                        "Date & Time",
                        `${confirmedTicket.date} at ${confirmedTicket.time}`
                      ],
                      [
                        "Members & Seats",
                        `${confirmedTicket.memberCount} (${confirmedTicket.seatNumbers.join(", ")})`
                      ],
                      ["Base Fare", `₹${confirmedTicket.baseFare}`],
                      ["Tax (13%)", `₹${confirmedTicket.tax}`],
                      [
                        "Processing Charges",
                        `₹${confirmedTicket.processingCharges}`
                      ],
                      [
                        "Grand Total Paid",
                        `₹${confirmedTicket.grandTotal} (${confirmedTicket.paymentMethod})`
                      ]
                    ],
                    footerNote: `Dispatched via WhatsApp/SMS to +91-${confirmedTicket.sentToMobile} & Email to ${confirmedTicket.sentToEmail}`
                  })
                }
              >
                Download Ticket PDF
              </button>
              {confirmedTicket.whatsappUrl && (
                <a
                  href={confirmedTicket.whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-outline"
                  style={{ textDecoration: "none", textAlign: "center" }}
                >
                  Send on WhatsApp
                </a>
              )}
              <button
                type="button"
                className="btn-primary"
                onClick={onClose}
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}