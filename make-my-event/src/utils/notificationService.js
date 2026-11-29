const ADMIN_FEED_KEY = "mme_admin_activity_v2";
const GLOBAL_USERS_KEY = "mme_global_users_registry_v2";

// Optional: Paste a free Firebase Realtime DB URL (e.g. "https://your-app.firebaseio.com")
// to sync user counts and bookings across different phones/browsers automatically.
const CLOUD_DB_URL = "";

const readJson = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const writeJson = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
};

export const generateSixDigitOtp = () =>
  String(Math.floor(100000 + Math.random() * 900000));

export const dispatchOtpChannels = ({
  purpose,
  mobile,
  email,
  otp,
  extraMessage = ""
}) => {
  const channels = [];
  if (mobile) channels.push(`WhatsApp & SMS (+91-${mobile})`);
  if (email) channels.push(`Email (${email})`);

  const record = {
    id: `MSG-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    purpose,
    channels: channels.join(" & "),
    otp,
    extraMessage,
    sentAt: new Date().toLocaleString("en-IN")
  };

  console.info("[Make My Event Notification]", record);
  return record;
};

export const recordAdminActivity = async (entry) => {
  const current = readJson(ADMIN_FEED_KEY, []);
  const newEntry = {
    id: `ACT-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
    timestamp: new Date().toLocaleString("en-IN"),
    ...entry
  };
  const updated = [newEntry, ...current];
  writeJson(ADMIN_FEED_KEY, updated);

  if (CLOUD_DB_URL) {
    try {
      await fetch(`${CLOUD_DB_URL.replace(/\/$/, "")}/activities.json`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newEntry)
      });
    } catch {
      // Fallback safely to local ledger
    }
  }
  return newEntry;
};

export const syncRegisteredUser = async (user) => {
  const registry = readJson(GLOBAL_USERS_KEY, []);
  const exists = registry.some((u) => u.userId === user.userId);
  const updated = exists
    ? registry.map((u) => (u.userId === user.userId ? { ...u, ...user } : u))
    : [
        {
          fullName: user.fullName,
          userId: user.userId,
          mobile: user.mobile,
          email: user.email,
          dob: user.dob,
          registeredAt: new Date().toLocaleString("en-IN")
        },
        ...registry
      ];
  writeJson(GLOBAL_USERS_KEY, updated);

  if (CLOUD_DB_URL) {
    try {
      await fetch(
        `${CLOUD_DB_URL.replace(/\/$/, "")}/users/${encodeURIComponent(
          user.userId
        )}.json`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updated[0])
        }
      );
    } catch {
      // Ignore network errors
    }
  }
  return updated;
};

export const getAdminSnapshot = (localUsers = []) => {
  const storedUsers = readJson(GLOBAL_USERS_KEY, []);
  const mergedMap = new Map();
  [...localUsers, ...storedUsers].forEach((u) => {
    mergedMap.set(u.userId, {
      fullName: u.fullName,
      userId: u.userId,
      mobile: u.mobile,
      email: u.email,
      dob: u.dob || "-",
      registeredAt: u.registeredAt || "Active Account"
    });
  });

  return {
    users: Array.from(mergedMap.values()),
    activities: readJson(ADMIN_FEED_KEY, [])
  };
};

// Generates a real, standalone downloadable .pdf file in pure JavaScript (no external library needed)
export const downloadReceiptAsPdf = ({
  filename,
  heading,
  subheading,
  lines = []
}) => {
  const sanitize = (str) =>
    String(str)
      .replace(/₹/g, "Rs. ")
      .replace(/[^\x20-\x7E]/g, " ")
      .replace(/\\/g, "\\\\")
      .replace(/\(/g, "\\(")
      .replace(/\)/g, "\\)");

  const contentOps = ["BT", "/F2 16 Tf", "50 785 Td", `(${sanitize(heading)}) Tj`];
  contentOps.push("/F1 10 Tf", "0 -20 Td", `(${sanitize(subheading)}) Tj`, "0 -16 Td");
  contentOps.push(
    "(--------------------------------------------------------------------------) Tj"
  );

  lines.forEach((line) => {
    contentOps.push("0 -18 Td", `(${sanitize(line)}) Tj`);
  });

  contentOps.push(
    "0 -24 Td",
    "(--------------------------------------------------------------------------) Tj",
    "0 -16 Td",
    "(Sent via WhatsApp, SMS & Email  |  Make My Event Helpline: 1800-123-4567) Tj",
    "ET"
  );

  const streamContent = contentOps.join("\n");
  const objects = [];
  objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  objects.push("2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");
  objects.push(
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>\nendobj\n"
  );
  objects.push(
    `4 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`
  );
  objects.push(
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n"
  );
  objects.push(
    "6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n"
  );

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((obj) => {
    offsets.push(pdf.length);
    pdf += obj;
  });

  const xrefPos = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;

  const blob = new Blob([pdf], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.endsWith(".pdf") ? filename : `${filename}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
};