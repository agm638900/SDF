export default function HamburgerMenu({
  isOpen,
  onClose,
  currentUser,
  walletBalance,
  isOwner,
  totalUsersCount,
  onSelectOption,
  onLogout
}) {
  if (!isOpen) return null;

  const handleClick = (option) => {
    onSelectOption(option);
    onClose();
  };

  return (
    <div className="drawer-overlay" onClick={onClose}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div>
            <h3>{currentUser ? currentUser.fullName : "Guest User"}</h3>
            <p className="drawer-sub">
              {currentUser ? `@${currentUser.userId}` : "Not logged in"}
            </p>
          </div>
          <button className="close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        <nav className="drawer-nav">
          <button onClick={() => handleClick("profile")}>
            Personal Information
          </button>
          <button
            className="drawer-wallet-btn"
            onClick={() => handleClick("wallet")}
          >
            <span>Wallet</span>
            {currentUser && (
              <span className="wallet-pill">₹{walletBalance}</span>
            )}
          </button>
          <button onClick={() => handleClick("tickets")}>
            My Tickets
          </button>
          <button onClick={() => handleClick("records")}>
            Cab & Food Records
          </button>
          {isOwner && (
            <button
              className="drawer-wallet-btn"
              onClick={() => handleClick("ownerMonitor")}
            >
              <span>Users & Activity Log</span>
              <span className="wallet-pill">{totalUsersCount} Users</span>
            </button>
          )}
          <button onClick={() => handleClick("support")}>
            Customer Support
          </button>
          <button onClick={() => handleClick("createEvent")}>
            Create an Event
          </button>
          <hr />
          <button className="logout-btn" onClick={onLogout}>
            {currentUser ? "Log Out" : "Go to Login"}
          </button>
        </nav>
      </aside>
    </div>
  );
}