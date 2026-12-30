import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import "./App.css";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import CustomerDashboard from "./pages/CustomerDashboard";
import FoodPartnerDashboard from "./pages/FoodPartnerDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import ProtectedRoute from "./components/ProtectedRoute";
import PartnerGate from "./components/PartnerGate";
import Profile from "./pages/Profile";
import PartnerProfile from "./pages/PartnerProfile";
import Legal from "./pages/Legal";
import ForgotPassword from "./pages/ForgotPassword";

function App() {
    return (
        <BrowserRouter>
            <Routes>

                <Route path="/" element={<Home />} />

                <Route path="/login" element={<Login />} />

                <Route path="/register" element={<Register />} />

                <Route
                    path="/customer"
                    element={
                        <ProtectedRoute role="user">
                            <CustomerDashboard />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/food-partner"
                    element={
                        <ProtectedRoute role="foodPartner">
                            <PartnerGate>
                                <FoodPartnerDashboard />
                            </PartnerGate>
                        </ProtectedRoute>
                    }
                />

                {/* Admin page has its own login */}
                <Route path="/admin" element={<AdminDashboard />} />

                <Route path="/privacy" element={<Legal type="privacy" />} />
                <Route path="/terms" element={<Legal type="terms" />} />

                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ForgotPassword />} />

                <Route path="/profile" element={<ProtectedRoute role="user"><Profile /></ProtectedRoute>} />
                <Route path="/partner-profile" element={<ProtectedRoute role="foodPartner"><PartnerProfile /></ProtectedRoute>} />

                <Route path="*" element={<Navigate to="/" replace />} />

            </Routes>
        </BrowserRouter>
    );
}

export default App;