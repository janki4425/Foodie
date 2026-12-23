
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import "./App.css";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import CustomerDashboard from "./pages/CustomerDashboard";
import FoodPartnerDashboard from "./pages/FoodPartnerDashboard";
import ProtectedRoute from "./components/ProtectedRoute";

function App() {
  const baseurl = import.meta.env.VITE_API_URL;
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
                            <FoodPartnerDashboard />
                        </ProtectedRoute>
                    }
                />

                <Route path="*" element={<Navigate to="/" replace />} />

            </Routes>
        </BrowserRouter>
    );
}

export default App;
