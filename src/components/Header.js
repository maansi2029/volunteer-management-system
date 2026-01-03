import React from "react";
import { useNavigate } from "react-router-dom";
import { useUser } from "../UserContext";
import "./Header.css";
import logo from "./logo.png";   // <-- Make sure logo.png is inside /src/components/

const Header = () => {
  const navigate = useNavigate();
  const { logout } = useUser();

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  return (
    <header className="header-container">
      <div className="header-left">
        <img src={logo} alt="Shiv Mandir Logo" className="header-logo" />
        <h1 className="header-title">Shiv Mandir of Atlanta</h1>
      </div>

      <div className="header-right">
        <button className="header-btn" onClick={() => navigate("/")}>
          Home
        </button>

        <button className="header-btn logout" onClick={handleLogout}>
          Logout
        </button>
      </div>
    </header>
  );
};

export default Header;
