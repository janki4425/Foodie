import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { debug } from "../utils/debug";
import Swal from "sweetalert2";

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

    const [message, setMessage] = useState(() => {
        const params = new URLSearchParams(window.location.search);

        if (params.get("googleError") === "1") {
            debug.warn("login", "Google OAuth returned an error");
            return "Google sign-in was unsuccessful. Please try again.";
        }

        return "";
    });
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    useEffect(() => {
        debug.log("login", "Login page mounted", { role });
        debug.checkApiUrl("login", API_URL);
    }, [role]);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setLoginData((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    const handleRole = (newRole) => {
        debug.log("login", "Login role changed", { role: newRole });
        setRole(newRole);
        setMessage("");
    };

    // Normal email/password login
    const handleLogin = async (e) => {
        e.preventDefault();
        setMessage("");

        if (!API_URL) {
            debug.error("login", "Login aborted because API URL is missing");
            setMessage("VITE_API_URL is not set.");
            await Swal.fire({ icon: "error", title: "Configuration error", text: "VITE_API_URL is not set." });
            return;
        }

        debug.log("login", "Submitting password login", {
            role,
            emailPresent: Boolean(loginData.email)
        });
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
                debug.warn("login", "Password login failed", {
                    role,
                    status: response.status,
                    message: data.message
                });
                const errorMessage = data.message || `Login failed (${response.status})`;
                setMessage(errorMessage);
                await Swal.fire({ icon: "error", title: "Login failed", text: errorMessage });
                return;
            }

            debug.log("login", "Password login succeeded", { role });
            await Swal.fire({
                icon: "success",
                title: "Login successful",
                text: data.message || `Welcome${data.user?.name ? `, ${data.user.name}` : ""}!`
            });
            navigate(DASHBOARDS[role]);

        } catch (error) {
            debug.error("login", "Password login request failed", error);
            setMessage("Unable to connect to server.");
            await Swal.fire({ icon: "error", title: "Unable to connect", text: "Unable to connect to server." });
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleLogin = () => {
        setMessage("");

        if (!API_URL) {
            debug.error("login", "Google login aborted because API URL is missing");
            setMessage("VITE_API_URL is not set.");
            return;
        }

        const googleRole = role === "customer" ? "user" : "foodPartner";
        debug.log("login", "Starting Google OAuth redirect", { role: googleRole });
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

                    <div style={{ position: "relative", height: "48px" }}>
                        <input
                            id="password"
                            name="password"
                            type={showPassword ? "text" : "password"}
                            autoComplete="current-password"
                            placeholder="Enter your password"
                            required
                            value={loginData.password}
                            onChange={handleChange}
                            style={{ width: "100%", height: "48px", paddingRight: "44px" }}
                        />
                        <button type="button" aria-label={showPassword ? "Hide password" : "Show password"}
                            onClick={() => setShowPassword(!showPassword)}
                            style={{ position: "absolute", right: "8px", top: "50%", marginTop: "-14px", width: "28px", height: "28px", display: "grid", placeItems: "center", border: 0, background: "transparent", cursor: "pointer", fontSize: "1.1rem", lineHeight: 1, padding: 0 }}>
                            {showPassword ? "👁️" : "👁"}
                        </button>
                    </div>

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
                                <svg className="google-symbol" viewBox="0 0 24 24" aria-hidden="true">
                                    <path fill="#4285F4" d="M21.6 12.23c0-.71-.06-1.39-.18-2.04H12v3.86h5.38a4.6 4.6 0 0 1-2 3.02v2.51h3.24c1.9-1.75 2.98-4.34 2.98-7.35Z" />
                                    <path fill="#34A853" d="M12 22c2.7 0 4.96-.9 6.62-2.42l-3.24-2.51c-.9.61-2.05.97-3.38.97-2.61 0-4.82-1.76-5.61-4.13H3.04v2.59A10 10 0 0 0 12 22Z" />
                                    <path fill="#FBBC05" d="M6.39 13.91a6 6 0 0 1 0-3.82V7.5H3.04a10 10 0 0 0 0 9.0l3.35-2.59Z" />
                                    <path fill="#EA4335" d="M12 5.96c1.47 0 2.79.51 3.83 1.5l2.87-2.87A9.62 9.62 0 0 0 12 2a10 10 0 0 0-8.96 5.5l3.35 2.59c.79-2.37 3-4.13 5.61-4.13Z" />
                                </svg>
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