import { useState } from "react";
import { INDIAN_CITIES } from "../data/indianCities";
import { CAB_OPTIONS, EVENT_CATEGORIES, FOOD_MENU } from "../data/mockEvents";
import BookingModal from "./BookingModal";
import HamburgerMenu from "./HamburgerMenu";
import TicketReceipt from "./TicketReceipt";
import {
  dispatchOtpChannels,
  downloadReceiptAsPdf,
  generateSixDigitOtp,
  getAdminSnapshot
} from "../utils/notificationService";

const parseEventDateTime = (dateStr, timeStr = "18:00") => {
  const [year, month, day] = dateStr.split("-").map(Number);
  const [hour, minute] = timeStr.split(":").map(Number);
  return new Date(year, month - 1, day, hour || 0, minute || 0, 0);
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

export default function Dashboard({
  currentUser,
  allUsers,
  events,
  tickets,
  foodOrders,
  cabBookings,
  walletBalance,
  walletTransactions,
  onCompleteBooking,
  onCancelTicket,
  onBookCab,
  onCancelCab,
  onDepositWallet,
  onRefundWalletToBank,
  onUpdateProfile,
  onDeleteAccount,
  onCompleteFoodOrder,
  onCreateEvent,
  onLogout
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCity, setSelectedCity] = useState("All Cities");
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [bottomFilter, setBottomFilter] = useState("all");
  const [activeModal, setActiveModal] = useState(null);
  const [bookingEvent, setBookingEvent] = useState(null);
  const [selectedTicketReceipt, setSelectedTicketReceipt] = useState(null);
  const [cancelModalTicket, setCancelModalTicket] = useState(null);
  const [toast, setToast] = useState("");

  // Cab Booking Modal States
  const [cabModalTicket, setCabModalTicket] = useState(null);
  const [cabPickup, setCabPickup] = useState("");
  const [locatingGps, setLocatingGps] = useState(false);
  const [cabTripDate, setCabTripDate] = useState("");
  const [cabTripTime, setCabTripTime] = useState("");
  const [selectedCabId, setSelectedCabId] = useState(CAB_OPTIONS[0].id);
  const [cabPayMethod, setCabPayMethod] = useState("UPI");
  const [cabPayDetail, setCabPayDetail] = useState("");
  const [cabError, setCabError] = useState("");
  const [latestCabReceipt, setLatestCabReceipt] = useState(null);

  // Records Modal States (Cab & Food)
  const [recordsTab, setRecordsTab] = useState("cab");
  const [selectedCabRecordId, setSelectedCabRecordId] = useState(null);
  const [selectedFoodRecordId, setSelectedFoodRecordId] = useState(null);

  // Admin Snapshot Tab
  const [adminTab, setAdminTab] = useState("feed");

  // Profile & Delete Account States
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    fullName: "",
    mobile: "",
    email: "",
    dob: ""
  });
  const [deleteStep, setDeleteStep] = useState(false);
  const [deleteOtpSent, setDeleteOtpSent] = useState("");
  const [deleteOtpInput, setDeleteOtpInput] = useState("");
  const [deleteError, setDeleteError] = useState("");

  // Wallet States
  const [depositAmount, setDepositAmount] = useState("");
  const [depositGateway, setDepositGateway] = useState("UPI");
  const [depositRef, setDepositRef] = useState("");
  const [walletBankRefundMsg, setWalletBankRefundMsg] = useState("");

  // Food Order States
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

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 4200);
  };

  const getCategoryImage = (categoryName) => {
    const found = EVENT_CATEGORIES.find((c) => c.name === categoryName);
    return found ? found.image : EVENT_CATEGORIES[0].image;
  };

  const openCabBookingModal = (ticket) => {
    setCabModalTicket(ticket);
    setCabPickup("");
    setLocatingGps(false);
    setCabTripDate(ticket.date);
    setCabTripTime(ticket.time || "18:00");
    setSelectedCabId(CAB_OPTIONS[0].id);
    setCabPayMethod("UPI");
    setCabPayDetail("");
    setCabError("");
    setLatestCabReceipt(null);
  };

  const handleUseCurrentLocation = () => {
    setCabError("");
    if (!navigator.geolocation) {
      setCabPickup(
        `Current GPS Location (${cabModalTicket?.city || "Bengaluru"} Central)`
      );
      showToast("Current location filled.");
      return;
    }
    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(5);
        const lng = pos.coords.longitude.toFixed(5);
        setCabPickup(
          `Current Location (${lat}, ${lng}) — ${
            cabModalTicket?.city || "Bengaluru"
          }`
        );
        setLocatingGps(false);
        showToast("Current GPS location captured!");
      },
      () => {
        setCabPickup(
          `Current Location — ${cabModalTicket?.city || "Bengaluru"}`
        );
        setLocatingGps(false);
        showToast(
          "Location permission unavailable; filled current city pickup point."
        );
      },
      { timeout: 6000 }
    );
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
      setDeleteStep(false);
      setDeleteOtpSent("");
      setDeleteOtpInput("");
      setDeleteError("");
    }
    if (modalName === "wallet") {
      setWalletBankRefundMsg("");
    }
    if (modalName === "tickets") {
      setSelectedTicketReceipt(null);
    }
    if (modalName === "records") {
      setRecordsTab("cab");
      setSelectedCabRecordId(null);
      setSelectedFoodRecordId(null);
    }
    if (modalName === "adminActivity") {
      setAdminTab("feed");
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

  const cityEvents = events.filter(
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

  const upcomingBookedTickets = tickets.filter(
    (t) => getTicketStatus(t) === "upcoming"
  );

  const eligibleFoodTickets = tickets.filter((t) => {
    const status = getTicketStatus(t);
    return status === "upcoming" || status === "live";
  });

  const isShowingEvents = Boolean(
    selectedCategory || searchQuery.trim() || bottomFilter !== "all"
  );

  const filteredEvents = cityEvents.filter((event) => {
    const matchesSearch = event.title
      .toLowerCase()
      .includes(searchQuery.trim().toLowerCase());
    const matchesCategory =
      !selectedCategory || event.category === selectedCategory;

    let matchesBottom = true;
    if (bottomFilter === "offers") matchesBottom = Boolean(event.offerText);
    if (bottomFilter === "popular") matchesBottom = event.isPopular;

    return matchesSearch && matchesCategory && matchesBottom;
  });

  const handleBackToCategories = () => {
    setSelectedCategory(null);
    setSearchQuery("");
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
    setBookingEvent(event);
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

  // Delete Account Workflow (requires 0 Wallet balance + WhatsApp & Email OTP)
  const handleInitiateDeleteAccount = () => {
    setDeleteError("");
    setDeleteStep(true);
    setDeleteOtpSent("");
    setDeleteOtpInput("");
  };

  const handleSendDeleteOtp = () => {
    setDeleteError("");
    if (walletBalance > 0) {
      setDeleteError(
        `Your Wallet still has ₹${walletBalance}. Please refund your wallet balance to your bank account in Menu → Wallet before deleting your account.`
      );
      return;
    }
    const otp = generateSixDigitOtp();
    setDeleteOtpSent(otp);
    setDeleteOtpInput("");
    dispatchOtpChannels({
      purpose: "Account Deletion Verification",
      mobile: currentUser.mobile,
      email: currentUser.email,
      otp
    });
    showToast(
      `Account deletion OTP sent to WhatsApp (+91-${currentUser.mobile}) & Email (${currentUser.email}). [OTP: ${otp}]`
    );
  };

  const handleConfirmDeleteAccount = () => {
    setDeleteError("");
    if (walletBalance > 0) {
      setDeleteError(
        `Your Wallet still has ₹${walletBalance}. Refund your wallet balance first.`
      );
      return;
    }
    if (!deleteOtpSent || deleteOtpInput.trim() !== deleteOtpSent) {
      setDeleteError(
        "Invalid OTP. Account deletion is impossible without verifying the OTP sent to your WhatsApp and Email."
      );
      return;
    }
    setActiveModal(null);
    onDeleteAccount();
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
    setWalletBankRefundMsg("");
    showToast(
      `₹${amount} added to your Make My Event Wallet via ${depositGateway}.`
    );
  };

  const handleWalletRefundToBank = () => {
    if (walletBalance <= 0) return;
    const refundedAmt = walletBalance;
    onRefundWalletToBank();
    const msg = `Refund of ₹${refundedAmt} will be initiated within 4 working days to your Bank account through your original payment gateway.`;
    setWalletBankRefundMsg(msg);
    showToast(msg);
  };

  const chosenCab =
    CAB_OPTIONS.find((c) => c.id === selectedCabId) || CAB_OPTIONS[0];
  const cabBaseFare = chosenCab.fare;
  const cabProcessingCharges = Math.round(cabBaseFare * 0.05);
  const cabTax = Math.round(cabBaseFare * 0.07);
  const cabGrandTotal = cabBaseFare + cabProcessingCharges + cabTax;

  const downloadCabPdf = (cab) => {
    downloadReceiptAsPdf({
      filename: `${cab.tripId}_Cab_Receipt.pdf`,
      heading: "MAKE MY EVENT - CAB BOOKING RECEIPT",
      subheading: `${cab.eventTitle} (${cab.ticketNumber})`,
      lines: [
        `Trip ID: ${cab.tripId}   |   Status: ${getCabStatus(cab).toUpperCase()}`,
        `Vehicle: ${cab.vehicleType} (${cab.vehicleClass} - ${cab.seats})`,
        `Pickup: ${cab.pickupLocation}`,
        `Drop: ${cab.dropLocation}`,
        `Date & Time: ${cab.tripDate} at ${cab.tripTime}`,
        `Base Fare: Rs. ${cab.baseFare}  |  Processing (5%): Rs. ${cab.processingCharges}  |  Taxes (7%): Rs. ${cab.tax}`,
        `Total Fare Paid: Rs. ${cab.totalFare} via ${cab.paymentMethod}`
      ]
    });
  };

  const handleConfirmCabBooking = (e) => {
    e.preventDefault();
    if (!cabPickup.trim()) {
      setCabError("Please enter your pickup address or use current location.");
      return;
    }
    if (!cabTripDate || !cabTripTime) {
      setCabError("Please select pickup date and time.");
      return;
    }
    if (cabPayMethod === "Make My Event Wallet" && walletBalance < cabGrandTotal) {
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
      `Cab booked (${tripRecord.tripId})! Details sent via WhatsApp, SMS & Email.`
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
    const info = calculateCancellationRefund(cancelModalTicket);
    onCancelTicket(cancelModalTicket.ticketNumber, info.percent, info.amount);
    showToast(
      `Ticket ${cancelModalTicket.ticketNumber} cancelled. ₹${info.amount} (${info.percent}%) refunded to Wallet.`
    );
    setCancelModalTicket(null);
  };

  const handleVerifyFoodTicket = (e) => {
    e.preventDefault();
    const code = foodTicketInput.trim().toUpperCase();
    const match = tickets.find(
      (t) => t.ticketNumber.toUpperCase() === code
    );
    if (!match) {
      setFoodError("Ticket number not found. Please check your booked tickets.");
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

  const selectedFoodItems = FOOD_MENU.filter((item) => foodCart[item.id] > 0).map(
    (item) => ({
      ...item,
      qty: foodCart[item.id],
      lineTotal: item.price * foodCart[item.id]
    })
  );

  const foodTotalQty = selectedFoodItems.reduce((sum, item) => sum + item.qty, 0);
  const foodSubtotal = selectedFoodItems.reduce(
    (sum, item) => sum + item.lineTotal,
    0
  );
  const foodGst = Math.round(foodSubtotal * 0.05);
  const foodGrandTotal = foodSubtotal + foodGst;

  const downloadFoodPdf = (ord) => {
    downloadReceiptAsPdf({
      filename: `${ord.billId}_Food_Bill.pdf`,
      heading: "MAKE MY EVENT - VENUE FOOD BILL",
      subheading: `${ord.eventTitle} | Ticket: ${ord.ticketNumber}`,
      lines: [
        `Bill ID: ${ord.billId}   |   Date & Time: ${ord.orderedAt}`,
        ...ord.items.map(
          (it) => `- ${it.name} x ${it.qty} (@ Rs. ${it.price}) = Rs. ${it.lineTotal}`
        ),
        `Subtotal: Rs. ${ord.subtotal}   |   GST (5%): Rs. ${ord.gst}`,
        `Grand Total Paid: Rs. ${ord.grandTotal} via ${ord.paymentMethod}`
      ]
    });
  };

  const handleFoodPayment = (e) => {
    e.preventDefault();
    if (selectedFoodItems.length === 0) {
      setFoodError("Add at least one food item to place an order.");
      return;
    }
    if (foodPayMethod === "Make My Event Wallet" && walletBalance < foodGrandTotal) {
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
      "Food order paid! Bill sent via WhatsApp, SMS & Email and saved in records."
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
      isUpcoming: true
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
    setActiveModal(null);
    showToast("Your event has been published on Make My Event!");
  };

  const handleSupportSubmit = (e) => {
    e.preventDefault();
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
    if (selectedCategory) {
      return `${selectedCategory}${
        selectedCity !== "All Cities" ? ` in ${selectedCity}` : ""
      }`;
    }
    if (bottomFilter === "offers") return "Best Offer Events";
    if (bottomFilter === "popular") return "Most Popular Events";
    return `Search Results for "${searchQuery.trim()}"`;
  };

  const adminSnapshot =
    activeModal === "adminActivity" ? getAdminSnapshot(allUsers) : null;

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
        onSelectOption={openModal}
        onLogout={onLogout}
      />

      {toast && <div className="toast">{toast}</div>}

      <main className="main-content">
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
                  You have not booked any upcoming events yet. Browse categories
                  and book an event to see cab and cancellation options here.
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
                          onClick={() => setCancelModalTicket(ticket)}
                        >
                          Cancel Booking
                        </button>
                      </div>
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
                  No events match your current search or filter.
                </p>
              ) : (
                filteredEvents.map((event) => (
                  <div key={event.id} className="event-card">
                    <div className="event-card-image-wrap">
                      <img
                        src={getCategoryImage(event.category)}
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
                        {event.venue}, <strong>{event.city}</strong>
                      </p>
                      <p className="event-meta">
                        {event.date} • {event.time || "18:00"}
                      </p>
                      <div className="event-card-footer">
                        <span className="event-price">₹{event.price}</span>
                        <button
                          className="btn-primary btn-sm"
                          onClick={() => handleOpenBooking(event)}
                        >
                          Book Now
                        </button>
                      </div>
                    </div>
                  </div>
                ))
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
          onCompleteBooking={onCompleteBooking}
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
              activeModal === "adminActivity"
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
                {activeModal === "records" && "Cab & Food Booking Records"}
                {activeModal === "adminActivity" &&
                  "Registered Users & Activity Tracker"}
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
              <div className="modal-body auth-subform">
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
                      style={{ marginTop: "12px" }}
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
                        onClick={handleInitiateDeleteAccount}
                      >
                        Delete My Account
                      </button>
                    </div>

                    {deleteStep && (
                      <div
                        className="policy-box"
                        style={{ marginTop: "14px" }}
                      >
                        <h4 style={{ color: "#fca5a5" }}>
                          Warning: Permanent Account Deletion
                        </h4>
                        <p style={{ fontSize: "0.86rem", margin: "6px 0" }}>
                          Deleting your account will permanently erase all your
                          past data including booked events, tickets, food
                          orders, and cab trips.
                        </p>

                        {walletBalance > 0 ? (
                          <div className="alert error" style={{ marginTop: "8px" }}>
                            Wallet Balance Remaining: <strong>₹{walletBalance}</strong>.
                            Before confirming Delete My Account, please refund
                            your wallet balance to your bank account in{" "}
                            <strong>Menu → Wallet</strong>.
                            <div style={{ marginTop: "8px" }}>
                              <button
                                type="button"
                                className="btn-primary btn-sm"
                                onClick={() => openModal("wallet")}
                              >
                                Go to Wallet to Refund ₹{walletBalance}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div
                            className="auth-subform"
                            style={{ marginTop: "8px" }}
                          >
                            {deleteError && (
                              <div className="alert error">{deleteError}</div>
                            )}
                            <p style={{ fontSize: "0.84rem" }}>
                              Wallet balance is ₹0. OTP verification sent to
                              your registered mobile (+91-{currentUser.mobile})
                              via WhatsApp and Email ({currentUser.email}) is
                              mandatory to complete deletion.
                            </p>
                            <button
                              type="button"
                              className="btn-secondary"
                              onClick={handleSendDeleteOtp}
                            >
                              {deleteOtpSent
                                ? "Resend Deletion OTP (WhatsApp & Email)"
                                : "Send Deletion OTP (WhatsApp & Email)"}
                            </button>

                            {deleteOtpSent && (
                              <div className="otp-verify-row">
                                <input
                                  type="text"
                                  maxLength={6}
                                  placeholder="Enter 6-digit OTP"
                                  value={deleteOtpInput}
                                  onChange={(e) =>
                                    setDeleteOtpInput(e.target.value)
                                  }
                                />
                                <button
                                  type="button"
                                  className="btn-danger"
                                  onClick={handleConfirmDeleteAccount}
                                >
                                  Confirm Delete Account
                                </button>
                              </div>
                            )}
                          </div>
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
                      {walletBalance > 0 && (
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ marginTop: "8px" }}
                          onClick={handleWalletRefundToBank}
                        >
                          Refund ₹{walletBalance} to Bank Account
                        </button>
                      )}
                    </div>

                    {walletBankRefundMsg && (
                      <div className="alert success">{walletBankRefundMsg}</div>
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
                    {getTicketStatus(activeReceiptTicket) === "upcoming" && (
                      <div className="modal-actions-row">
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
                          onClick={() =>
                            setCancelModalTicket(activeReceiptTicket)
                          }
                        >
                          Cancel Booking
                        </button>
                      </div>
                    )}
                  </div>
                ) : tickets.length === 0 ? (
                  <p>No tickets booked yet.</p>
                ) : (
                  <div className="my-tickets-list">
                    {tickets.map((ticket) => {
                      const status = getTicketStatus(ticket);
                      return (
                        <div
                          key={ticket.ticketNumber}
                          role="button"
                          tabIndex={0}
                          className={`my-ticket-row status-row-${status}`}
                          onClick={() => setSelectedTicketReceipt(ticket)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setSelectedTicketReceipt(ticket);
                            }
                          }}
                        >
                          <div className="my-ticket-main">
                            <strong>{ticket.eventTitle}</strong>
                            <span>
                              {ticket.date} • {ticket.time} | {ticket.city}
                            </span>
                            <span className="my-ticket-members">
                              {getTicketStatusText(ticket, status)}
                            </span>
                          </div>
                          <div className="my-ticket-right">
                            <span className={`status-badge status-${status}`}>
                              {status.toUpperCase()}
                            </span>
                            <small>{ticket.ticketNumber}</small>
                            {status === "upcoming" && (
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
                                    setCancelModalTicket(ticket);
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
                  <p>Please log in to view your cab and food records.</p>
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
                        }}
                      >
                        Food Order Records ({foodOrders.length})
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
                                      <span>₹{selectedCabRecord.totalFare}</span>
                                    </div>
                                  </div>

                                  <div className="modal-actions-row">
                                    <button
                                      type="button"
                                      className="btn-secondary"
                                      onClick={() =>
                                        downloadCabPdf(selectedCabRecord)
                                      }
                                    >
                                      Download Cab PDF
                                    </button>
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
                                      {cab.tripDate} at {cab.tripTime} • Total: ₹
                                      {cab.totalFare}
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
                                      <strong>{selectedFoodRecord.billId}</strong>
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
                                          {item.name} × {item.qty} (₹{item.price}{" "}
                                          each)
                                        </span>
                                        <span>₹{item.lineTotal}</span>
                                      </div>
                                    ))}
                                    <div className="bill-row">
                                      <span>Subtotal</span>
                                      <span>₹{selectedFoodRecord.subtotal}</span>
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

                                  <button
                                    type="button"
                                    className="btn-secondary"
                                    onClick={() =>
                                      downloadFoodPdf(selectedFoodRecord)
                                    }
                                  >
                                    Download Food Bill PDF
                                  </button>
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
                                      {totalQty === 1 ? "Item" : "Items"} • Total:
                                      ₹{ord.grandTotal}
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
                  </>
                )}
              </div>
            )}

            {activeModal === "adminActivity" && adminSnapshot && (
              <div className="modal-body auth-subform">
                <div className="wallet-balance-card">
                  <span>Total Registered Users on Make My Event</span>
                  <h3>{adminSnapshot.users.length} Users</h3>
                </div>

                <div className="records-tabs">
                  <button
                    type="button"
                    className={`records-tab-btn ${
                      adminTab === "feed" ? "active" : ""
                    }`}
                    onClick={() => setAdminTab("feed")}
                  >
                    Bookings &amp; Activity ({adminSnapshot.activities.length})
                  </button>
                  <button
                    type="button"
                    className={`records-tab-btn ${
                      adminTab === "users" ? "active" : ""
                    }`}
                    onClick={() => setAdminTab("users")}
                  >
                    Registered Users ({adminSnapshot.users.length})
                  </button>
                </div>

                {adminTab === "feed" ? (
                  adminSnapshot.activities.length === 0 ? (
                    <p className="empty-state">
                      No user registrations or bookings logged yet.
                    </p>
                  ) : (
                    <div className="my-tickets-list">
                      {adminSnapshot.activities.map((act) => (
                        <div key={act.id} className="my-ticket-row">
                          <div className="my-ticket-main">
                            <strong>{act.title}</strong>
                            <span>
                              User: <strong>{act.userName}</strong> (@
                              {act.userId}) • Mobile: {act.mobile} • Email:{" "}
                              {act.email}
                            </span>
                            <span>{act.details}</span>
                          </div>
                          <div className="my-ticket-right">
                            <span className="status-badge status-upcoming">
                              {act.type}
                            </span>
                            <small>{act.timestamp}</small>
                          </div>
                        </div>
                      ))}
                    </div>
                  )
                ) : (
                  <div className="my-tickets-list">
                    {adminSnapshot.users.map((u) => (
                      <div key={u.userId} className="my-ticket-row">
                        <div className="my-ticket-main">
                          <strong>
                            {u.fullName} (@{u.userId})
                          </strong>
                          <span>
                            Mobile: +91-{u.mobile} • Email: {u.email}
                          </span>
                          <span>DOB: {u.dob}</span>
                        </div>
                        <div className="my-ticket-right">
                          <span className="status-badge status-completed">
                            ACTIVE
                          </span>
                          <small>{u.registeredAt}</small>
                        </div>
                      </div>
                    ))}
                  </div>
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
                <button type="submit" className="btn-primary">
                  Submit Support Request
                </button>
              </form>
            )}

            {activeModal === "createEvent" && (
              <form
                className="modal-body auth-subform"
                onSubmit={handleCreateEventSubmit}
              >
                {!currentUser ? (
                  <p>Please log in first to create an event.</p>
                ) : (
                  <>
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
                      placeholder="Offer Label (Optional, e.g. 15% OFF)"
                      value={newEvent.offerText}
                      onChange={(e) =>
                        setNewEvent({ ...newEvent, offerText: e.target.value })
                      }
                    />
                    <button type="submit" className="btn-primary">
                      Publish Event
                    </button>
                  </>
                )}
              </form>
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
                    <div className="receipt-dispatch">
                      Sent via WhatsApp, SMS (+91-{currentUser.mobile}) &amp;
                      Email ({currentUser.email})
                    </div>
                    <div
                      className="modal-actions-row"
                      style={{ marginTop: "10px" }}
                    >
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => downloadFoodPdf(latestFoodBill)}
                      >
                        Download Food PDF
                      </button>
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={() => setActiveModal(null)}
                      >
                        Done
                      </button>
                    </div>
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
                        {latestCabReceipt.tripDate} at {latestCabReceipt.tripTime}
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

                  {currentUser && (
                    <div className="receipt-dispatch">
                      Sent via WhatsApp, SMS (+91-{currentUser.mobile}) &amp;
                      Email ({currentUser.email})
                    </div>
                  )}

                  <div
                    className="modal-actions-row"
                    style={{ marginTop: "10px" }}
                  >
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => downloadCabPdf(latestCabReceipt)}
                    >
                      Download Cab PDF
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
                    <div className="otp-verify-row">
                      <input
                        type="text"
                        placeholder="Enter pickup address or use current location"
                        value={cabPickup}
                        onChange={(e) => setCabPickup(e.target.value)}
                        required
                      />
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={handleUseCurrentLocation}
                        disabled={locatingGps}
                      >
                        {locatingGps ? "Locating..." : "Use Current Location"}
                      </button>
                    </div>
                  </label>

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
                          <strong className="cab-base-price">₹{cab.fare}</strong>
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
          onClick={() => setCancelModalTicket(null)}
        >
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Cancel Booking &amp; Refund Policy</h2>
              <button
                className="close-btn"
                onClick={() => setCancelModalTicket(null)}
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

              <div className="modal-actions-row">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setCancelModalTicket(null)}
                >
                  Keep Ticket
                </button>
                <button
                  type="button"
                  className="btn-danger"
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