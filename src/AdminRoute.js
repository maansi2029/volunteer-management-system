// src/AdminRoute.js
import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useUser } from "./UserContext";

const AdminRoute = ({ children }) => {
  const { currentUser, role, loading } = useUser();
  const location = useLocation();

  if (loading) return null;

  if (!currentUser) {
    return (
      <Navigate
        to="/"
        replace
        state={{ from: location.pathname || "/admin" }}
      />
    );
  }

  if (role !== "admin") {
    return <Navigate to="/not-authorized" replace />;
  }

  return children;
};

export default AdminRoute;
