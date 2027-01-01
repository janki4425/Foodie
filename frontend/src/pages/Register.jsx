import { useEffect, useState } from "react";
import "./Register.css";
import { useNavigate, Link } from "react-router-dom";
import PasswordChecklist from "../components/PasswordChecklist";
import { isStrong } from "../utils/passwordRules";
import { debug } from "../utils/debug";
import Swal from "sweetalert2";

function Register() {
    const baseurl = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
    const navigate = useNavigate();

    const [role, setRole] = useState("customer");

    const [registerData, setRegisterData] = useState({
        name: "",
        restaurantName: "",
        email: "",
        password: "",
        confirmPassword: "",
        code: ""
    });

    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    const [sending, setSending] = useState(false);
    const [showPasswords, setShowPasswords] = useState({ password: false, confirmPassword: false });

    useEffect(() => {
        debug.log("register", "Register page mounted", { role });
        debug.checkApiUrl("register", baseurl);
    }, [baseurl, role]);

    const sendCode = async () => {
        debug.log("register", "Sending email verification code", {
            emailPresent: Boolean(registerData.email)
        });
        setSending(true);
        setMessage("");

        try {
            const response = await fetch(`${baseurl}/api/password/send-code`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: registerData.email })
            });

            const data = await response.json().catch(() => ({}));

            debug.log("register", "Email verification code response", {
                status: response.status,
                ok: response.ok
            });
            setMessage(data.message || "Unable to send the code");
            await Swal.fire({
                icon: response.ok ? "success" : "error",
                title: response.ok ? "Code sent" : "Unable to send code",
                text: data.message || "Unable to send the code"
            });
        } catch (error) {
            debug.error("register", "Email verification code request failed", error);
            setMessage("Unable to connect to server");
            await Swal.fire({ icon: "error", title: "Unable to connect", text: "Unable to connect to server" });
        } finally {
            setSending(false);
        }
    };

    // NORMAL REGISTRATION
    const handleRegister = async (e) => {
        e.preventDefault();
        setMessage("");

        if (!baseurl) {
            debug.error("register", "Registration aborted because API URL is missing");
            setMessage("API URL is not configured.");
            await Swal.fire({ icon: "error", title: "Configuration error", text: "API URL is not configured." });
            return;
        }

        if (registerData.password !== registerData.confirmPassword) {
            debug.warn("register", "Registration blocked: passwords do not match");
            setMessage("Passwords do not match!");
            await Swal.fire({ icon: "error", title: "Passwords do not match", text: "Please enter the same password in both fields." });
            return;
        }

        if (!isStrong(registerData.password)) {
            debug.warn("register", "Registration blocked: weak password");
            setMessage("Please meet all the password rules");
            await Swal.fire({ icon: "error", title: "Weak password", text: "Please meet all the password rules." });
            return;
        }

        debug.log("register", "Submitting registration", {
            role,
            emailPresent: Boolean(registerData.email),
            restaurantNamePresent: role === "foodPartner"
                ? Boolean(registerData.restaurantName)
                : undefined
        });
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
                    name: role === "foodPartner"
                        ? registerData.restaurantName
                        : registerData.name,
                    email: registerData.email,
                    password: registerData.password,
                    restaurantName: registerData.restaurantName,
                    code: registerData.code
                })
            });

            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                debug.warn("register", "Registration failed", {
                    role,
                    status: response.status,
                    message: data.message
                });
                setMessage(data.message || "Registration failed");
                await Swal.fire({ icon: "error", title: "Registration failed", text: data.message || "Registration failed" });
                return;
            }

            debug.log("register", "Registration succeeded", { role });
            if (role === "customer") {
                await Swal.fire({
                    icon: "success",
                    title: "Registration successful",
                    text: "Your account has been created. Please log in."
                });
                navigate("/login");
                return;
            }

            // Log the partner in so they see the approval waiting screen
            const loginResponse = await fetch(`${baseurl}/api/auth/food-partner/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify({
                    email: registerData.email,
                    password: registerData.password
                })
            });

            debug.log("register", "Partner automatic login result", {
                status: loginResponse.status,
                ok: loginResponse.ok
            });
            const partnerLoginData = await loginResponse.json().catch(() => ({}));
            if (!loginResponse.ok) {
                await Swal.fire({
                    icon: "error",
                    title: "Registration saved",
                    text: partnerLoginData.message || "Registration succeeded, but automatic login failed."
                });
                navigate("/login");
                return;
            }
            await Swal.fire({
                icon: "info",
                title: "Registration submitted",
                text: "Your food partner account is waiting for admin approval."
            });
            navigate(loginResponse.ok ? "/food-partner" : "/login");

        } catch (error) {
            debug.error("register", "Registration request failed", error);
            setMessage("Unable to connect to server");
            await Swal.fire({ icon: "error", title: "Unable to connect", text: "Unable to connect to server" });
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleRegister = () => {
        setMessage("");

        if (!baseurl) {
            debug.error("register", "Google registration aborted because API URL is missing");
            setMessage("API URL is not configured.");
            return;
        }

        const googleRole = role === "customer" ? "user" : "foodPartner";
        debug.log("register", "Starting Google OAuth redirect", { role: googleRole });
        window.location.assign(`${baseurl}/api/auth/google?role=${googleRole}`);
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
                    type="button"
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
                        onClick={() => {
                            setRole("customer");
                            setMessage("");
                        }}
                    >
                        Customer
                    </button>

                    <button
                        type="button"
                        className={role === "foodPartner" ? "active-role" : ""}
                        onClick={() => {
                            setRole("foodPartner");
                            setMessage("");
                        }}
                    >
                        Food Partner
                    </button>

                </div>

                {/* REGISTER FORM */}
                <form onSubmit={handleRegister}>

                    {role === "customer" && (
                        <>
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
                        </>
                    )}

                    {role === "foodPartner" && (
                        <>
                            <label>Restaurant Name</label>

                            <input
                                type="text"
                                placeholder="Enter your restaurant name"
                                required
                                maxLength={80}
                                value={registerData.restaurantName}
                                onChange={(e) =>
                                    setRegisterData({
                                        ...registerData,
                                        restaurantName: e.target.value
                                    })
                                }
                            />
                        </>
                    )}

                    <label>Email Address</label>

                    <input
                        type="email"
                        pattern="[^\s@]+@[^\s@]+\.[^\s@]+"
                        title="Enter a valid organization or personal email address"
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

                    <label>Email Code</label>

                    <div className="otp-row">
                        <input
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            placeholder="Enter the 6-digit code"
                            required
                            value={registerData.code}
                            onChange={(e) =>
                                setRegisterData({
                                    ...registerData,
                                    code: e.target.value
                                })
                            }
                        />

                        <button
                            type="button"
                            onClick={sendCode}
                            disabled={sending || !registerData.email}
                        >
                            {sending ? "Sending..." : "Send code"}
                        </button>
                    </div>

                    <label>Password</label>

                    <div style={{ position: "relative" }}>
                        <input
                            type={showPasswords.password ? "text" : "password"}
                            placeholder="Create password"
                            required
                            value={registerData.password}
                            onChange={(e) => setRegisterData({ ...registerData, password: e.target.value })}
                            style={{ width: "100%", paddingRight: "44px" }}
                        />
                        <button type="button" aria-label={showPasswords.password ? "Hide password" : "Show password"}
                            onClick={() => setShowPasswords(current => ({ ...current, password: !current.password }))}
                            style={{ position: "absolute", right: "8px", top: "50%", transform: "translateY(-50%)", width: "28px", height: "28px", display: "grid", placeItems: "center", border: 0, background: "transparent", cursor: "pointer", fontSize: "1.1rem", lineHeight: 1, padding: 0 }}>
                            {showPasswords.password ? "👁️" : "👁"}
                        </button>
                    </div>

                    <PasswordChecklist password={registerData.password} />

                    <label>Confirm Password</label>

                    <div style={{ position: "relative" }}>
                        <input
                            type={showPasswords.confirmPassword ? "text" : "password"}
                            placeholder="Confirm password"
                            required
                            value={registerData.confirmPassword}
                            onChange={(e) => setRegisterData({ ...registerData, confirmPassword: e.target.value })}
                            style={{ width: "100%", paddingRight: "44px" }}
                        />
                        <button type="button" aria-label={showPasswords.confirmPassword ? "Hide password" : "Show password"}
                            onClick={() => setShowPasswords(current => ({ ...current, confirmPassword: !current.confirmPassword }))}
                            style={{ position: "absolute", right: "8px", top: "50%", transform: "translateY(-50%)", width: "28px", height: "28px", display: "grid", placeItems: "center", border: 0, background: "transparent", cursor: "pointer", fontSize: "1.1rem", lineHeight: 1, padding: 0 }}>
                            {showPasswords.confirmPassword ? "👁️" : "👁"}
                        </button>
                    </div>

                    <button
                        type="submit"
                        className="submit-btn"
                        disabled={loading}
                    >
                        {loading ? "Creating Account..." : "Create Account →"}
                    </button>

                </form>

                {/* GOOGLE SIGN UP - BOTH ROLES */}
                                        <div className="google-divider">
                            <span>OR</span>
                        </div>

                        <div className="google-login">
                            <button
                                type="button"
                                className="submit-btn"
                                onClick={handleGoogleRegister}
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
                            marginTop: "10px",
                            textAlign: "center"
                        }}
                    >
                        {message}
                    </p>
                )}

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