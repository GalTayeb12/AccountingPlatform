import React, { useEffect, useState } from "react";
import { Routes, Route, Navigate, useNavigate } from "react-router-dom";
import api from "./api";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Matching from "./pages/Matching";

import ConnectAccountant from "./pages/ConnectAccountant";
import AccountantClients from "./pages/AccountantClients";


import BusinessDashboard from "./pages/BusinessDashboard";
import AccountantDashboard from "./pages/AccountantDashboard";
import DashboardLayout from "./layout/DashboardLayout";

function PrivateRoute({ children, me }) {
  const token = localStorage.getItem("access_token");
  if (!token) return <Navigate to="/login" replace />;
  if (!me) return <div style={{ padding: 20 }}>Loading user...</div>;
  return children;
}

export default function App() {
  const [me, setMe] = useState(null);
  const [loading, setLoading] = useState(true);
  const nav = useNavigate();

  const logout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    setMe(null);
    nav("/login");
  };

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    if (!token) {
      setLoading(false);
      return;
    }

    api
      .get("/me/")
      .then((res) => setMe(res.data))
      .catch(() => logout())
      .finally(() => setLoading(false));
    // eslint-disable-next-line
  }, []);

  if (loading) return <div style={{ padding: 20 }}>Loading...</div>;

  return (
    <Routes>
      <Route
        path="/"
        element={me ? <Navigate to="/dashboard" replace /> : <Navigate to="/login" replace />}
      />

      <Route path="/login" element={<Login onLogin={(user) => setMe(user)} />} />
      <Route path="/register" element={<Register />} />

      <Route
        path="/dashboard/*"
        element={
          <PrivateRoute me={me}>
            <DashboardLayout me={me} onLogout={logout} />
          </PrivateRoute>
        }
      >
        <Route
          index
          element={
            me?.role === "BUSINESS"
              ? <BusinessDashboard me={me} />
              : <AccountantDashboard me={me} />
          }
        />

        <Route path="matching" element={<Matching me={me} />} />
        <Route path="clients" element={<AccountantClients />} />
        <Route path="review" element={<Matching me={me} />} />
        <Route path="matching/:id" element={<Matching me={me} />} />
        <Route path="connect-accountant" element={me?.role === "BUSINESS" ? <ConnectAccountant /> : <Navigate to="/dashboard" replace />}
        />


      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
