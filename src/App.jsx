import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import Login from "./components/Login.jsx";
import AdminDashboard from "./components/AdminDashboard.jsx";
import LiftingEmpForm from "./components/LiftingEmpForm.jsx";
import PumpingEmpForm from "./components/PumpingEmpForm.jsx";
import STPEmpForm from "./components/STPEmpForm.jsx";
import LogoutButton from "./components/LogoutButton"; // Correct import, optional in App.jsx if not shown globally

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/admin-dashboard" element={<AdminDashboard />} />
        <Route path="/lifting-dashboard/:id" element={<LiftingEmpForm />} />
        <Route path="/pumping-dashboard/:id" element={<PumpingEmpForm />} />
        <Route path="/stp-dashboard/:id" element={<STPEmpForm />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
