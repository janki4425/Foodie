
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";

function Login() {
    const baseurl = import.meta.env.VITE_API_URL;
    const navigate = useNavigate();

    const [role, setRole] = useState("customer");

    const [loginData, setLoginData] = useState({
        email: "",
        password: ""
    });

    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e) => {
        e.preventDefault();

        setMessage("");
        setLoading(true);

        const url = role === "customer"
            ? `${baseurl}/api/auth/login`
            : `${baseurl}/api/auth/food-partner/login`;

        try {
            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify(loginData)
            });

            const data = await response.json();

            if (!response.ok) {
                setMessage(data.message || "Login failed");
                return;
            }

            // Redirect according to account type
            if (role === "customer") {
                navigate("/customer");
            } else {
                navigate("/food-partner");
            }

        } catch (error) {
            console.error(error);
            setMessage("Unable to connect to server");
        } finally {
            setLoading(false);
        }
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
                    className="back-btn"
                    onClick={() => navigate("/")}
                >
                    ← Back to Home
                </button>

                <h1>Welcome Back!</h1>

                <p className="auth-subtitle">
                    Login to continue using Foodie.
                </p>

                {/* ROLE SELECTOR */}
                <div className="role-selector">

                    <button
                        type="button"
                        className={role === "customer" ? "active-role" : ""}
                        onClick={() => setRole("customer")}
                    >
                        Customer
                    </button>

                    <button
                        type="button"
                        className={role === "foodPartner" ? "active-role" : ""}
                        onClick={() => setRole("foodPartner")}
                    >
                        Food Partner
                    </button>

                </div>

                {/* LOGIN FORM */}
                <form onSubmit={handleLogin}>

                    <label>Email Address</label>

                    <input
                        type="email"
                        placeholder="Enter your email"
                        required
                        value={loginData.email}
                        onChange={(e) =>
                            setLoginData({
                                ...loginData,
                                email: e.target.value
                            })
                        }
                    />

                    <label>Password</label>

                    <input
                        type="password"
                        placeholder="Enter your password"
                        required
                        value={loginData.password}
                        onChange={(e) =>
                            setLoginData({
                                ...loginData,
                                password: e.target.value
                            })
                        }
                    />

                    <button
                        type="submit"
                        className="submit-btn"
                        disabled={loading}
                    >
                        {loading ? "Logging in..." : "Login →"}
                    </button>

                    {message && (
                        <p style={{ color: "red", marginTop: "10px" }}>
                            {message}
                        </p>
                    )}

                </form>

                <p className="switch-text">
                    Don't have an account?{" "}
                    <Link to="/register">
                        Register Now
                    </Link>
                </p>

            </div>

        </section>
    );
}

export default Login;
