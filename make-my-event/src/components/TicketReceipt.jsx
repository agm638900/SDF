import { downloadDocumentAsPdf } from "../utils/notificationService";

const isFinder = (r, c) => {
  const inTopLeft = r < 7 && c < 7;
  const inTopRight = r < 7 && c >= 14;
  const inBottomLeft = r >= 14 && c < 7;
  if (!inTopLeft && !inTopRight && !inBottomLeft) return null;

  const lr = r >= 14 ? r - 14 : r;
  const lc = c >= 14 ? c - 14 : c;
  if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
  if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
  return false;
};

const buildQrCells = (seedText) => {
  const size = 21;
  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i += 1) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const cells = [];
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const finder = isFinder(r, c);
      if (finder !== null) {
        if (finder) cells.push({ r, c });
      } else {
        const mix = Math.imul(hash ^ (r * 31 + c * 17), 2654435761) >>> 0;
        if (mix % 2 === 0) cells.push({ r, c });
      }
    }
  }
  return { size, cells };
};

export default function TicketReceipt({ ticket, showCustomerCare = true }) {
  const qr = buildQrCells(`${ticket.ticketNumber}-${ticket.bookingId}`);

  const handleDownloadTicketPdf = () => {
    downloadDocumentAsPdf(
      `${ticket.ticketNumber}_Ticket.pdf`,
      `Event E-Ticket: ${ticket.eventTitle}`,
      [
        `Ticket Number: ${ticket.ticketNumber}   |   Booking ID: ${ticket.bookingId}`,
        `Event: ${ticket.eventTitle} (${ticket.category})`,
        `Venue: ${ticket.venue}, ${ticket.city}`,
        `Date & Time: ${ticket.date} at ${ticket.time}`,
        `Seat Numbers: ${ticket.seatNumbers.join(", ")}`,
        `Payment Mode: ${ticket.paymentMethod}`,
        `Attendees (${ticket.memberCount}):`,
        ...ticket.attendees.map(
          (m, i) => `  ${i + 1}. ${m.name} (Age ${m.age}) - ${m.phone}`
        ),
        `Base Fare: Rs. ${ticket.baseFare}`,
        `Tax (13%): Rs. ${ticket.tax}`,
        `Processing Charges: Rs. ${ticket.processingCharges}`,
        `Grand Total Paid: Rs. ${ticket.grandTotal}`
      ]
    );
  };

  return (
    <div className="receipt-card">
      <div className="receipt-top">
        <div>
          <span className="receipt-brand">MAKE MY EVENT — E-TICKET</span>
          <h3>{ticket.eventTitle}</h3>
          <p className="receipt-sub">
            {ticket.date} at {ticket.time}
          </p>
          <p className="receipt-sub">{ticket.venue}</p>
        </div>

        <div className="qr-box">
          <svg
            viewBox={`0 0 ${qr.size} ${qr.size}`}
            className="qr-svg"
            role="img"
            aria-label={`QR Code for ${ticket.ticketNumber}`}
          >
            <rect width={qr.size} height={qr.size} fill="#ffffff" />
            {qr.cells.map((cell) => (
              <rect
                key={`${cell.r}-${cell.c}`}
                x={cell.c}
                y={cell.r}
                width={1}
                height={1}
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

      <div className="receipt-members">
        <h4>Attendees ({ticket.memberCount})</h4>
        <ul>
          {ticket.attendees.map((member, idx) => (
            <li key={idx}>
              <span>
                {member.name} (Age {member.age}) • {member.phone}
              </span>
              <strong>Seat {ticket.seatNumbers[idx]}</strong>
            </li>
          ))}
        </ul>
      </div>

      <div className="bill-table">
        <div className="bill-row">
          <span>
            Base Fare ({ticket.memberCount} × ₹{ticket.pricePerPerson})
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
          <span>Grand Total Paid</span>
          <span>₹{ticket.grandTotal}</span>
        </div>
      </div>

      <div className="receipt-dispatch">
        Ticket & PDF dispatched via WhatsApp & SMS to{" "}
        <strong>{ticket.sentToMobile}</strong> and Email to{" "}
        <strong>{ticket.sentToEmail}</strong>.
      </div>

      <button
        type="button"
        className="btn-secondary"
        onClick={handleDownloadTicketPdf}
      >
        Download Ticket PDF
      </button>

      {showCustomerCare && (
        <div className="receipt-care">
          Customer Care Helpline: <strong>1800-123-4567</strong> | Email:{" "}
          <strong>support@makemyevent.in</strong>
        </div>
      )}
    </div>
  );
}