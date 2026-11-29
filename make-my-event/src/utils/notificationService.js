// Optional: Paste a Formspree / Make.com / n8n / Webhook URL below to receive
// instant alerts whenever another user registers or books from any device.
const OWNER_WEBHOOK_URL = "";

export const notifyOwnerEvent = async (eventType, payload, totalUsersCount) => {
  const record = {
    id: `LOG-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
    eventType,
    totalUsersCount,
    timestamp: new Date().toLocaleString("en-IN"),
    ...payload
  };

  if (OWNER_WEBHOOK_URL) {
    try {
      fetch(OWNER_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(record)
      }).catch(() => {});
    } catch {
      // Ignore network errors in offline mode
    }
  }

  return record;
};

export const generateOtpCode = () =>
  String(Math.floor(100000 + Math.random() * 900000));

export const dispatchMultiChannelMessage = ({
  mobile,
  email,
  subject,
  body
}) => {
  const channels = [];
  if (mobile) {
    channels.push(`WhatsApp (+91 ${mobile})`);
    channels.push(`SMS (+91 ${mobile})`);
  }
  if (email) {
    channels.push(`Email (${email})`);
  }
  return {
    deliveredTo: channels.join(", "),
    whatsappUrl: mobile
      ? `https://wa.me/91${mobile}?text=${encodeURIComponent(body)}`
      : "",
    mailtoUrl: email
      ? `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
      : ""
  };
};

// Generates and downloads a real valid PDF file in the browser without external libraries
export const downloadDocumentAsPdf = (filename, title, lines) => {
  const cleanText = (str) =>
    String(str)
      .replace(/₹/g, "Rs. ")
      .replace(/[^\x20-\x7E]/g, " ")
      .replace(/\\/g, "\\\\")
      .replace(/\(/g, "\\(")
      .replace(/\)/g, "\\)");

  const contentLines = [
    "BT",
    "/F2 15 Tf",
    "45 785 Td",
    `(${cleanText("MAKE MY EVENT — OFFICIAL RECEIPT")}) Tj`,
    "/F2 12 Tf",
    "0 -22 Td",
    `(${cleanText(title)}) Tj`,
    "/F1 10 Tf",
    "0 -16 Td",
    "(--------------------------------------------------------------------------) Tj"
  ];

  lines.forEach((line) => {
    contentLines.push("0 -16 Td");
    contentLines.push(`(${cleanText(line)}) Tj`);
  });

  contentLines.push("0 -24 Td");
  contentLines.push(
    "(Helpline: 1800-123-4567 | Email: support@makemyevent.in) Tj"
  );
  contentLines.push("ET");

  const streamData = contentLines.join("\n");

  const objects = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj",
    "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >> endobj",
    `4 0 obj << /Length ${streamData.length} >> stream\n${streamData}\nendstream endobj`,
    "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj",
    "6 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >> endobj"
  ];

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((obj) => {
    offsets.push(pdf.length);
    pdf += obj + "\n";
  });

  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  const blob = new Blob([pdf], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.endsWith(".pdf") ? filename : `${filename}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};