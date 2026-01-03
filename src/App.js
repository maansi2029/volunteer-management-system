// src/App.js
import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route
} from "react-router-dom";

import { UserProvider } from "./UserContext";

// Layout Components
import Header from "./components/Header";
import Footer from "./components/Footer";

// Auth Pages
import Login from "./Login";
import Signup from "./Signup";
import ForgotPassword from "./ForgotPassword";
import ForgotUserId from "./ForgotUserId";
// Volunteer Pages
import Dashboard from "./Dashboard";
import Volunteer from "./Volunteer";
import VolunteerProfile from "./VolunteerProfile";
import VolunteerDetails from "./VolunteerDetails";
import MySignups from "./MySignups";


// Admin Pages
import AdminDashboard from "./AdminDashboard";
import AdminEvents from "./AdminEvents";
import ProfileSearch from "./ProfileSearch";
import AdminSignups from "./AdminSignups";

import NotAuthorized from "./NotAuthorized";

import PrivateRoute from "./PrivateRoute";
import AdminRoute from "./AdminRoute";

import "./App.css";

const App = () => {
  return (
    <UserProvider>
      <Router>
        {/* ALWAYS SHOW HEADER */}
        <Header />

        <div className="page-content">
          <Routes>
            {/* AUTH ROUTES */}
            <Route path="/" element={<Login />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/forgot-userid" element={<ForgotUserId />} />

            {/* VOLUNTEER ROUTES */}
            <Route
              path="/dashboard"
              element={
                <PrivateRoute>
                  <Dashboard />
                </PrivateRoute>
              }
            />
            <Route
  path="/volunteer"
  element={
    <PrivateRoute>
      <Volunteer />
    </PrivateRoute>
  }
/>
<Route
  path="/my-signups"
  element={
    <PrivateRoute>
      <MySignups />
    </PrivateRoute>
  }
/>
<Route
  path="/profile/:uid"
  element={
    <PrivateRoute>
      <VolunteerProfile />
    </PrivateRoute>
  }
/>
            <Route
              path="/profile/:volunteerId"
              element={
                <PrivateRoute>
                  <VolunteerDetails />
                </PrivateRoute>
              }
            />

            {/* ADMIN ROUTES */}
            <Route
              path="/admin"
              element={
                <AdminRoute>
                  <AdminDashboard />
                </AdminRoute>
              }
            />
            <Route
  path="/admin/signups"
  element={
    <AdminRoute>
      <AdminSignups />
    </AdminRoute>
  }
/>


            <Route
              path="/admin/events"
              element={
                <AdminRoute>
                  <AdminEvents />
                </AdminRoute>
              }
            />

            <Route
              path="/profile-search"
              element={
                <AdminRoute>
                  <ProfileSearch />
                </AdminRoute>
              }
            />

            {/* UNAUTHORIZED PAGE */}
            <Route path="/not-authorized" element={<NotAuthorized />} />

            {/* FALLBACK */}
            <Route path="*" element={<Login />} />
          </Routes>
        </div>

        {/* ALWAYS SHOW FOOTER */}
        <Footer />
      </Router>
    </UserProvider>
  );
};

export default App;
