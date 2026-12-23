
import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";

function ProtectedRoute({ children, role }) {
    const baseurl = import.meta.env.VITE_API_URL;
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch(`${baseurl}/api/auth/me`, {
            credentials: "include"
        })
            .then(response => {
                if (!response.ok) {
                    throw new Error("Not logged in");
                }
                return response.json();
            })
            .then(data => {
                setUser(data);
            })
            .catch(() => {
                setUser(null);
            })
            .finally(() => {
                setLoading(false);
            });
    }, []);

    if (loading) {
        return <h2>Loading...</h2>;
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (user.role !== role) {
        return (
            <Navigate
                to={user.role === "user" ? "/customer" : "/food-partner"}
                replace
            />
        );
    }

    return children;
}

export default ProtectedRoute;
