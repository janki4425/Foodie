import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";

const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

const LOGIN_PATHS = {
    customer: "/api/auth/login",
    foodPartner: "/api/auth/food-partner/login"
};

const DASHBOARDS = {
    customer: "/customer",
    foodPartner: "/food-partner"
};

function Login() {
    const navigate = useNavigate();

    const [role, setRole] = useState("customer");
    const [loginData, setLoginData] = useState({
        email: "",
        password: ""
    });

    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);

        if (params.get("googleError") === "1") {
            setMessage("Google sign-in was unsuccessful. Please try again.");
        }
    }, []);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setLoginData((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    const handleRole = (newRole) => {
        setRole(newRole);
        setMessage("");
    };

    // Normal email/password login
    const handleLogin = async (e) => {
        e.preventDefault();
        setMessage("");

        if (!API_URL) {
            setMessage("VITE_API_URL is not set.");
            return;
        }

        setLoading(true);

        const url = `${API_URL}${LOGIN_PATHS[role]}`;

        try {
            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify(loginData)
            });

            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                setMessage(
                    data.message || `Login failed (${response.status})`
                );
                return;
            }

            navigate(DASHBOARDS[role]);

        } catch (error) {
            console.error(error);
            setMessage("Unable to connect to server.");
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleLogin = () => {
        setMessage("");

        if (!API_URL) {
            setMessage("VITE_API_URL is not set.");
            return;
        }

        const googleRole = role === "customer" ? "user" : "foodPartner";
        window.location.assign(`${API_URL}/api/auth/google?role=${googleRole}`);
    };

    return (
        <section className="auth-section">

            <div className="auth-image">
                <img
                    src="https://images.unsplash.com/photo-1547592180-85f173990554?w=900"
                    alt="Food"
                />

                <div className="auth-overlay">
                    <h2>Welcome Back!</h2>
                    <p>
                        Your favourite meals are just a few clicks away.
                    </p>
                </div>
            </div>

            <div className="auth-form-container">

                <button
                    type="button"
                    className="back-btn"
                    onClick={() => navigate("/")}
                >
                    ← Back to Home
                </button>

                <h1>Welcome Back!</h1>

                <p className="auth-subtitle">
                    Login to continue using Foodie.
                </p>

                <div className="role-selector">

                    <button
                        type="button"
                        className={role === "customer" ? "active-role" : ""}
                        onClick={() => handleRole("customer")}
                    >
                        Customer
                    </button>

                    <button
                        type="button"
                        className={role === "foodPartner" ? "active-role" : ""}
                        onClick={() => handleRole("foodPartner")}
                    >
                        Food Partner
                    </button>

                </div>

                <form onSubmit={handleLogin}>

                    <label htmlFor="email">
                        Email Address
                    </label>

                    <input
                        id="email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        placeholder="Enter your email"
                        required
                        value={loginData.email}
                        onChange={handleChange}
                    />

                    <label htmlFor="password">
                        Password
                    </label>

                    <input
                        id="password"
                        name="password"
                        type="password"
                        autoComplete="current-password"
                        placeholder="Enter your password"
                        required
                        value={loginData.password}
                        onChange={handleChange}
                    />

                    <Link to="/forgot-password" style={{ alignSelf: "flex-end" }}>
                        Forgot password?
                    </Link>

                    <button
                        type="submit"
                        className="submit-btn"
                        disabled={loading}
                    >
                        {loading ? "Logging in..." : "Login →"}
                    </button>

                </form>

                {/* Google login for both roles */}
                                        <div className="google-divider">
                            <span>OR</span>
                        </div>

                        <div className="google-login">
                            <button
                                type="button"
                                className="submit-btn"
                                onClick={handleGoogleLogin}
                                disabled={loading}
                            >
                                Continue with Google
                            </button>
                        </div>

                {message && (
                    <p
                        role="alert"
                        style={{
                            color: "red",
                            marginTop: "10px"
                        }}
                    >
                        {message}
                    </p>
                )}

                <p className="switch-text">
                    Don't have an account?{" "}
                    <Link to="/register">Register Now</Link>
                </p>

            </div>
        </section>
    );
}

export default Login;