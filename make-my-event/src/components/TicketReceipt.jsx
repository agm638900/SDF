import { downloadReceiptAsPdf } from "../utils/notificationService";

const isFinder = (r, c) => {
  const inBox = (r0, c0) => r >= r0 && r < r0 + 7 && c >= c0 && c < c0 + 7;
  const onBorder = (r0, c0) =>
    r === r0 || r === r0 + 6 || c === c0 || c === c0 + 6;
  const inCore = (r0, c0) =>
    r >= r0 + 2 && r <= r0 + 4 && c >= c0 + 2 && c <= c0 + 4;

  const boxes = [
    [0, 0],
    [0, 14],
    [14, 0]
  ];
  for (const [r0, c0] of boxes) {
    if (inBox(r0, c0)) {
      return onBorder(r0, c0) || inCore(r0, c0);
    }
  }
  return null;
};

const buildQrCells = (seedText) => {
  const size = 21;
  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i++) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const cells = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const finder = isFinder(r, c);
      let dark = false;
      if (finder !== null) {
        dark = finder;
      } else {
        const mix = Math.imul(hash ^ (r * 31 + c * 17), 2654435761) >>> 0;
        dark = mix % 2 === 0;
      }
      if (dark) {
        cells.push({ r, c });
      }
    }
  }
  return { size, cells };
};

export default function TicketReceipt({ ticket, showCustomerCare = true }) {
  const qr = buildQrCells(
    `${ticket.ticketNumber}-${ticket.bookingId}-${ticket.seatNumbers.join(",")}`
  );

  const handleDownloadPdf = () => {
    downloadReceiptAsPdf({
      filename: `${ticket.ticketNumber}_MakeMyEvent_Ticket.pdf`,
      heading: "MAKE MY EVENT - CONFIRMED E-TICKET",
      subheading: `${ticket.eventTitle} | ${ticket.venue}, ${ticket.city}`,
      lines: [
        `Ticket Number: ${ticket.ticketNumber}   |   Booking ID: ${ticket.bookingId}`,
        `Date & Time: ${ticket.date} at ${ticket.time}`,
        `Seat Numbers: ${ticket.seatNumbers.join(", ")} (${ticket.memberCount} Members)`,
        `Attendees: ${ticket.attendees
          .map((a) => `${a.name} (Age ${a.age}, ${a.phone})`)
          .join("; ")}`,
        `Base Fare: Rs. ${ticket.baseFare}  |  Tax (13%): Rs. ${ticket.tax}  |  Processing: Rs. ${ticket.processingCharges}`,
        `Grand Total Paid: Rs. ${ticket.grandTotal} via ${ticket.paymentMethod}`,
        `Sent to Mobile (WhatsApp & SMS): +91-${ticket.sentToMobile}  |  Email: ${ticket.sentToEmail}`
      ]
    });
  };

  return (
    <div className="receipt-card">
      <div className="receipt-top-row">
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

        <div className="qr-wrapper" title="Scan QR at Event Entry">
          <svg
            viewBox={`0 0 ${qr.size} ${qr.size}`}
            width="92"
            height="92"
            aria-label="Ticket QR Code"
          >
            <rect width={qr.size} height={qr.size} fill="#ffffff" />
            {qr.cells.map((cell) => (
              <rect
                key={`${cell.r}-${cell.c}`}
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

      <div className="receipt-attendees">
        <h4>Attendees ({ticket.memberCount})</h4>
        <ul>
          {ticket.attendees.map((person, index) => (
            <li key={index}>
              {person.name} (Age {person.age}) — {person.phone}
            </li>
          ))}
        </ul>
      </div>

      <div className="bill-table">
        <div className="bill-row">
          <span>
            Event Fare ({ticket.memberCount} × ₹{ticket.pricePerPerson})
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
          <span>Total Amount Paid</span>
          <span>₹{ticket.grandTotal}</span>
        </div>
      </div>

      {ticket.cancelled && (
        <div className="alert error" style={{ marginTop: "10px" }}>
          Ticket Cancelled — {ticket.refundPercent}% Refund (₹
          {ticket.refundAmount}) credited to Wallet.
        </div>
      )}

      <div className="receipt-dispatch">
        Sent to Mobile (WhatsApp &amp; SMS):{" "}
        <strong>{ticket.sentToMobile}</strong> | Email:{" "}
        <strong>{ticket.sentToEmail}</strong>
      </div>

      <button
        type="button"
        className="btn-secondary"
        style={{ width: "100%", marginTop: "10px" }}
        onClick={handleDownloadPdf}
      >
        Download Ticket PDF
      </button>

      {showCustomerCare && (
        <div className="receipt-support">
          Customer Care: <strong>1800-123-4567</strong> | Email:{" "}
          <strong>support@makemyevent.in</strong>
        </div>
      )}
    </div>
  );
}