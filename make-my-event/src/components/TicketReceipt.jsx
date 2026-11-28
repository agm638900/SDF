const buildQrCells = (seedText) => {
  const size = 21;
  const cells = [];

  const isFinder = (r, c) => {
    const topLeft = r < 7 && c < 7;
    const topRight = r < 7 && c >= size - 7;
    const bottomLeft = r >= size - 7 && c < 7;
    if (!topLeft && !topRight && !bottomLeft) return null;

    const lr = r >= size - 7 ? r - (size - 7) : r;
    const lc = c >= size - 7 ? c - (size - 7) : c;
    if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
    if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
    return false;
  };

  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i++) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const finder = isFinder(r, c);
      let dark = false;
      if (finder !== null) {
        dark = finder;
      } else {
        const val = Math.imul(hash ^ (r * 31 + c * 17), 2654435761);
        dark = (val >>> 0) % 2 === 0;
      }
      if (dark) {
        cells.push({ r, c });
      }
    }
  }
  return { size, cells };
};

export default function TicketReceipt({ ticket, showCustomerCare = true }) {
  const qr = buildQrCells(`${ticket.ticketNumber}-${ticket.bookingId}`);

  return (
    <div className="receipt-card">
      <div className="receipt-top">
        <div>
          <span className="receipt-brand">Make My Event — E-Ticket</span>
          <h3>{ticket.eventTitle}</h3>
          <p className="receipt-sub">
            {ticket.date} at {ticket.time}
          </p>
          <p className="receipt-sub">
            {ticket.venue}, {ticket.city}
          </p>
        </div>

        <div className="qr-box">
          <svg
            viewBox={`0 0 ${qr.size} ${qr.size}`}
            width="92"
            height="92"
            shapeRendering="crispEdges"
          >
            <rect width={qr.size} height={qr.size} fill="#ffffff" />
            {qr.cells.map((cell, idx) => (
              <rect
                key={idx}
                x={cell.c}
                y={cell.r}
                width="1"
                height="1"
                fill="#0f172a"
              />
            ))}
          </svg>
          <span>Scan at Entry</span>
        </div>
      </div>

      <div className="receipt-meta-grid">
        <div>
          <span className="meta-label">Ticket Number</span>
          <strong>{ticket.ticketNumber}</strong>
        </div>
        <div>
          <span className="meta-label">Booking ID</span>
          <strong>{ticket.bookingId}</strong>
        </div>
        <div>
          <span className="meta-label">Seat Numbers</span>
          <strong>{ticket.seatNumbers.join(", ")}</strong>
        </div>
        <div>
          <span className="meta-label">Payment Mode</span>
          <strong>{ticket.paymentMethod}</strong>
        </div>
      </div>

      <div className="receipt-section">
        <h4>Attendees ({ticket.memberCount})</h4>
        <ul className="attendee-summary-list">
          {ticket.attendees.map((member, idx) => (
            <li key={idx}>
              <span>
                <strong>{member.name}</strong> (Age {member.age}) • {member.phone}
              </span>
              <span className="seat-tag">{ticket.seatNumbers[idx]}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="receipt-section bill-table">
        <h4>Fare Breakdown</h4>
        <div className="bill-row">
          <span>
            Ticket Fare ({ticket.memberCount} × ₹{ticket.pricePerPerson})
          </span>
          <span>₹{ticket.baseFare}</span>
        </div>
        <div className="bill-row">
          <span>Tax (13%)</span>
          <span>₹{ticket.tax}</span>
        </div>
        <div className="bill-row">
          <span>Processing Charges</span>
          <span>₹{ticket.processingCharges}</span>
        </div>
        <div className="bill-row bill-grand-total">
          <span>Grand Total</span>
          <span>₹{ticket.grandTotal}</span>
        </div>
      </div>

      {ticket.cancelled && (
        <div className="alert error" style={{ marginBottom: 0 }}>
          Ticket Cancelled — Refund Processed: ₹{ticket.refundAmount || 0} (
          {ticket.refundPercent || 0}%)
        </div>
      )}

      <div className="dispatch-note">
        Ticket sent to registered mobile{" "}
        <strong>{ticket.sentToMobile}</strong> and email{" "}
        <strong>{ticket.sentToEmail}</strong>.
      </div>

      {showCustomerCare && (
        <div className="receipt-care-footer">
          <p>
            Customer Care Helpline: <strong>1800-123-4567</strong>
          </p>
          <p>
            Support Email: <strong>support@makemyevent.in</strong>
          </p>
        </div>
      )}
    </div>
  );
}