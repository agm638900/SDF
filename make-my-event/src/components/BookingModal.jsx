import { useState } from "react";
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
  const [bookingForOthers, setBookingForOthers] = useState(false);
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
  const [generatedTicket, setGeneratedTicket] = useState(null);

  const baseFare = memberCount * event.price;
  const tax = Math.round(baseFare * 0.13);
  const grandTotal = baseFare + tax + PROCESSING_CHARGE;

  const updateMemberCount = (nextCount) => {
    setMemberCount(nextCount);
    setAttendees((prev) => {
      const updated = [];
      for (let i = 0; i < nextCount; i++) {
        if (prev[i]) {
          updated.push(prev[i]);
        } else {
          updated.push({ name: "", age: "", phone: "" });
        }
      }
      return updated;
    });
  };

  const toggleBookingForOthers = (checked) => {
    setBookingForOthers(checked);
    setAttendees((prev) =>
      prev.map((member, idx) => {
        if (idx !== 0) return member;
        return checked
          ? { name: "", age: "", phone: "" }
          : { name: currentUser.fullName, age: member.age, phone: currentUser.mobile };
      })
    );
  };

  const updateAttendeeField = (index, field, value) => {
    setAttendees((prev) =>
      prev.map((m, idx) => (idx === index ? { ...m, [field]: value } : m))
    );
  };

  const handleProceedToCheckout = (e) => {
    e.preventDefault();
    for (let i = 0; i < attendees.length; i++) {
      const a = attendees[i];
      if (!a.name.trim() || !a.age || !/^\d{10}$/.test(a.phone.trim())) {
        setError(
          `Please enter valid Name, Age, and 10-digit Phone Number for Member ${i + 1}.`
        );
        return;
      }
    }
    setError("");
    setStep("checkout");
  };

  const handleConfirmPayment = (e) => {
    e.preventDefault();
    if (paymentMethod === "Make My Event Wallet" && walletBalance < grandTotal) {
      setError(
        `Insufficient Wallet Balance (₹${walletBalance}). Add money from the Wallet menu or choose another payment mode.`
      );
      return;
    }

    if (paymentMethod !== "Make My Event Wallet" && !paymentDetail.trim()) {
      setError(`Please enter your ${paymentMethod} details to continue.`);
      return;
    }

    const ticketNumber = `TKT-${Math.floor(100000 + Math.random() * 900000)}`;
    const bookingId = `BK-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    const seatNumbers = generateSeats(memberCount);
    const cleanedAttendees = attendees.map((a) => ({
      name: a.name.trim(),
      age: Number(a.age),
      phone: a.phone.trim()
    }));
    const alternateMobileUsed =
      cleanedAttendees.find((a) => a.phone !== currentUser.mobile)?.phone || null;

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
      attendees: cleanedAttendees,
      bookedByUserId: currentUser.userId,
      bookedByName: currentUser.fullName,
      bookedByMobile: currentUser.mobile,
      alternateMobileUsed,
      seatNumbers,
      pricePerPerson: event.price,
      baseFare,
      tax,
      processingCharges: PROCESSING_CHARGE,
      grandTotal,
      paymentMethod,
      bookedAt: new Date().toISOString(),
      sentToMobile: currentUser.mobile,
      sentToEmail: currentUser.email,
      cancelled: false,
      refundPercent: 0,
      refundAmount: 0
    };

    onCompleteBooking(ticket, paymentMethod === "Make My Event Wallet");
    setGeneratedTicket(ticket);
    setError("");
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

        <div className="modal-body">
          {error && <div className="alert error">{error}</div>}

          {step === "members" && (
            <form className="auth-subform" onSubmit={handleProceedToCheckout}>
              <div className="event-mini-summary">
                <p>
                  <strong>{event.venue}, {event.city}</strong>
                </p>
                <p>
                  {event.date} • {event.time || "18:00"} | Fare per person:{" "}
                  <strong>₹{event.price}</strong>
                </p>
              </div>

              <div className="member-count-bar">
                <span>Number of Members (Max 6):</span>
                <div className="member-pills">
                  {[1, 2, 3, 4, 5, 6].map((num) => (
                    <button
                      key={num}
                      type="button"
                      className={`count-pill ${memberCount === num ? "active" : ""}`}
                      onClick={() => updateMemberCount(num)}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>

              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={bookingForOthers}
                  onChange={(e) => toggleBookingForOthers(e.target.checked)}
                />
                <span>Booking for someone else</span>
              </label>

              <div className="attendee-forms">
                {attendees.map((member, idx) => (
                  <div key={idx} className="attendee-box">
                    <h4>Member {idx + 1} Details</h4>
                    <div className="attendee-inputs">
                      <input
                        type="text"
                        placeholder="Full Name"
                        value={member.name}
                        onChange={(e) =>
                          updateAttendeeField(idx, "name", e.target.value)
                        }
                        required
                      />
                      <input
                        type="number"
                        placeholder="Age"
                        min="1"
                        max="120"
                        value={member.age}
                        onChange={(e) =>
                          updateAttendeeField(idx, "age", e.target.value)
                        }
                        required
                      />
                      <input
                        type="tel"
                        placeholder="10-digit Phone"
                        maxLength={10}
                        value={member.phone}
                        onChange={(e) =>
                          updateAttendeeField(idx, "phone", e.target.value)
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
            <form className="auth-subform" onSubmit={handleConfirmPayment}>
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
                      {method === "Make My Event Wallet" && ` (₹${walletBalance})`}
                    </button>
                  ))}
                </div>

                {paymentMethod === "UPI" && (
                  <input
                    type="text"
                    placeholder="Enter UPI ID (e.g. name@okaxis)"
                    value={paymentDetail}
                    onChange={(e) => setPaymentDetail(e.target.value)}
                    required
                  />
                )}
                {paymentMethod === "NetBanking" && (
                  <select
                    value={paymentDetail}
                    onChange={(e) => setPaymentDetail(e.target.value)}
                    required
                  >
                    <option value="">Select Bank</option>
                    <option value="SBI">State Bank of India (SBI)</option>
                    <option value="HDFC">HDFC Bank</option>
                    <option value="ICICI">ICICI Bank</option>
                    <option value="Axis">Axis Bank</option>
                    <option value="Canara">Canara Bank</option>
                  </select>
                )}
                {paymentMethod === "Credit / Debit Card" && (
                  <input
                    type="text"
                    placeholder="Card Number (16 digits)"
                    maxLength={19}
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

          {step === "receipt" && generatedTicket && (
            <div className="auth-subform">
              <TicketReceipt ticket={generatedTicket} showCustomerCare={true} />
              <button type="button" className="btn-primary" onClick={onClose}>
                Done
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}