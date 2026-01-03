// src/PrivateRoute.js
import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useUser } from "./UserContext";

const PrivateRoute = ({ children }) => {
  const { currentUser, loading } = useUser();
  const location = useLocation();

  if (loading) return null; // or a spinner if you prefer

  if (!currentUser) {
    return (
      <Navigate
        to="/"
        replace
        state={{ from: location.pathname || "/dashboard" }}
      />
    );
  }

  return children;
};

export default PrivateRoute;
