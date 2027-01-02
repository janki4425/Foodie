import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";

const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

function ProtectedRoute({ children, role }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch(`${API_URL}/api/auth/me`, { credentials: "include" })
            .then(async (response) => {
                const data = await response.json().catch(() => ({}));

                if (!response.ok || !data.role) {
                    throw new Error(`${response.status}: ${data.message || "Unexpected response"}`);
                }

                setUser(data);
            })
            .catch((error) => {
                console.warn("Login check failed:", error.message);
                setUser(null);
            })
            .finally(() => setLoading(false));
    }, []);

    if (loading) return <h2>Loading...</h2>;

    if (!user) return <Navigate to="/login" replace />;

    if (user.role !== role) {
        return <Navigate to={user.role === "user" ? "/customer" : "/food-partner"} replace />;
    }

    return children;
}

export default ProtectedRoute;