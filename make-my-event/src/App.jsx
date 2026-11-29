import { useEffect, useState } from "react";
import AuthPage from "./components/AuthPage";
import Dashboard from "./components/Dashboard";
import { INITIAL_EVENTS } from "./data/mockEvents";
import {
  dispatchOtpChannels,
  recordAdminActivity,
  syncRegisteredUser
} from "./utils/notificationService";
import "./App.css";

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
      refundAmount: 0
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
      refundAmount: 0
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
      refundAmount: 0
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

export default function App() {
  const [users, setUsers] = useState(() =>
    loadStored("mme_users_v2", DEFAULT_USERS)
  );
  const [currentUserId, setCurrentUserId] = useState(null);
  const [isGuest, setIsGuest] = useState(false);
  const [customEvents, setCustomEvents] = useState(() =>
    loadStored("mme_custom_events_v1", [])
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

  useEffect(() => {
    localStorage.setItem("mme_users_v2", JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    localStorage.setItem("mme_custom_events_v1", JSON.stringify(customEvents));
  }, [customEvents]);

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

  const events = [...customEvents, ...INITIAL_EVENTS];

  const currentUser =
    users.find((u) => u.userId === currentUserId) || null;

  const currentWallet = currentUser
    ? walletsByUser[currentUser.userId] || { balance: 0, transactions: [] }
    : { balance: 0, transactions: [] };

  const currentTickets = currentUser
    ? ticketsByUser[currentUser.userId] || []
    : [];

  const currentFoodOrders = currentUser
    ? foodOrdersByUser[currentUser.userId] || []
    : [];

  const currentCabBookings = currentUser
    ? cabBookingsByUser[currentUser.userId] || []
    : [];

  const updateWallet = (userId, delta, note) => {
    setWalletsByUser((prev) => {
      const existing = prev[userId] || { balance: 0, transactions: [] };
      const tx = {
        id: Date.now(),
        type: delta >= 0 ? "credit" : "debit",
        amount: Math.abs(delta),
        note,
        date: new Date().toLocaleString("en-IN")
      };
      return {
        ...prev,
        [userId]: {
          balance: Math.max(0, existing.balance + delta),
          transactions: [tx, ...existing.transactions]
        }
      };
    });
  };

  const handleRegisterUser = (newUser) => {
    const updatedUsers = [...users, newUser];
    setUsers(updatedUsers);
    syncRegisteredUser(newUser);
    recordAdminActivity({
      type: "NEW USER",
      title: `New User Registered (${updatedUsers.length} Total Users)`,
      userName: newUser.fullName,
      userId: newUser.userId,
      mobile: newUser.mobile,
      email: newUser.email,
      details: `DOB: ${newUser.dob} • Verified via Mobile & Email OTP`
    });
  };

  const handleResetPassword = (userId, newPassword) => {
    setUsers((prev) =>
      prev.map((u) =>
        u.userId === userId ? { ...u, password: newPassword } : u
      )
    );
  };

  const handleLoginSuccess = (user) => {
    setCurrentUserId(user.userId);
    setIsGuest(false);
  };

  const handleLogout = () => {
    setCurrentUserId(null);
    setIsGuest(false);
  };

  const handleUpdateProfile = (updatedFields) => {
    setUsers((prev) =>
      prev.map((u) =>
        u.userId === currentUser.userId ? { ...u, ...updatedFields } : u
      )
    );
    syncRegisteredUser({ ...currentUser, ...updatedFields });
  };

  const handleDeleteAccount = () => {
    if (!currentUser) return;
    const uid = currentUser.userId;

    recordAdminActivity({
      type: "ACCOUNT DELETED",
      title: "User Account Deleted",
      userName: currentUser.fullName,
      userId: uid,
      mobile: currentUser.mobile,
      email: currentUser.email,
      details: "Account and past event, food & cab records permanently erased."
    });

    setUsers((prev) => prev.filter((u) => u.userId !== uid));
    setTicketsByUser((prev) => {
      const copy = { ...prev };
      delete copy[uid];
      return copy;
    });
    setFoodOrdersByUser((prev) => {
      const copy = { ...prev };
      delete copy[uid];
      return copy;
    });
    setCabBookingsByUser((prev) => {
      const copy = { ...prev };
      delete copy[uid];
      return copy;
    });
    setWalletsByUser((prev) => {
      const copy = { ...prev };
      delete copy[uid];
      return copy;
    });
    setCurrentUserId(null);
    setIsGuest(false);
  };

  const handleDepositWallet = (amount, gateway, ref) => {
    if (!currentUser) return;
    updateWallet(
      currentUser.userId,
      amount,
      `Deposit via ${gateway}${ref ? ` (${ref})` : ""}`
    );
  };

  const handleRefundWalletToBank = () => {
    if (!currentUser || currentWallet.balance <= 0) return;
    const amt = currentWallet.balance;
    updateWallet(
      currentUser.userId,
      -amt,
      "Bank Refund Initiated (4 Working Days via Original Payment Gateway)"
    );
  };

  const handleCompleteBooking = (ticket, paidViaWallet) => {
    if (!currentUser) return;
    setTicketsByUser((prev) => ({
      ...prev,
      [currentUser.userId]: [ticket, ...(prev[currentUser.userId] || [])]
    }));
    if (paidViaWallet) {
      updateWallet(
        currentUser.userId,
        -ticket.grandTotal,
        `Ticket Booking: ${ticket.eventTitle} (${ticket.ticketNumber})`
      );
    }

    dispatchOtpChannels({
      purpose: "Event Ticket Confirmation & PDF Details",
      mobile: currentUser.mobile,
      email: currentUser.email,
      otp: "N/A",
      extraMessage: `Ticket ${ticket.ticketNumber} for ${ticket.eventTitle} (${ticket.date} ${ticket.time})`
    });

    recordAdminActivity({
      type: "EVENT BOOKING",
      title: `${ticket.eventTitle} (${ticket.ticketNumber})`,
      userName: currentUser.fullName,
      userId: currentUser.userId,
      mobile: currentUser.mobile,
      email: currentUser.email,
      details: `${ticket.memberCount} Member(s): ${ticket.attendees
        .map((a) => `${a.name} (${a.phone})`)
        .join(", ")} • Paid ₹${ticket.grandTotal}`
    });
  };

  const handleCancelTicket = (ticketNumber, refundPercent, refundAmount) => {
    if (!currentUser) return;
    setTicketsByUser((prev) => ({
      ...prev,
      [currentUser.userId]: (prev[currentUser.userId] || []).map((t) =>
        t.ticketNumber === ticketNumber
          ? { ...t, cancelled: true, refundPercent, refundAmount }
          : t
      )
    }));
    if (refundAmount > 0) {
      updateWallet(
        currentUser.userId,
        refundAmount,
        `Cancellation Refund (${refundPercent}%) — ${ticketNumber}`
      );
    }
  };

  const handleBookCab = (tripRecord, paidViaWallet) => {
    if (!currentUser) return;
    setCabBookingsByUser((prev) => ({
      ...prev,
      [currentUser.userId]: [tripRecord, ...(prev[currentUser.userId] || [])]
    }));
    if (paidViaWallet) {
      updateWallet(
        currentUser.userId,
        -tripRecord.totalFare,
        `Cab Booking: ${tripRecord.vehicleType} (${tripRecord.tripId})`
      );
    }

    dispatchOtpChannels({
      purpose: "Cab Booking Confirmation",
      mobile: currentUser.mobile,
      email: currentUser.email,
      otp: "N/A",
      extraMessage: `Cab ${tripRecord.tripId} (${tripRecord.vehicleType}) on ${tripRecord.tripDate} at ${tripRecord.tripTime}`
    });

    recordAdminActivity({
      type: "CAB BOOKING",
      title: `Cab ${tripRecord.tripId} — ${tripRecord.vehicleType}`,
      userName: currentUser.fullName,
      userId: currentUser.userId,
      mobile: currentUser.mobile,
      email: currentUser.email,
      details: `${tripRecord.pickupLocation} → ${tripRecord.dropLocation} • ${tripRecord.tripDate} ${tripRecord.tripTime} • ₹${tripRecord.totalFare}`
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
    setFoodOrdersByUser((prev) => ({
      ...prev,
      [currentUser.userId]: [order, ...(prev[currentUser.userId] || [])]
    }));
    if (paidViaWallet) {
      updateWallet(
        currentUser.userId,
        -order.grandTotal,
        `Venue Food Order (${order.billId})`
      );
    }

    dispatchOtpChannels({
      purpose: "Venue Food Bill Confirmation",
      mobile: currentUser.mobile,
      email: currentUser.email,
      otp: "N/A",
      extraMessage: `Food Bill ${order.billId} for ${order.eventTitle} — Total ₹${order.grandTotal}`
    });

    recordAdminActivity({
      type: "FOOD ORDER",
      title: `Food Order ${order.billId} (${order.ticketNumber})`,
      userName: currentUser.fullName,
      userId: currentUser.userId,
      mobile: currentUser.mobile,
      email: currentUser.email,
      details: `${order.totalQuantity} item(s) for ${order.eventTitle} • Paid ₹${order.grandTotal}`
    });
  };

  const handleCreateEvent = (event) => {
    setCustomEvents((prev) => [event, ...prev]);
  };

  if (!currentUser && !isGuest) {
    return (
      <AuthPage
        users={users}
        onLoginSuccess={handleLoginSuccess}
        onRegisterUser={handleRegisterUser}
        onResetPassword={handleResetPassword}
        onViewEventsAsGuest={() => setIsGuest(true)}
      />
    );
  }

  return (
    <Dashboard
      currentUser={currentUser}
      allUsers={users}
      events={events}
      tickets={currentTickets}
      foodOrders={currentFoodOrders}
      cabBookings={currentCabBookings}
      walletBalance={currentWallet.balance}
      walletTransactions={currentWallet.transactions}
      onCompleteBooking={handleCompleteBooking}
      onCancelTicket={handleCancelTicket}
      onBookCab={handleBookCab}
      onCancelCab={handleCancelCab}
      onDepositWallet={handleDepositWallet}
      onRefundWalletToBank={handleRefundWalletToBank}
      onUpdateProfile={handleUpdateProfile}
      onDeleteAccount={handleDeleteAccount}
      onCompleteFoodOrder={handleCompleteFoodOrder}
      onCreateEvent={handleCreateEvent}
      onLogout={handleLogout}
    />
  );
}