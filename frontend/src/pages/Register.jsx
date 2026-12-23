
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";

function Register() {
    const baseurl = import.meta.env.VITE_API_URL;
    const navigate = useNavigate();

    const [role, setRole] = useState("customer");

    const [registerData, setRegisterData] = useState({
        name: "",
        email: "",
        password: "",
        confirmPassword: ""
    });

    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    const handleRegister = async (e) => {
        e.preventDefault();

        setMessage("");

        if (registerData.password !== registerData.confirmPassword) {
            setMessage("Passwords do not match!");
            return;
        }

        if (registerData.password.length < 6) {
            setMessage("Password must be at least 6 characters");
            return;
        }

        setLoading(true);

        const url = role === "customer"
            ? `${baseurl}/api/auth/register`
            : `${baseurl}/api/auth/food-partner/register`;

        try {
            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    name: registerData.name,
                    email: registerData.email,
                    password: registerData.password
                })
            });

            const data = await response.json();

            if (!response.ok) {
                setMessage(data.message || "Registration failed");
                return;
            }

            alert("Registration successful! Please login.");

            navigate("/login");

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
                    src="https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=900"
                    alt="Delicious food"
                />

                <div className="auth-overlay">
                    <h2>Join Foodie Today!</h2>
                    <p>
                        Discover great food and amazing experiences.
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

                <h1>Create Account</h1>

                <p className="auth-subtitle">
                    Sign up and start your food journey.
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

                {/* REGISTER FORM */}
                <form onSubmit={handleRegister}>

                    <label>Full Name</label>

                    <input
                        type="text"
                        placeholder="Enter your name"
                        required
                        value={registerData.name}
                        onChange={(e) =>
                            setRegisterData({
                                ...registerData,
                                name: e.target.value
                            })
                        }
                    />

                    <label>Email Address</label>

                    <input
                        type="email"
                        placeholder="Enter your email"
                        required
                        value={registerData.email}
                        onChange={(e) =>
                            setRegisterData({
                                ...registerData,
                                email: e.target.value
                            })
                        }
                    />

                    <label>Password</label>

                    <input
                        type="password"
                        placeholder="Create password"
                        required
                        value={registerData.password}
                        onChange={(e) =>
                            setRegisterData({
                                ...registerData,
                                password: e.target.value
                            })
                        }
                    />

                    <label>Confirm Password</label>

                    <input
                        type="password"
                        placeholder="Confirm password"
                        required
                        value={registerData.confirmPassword}
                        onChange={(e) =>
                            setRegisterData({
                                ...registerData,
                                confirmPassword: e.target.value
                            })
                        }
                    />

                    <button
                        type="submit"
                        className="submit-btn"
                        disabled={loading}
                    >
                        {loading ? "Creating Account..." : "Create Account →"}
                    </button>

                    {message && (
                        <p style={{ color: "red", marginTop: "10px" }}>
                            {message}
                        </p>
                    )}

                </form>

                <p className="switch-text">
                    Already have an account?{" "}
                    <Link to="/login">
                        Login
                    </Link>
                </p>

            </div>

        </section>
    );
}

export default Register;
