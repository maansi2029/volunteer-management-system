import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { UserProvider } from "./UserContext";

import "./index.css";

import "./App.css";

const root = ReactDOM.createRoot(document.getElementById("root"));

root.render(
  <div className="app-container">
    <UserProvider>
      <App />
    </UserProvider>
  </div>
);
