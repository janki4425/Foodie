import { useState } from "react";
import { Link } from "react-router-dom";
import PasswordChecklist from "../components/PasswordChecklist";
import { isStrong } from "../utils/passwordRules";
import "./ForgotPassword.css";

const baseurl = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
// Step 1: ask for a code. Step 2: enter it with a new password.
function ForgotPassword() {
    const [step, setStep] = useState(1);
    const [form, setForm] = useState({ role: "customer", email: "", code: "", password: "" });
    const [showPassword, setShowPassword] = useState(false);
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);
    const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    async function handleSubmit(e) {
        e.preventDefault(); // stops the page from reloading
        setMessage("");

        if (step === 2 && !isStrong(form.password)) {
            return setMessage("Please meet all the password rules");
        }

        setLoading(true);

        try {
            const response = await fetch(`${baseurl}/api/password/${step === 1 ? "forgot" : "reset"}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(form)
            });
            const data = await response.json().catch(() => ({}));

            setMessage(data.message || "Something went wrong");
            if (response.ok) setStep(step + 1);
        } catch {
            setMessage("Unable to connect to server");
        } finally {
            setLoading(false);
        }
    }

    return (
        <main className="fp-page">
            <form className="fp-card" onSubmit={handleSubmit}>
                <span className="fp-icon">{step === 3 ? "✅" : "🔒"}</span>
                <h1>{step === 3 ? "All done" : "Reset password"}</h1>

                {step === 1 && (
                    <>
                        <label htmlFor="role">Account type</label>
                        <select id="role" name="role" value={form.role} onChange={update}>
                            <option value="customer">Customer</option>
                            <option value="foodPartner">Food Partner</option>
                        </select>

                        <label htmlFor="email">Email address</label>
                        <input id="email" name="email" type="email" required
                            value={form.email} onChange={update} />
                    </>
                )}

                {step === 2 && (
                    <>
                        <label htmlFor="code">6-digit code</label>
                        <input id="code" name="code" inputMode="numeric" maxLength={6} required
                            value={form.code} onChange={update} />

                        <label htmlFor="password">New password</label>
                        <div style={{ position: "relative" }}>
                            <input id="password" name="password" type={showPassword ? "text" : "password"} required
                                value={form.password} onChange={update} style={{ width: "100%", paddingRight: "44px" }} />
                            <button type="button" aria-label={showPassword ? "Hide password" : "Show password"}
                                onClick={() => setShowPassword(!showPassword)}
                                style={{ position: "absolute", right: "8px", top: "50%", transform: "translateY(-50%)", width: "28px", height: "28px", display: "grid", placeItems: "center", border: 0, background: "transparent", cursor: "pointer", fontSize: "1.1rem", lineHeight: 1, padding: 0 }}>
                                {showPassword ? "👁️" : "👁"}
                            </button>
                        </div>

                        <PasswordChecklist password={form.password} />
                    </>
                )}

                {step < 3 && (
                    <button type="submit" className="fp-btn" disabled={loading}>
                        {loading ? "Please wait..." : step === 1 ? "Send code" : "Change password"}
                    </button>
                )}

                {step === 2 && (
                    <button type="button" className="fp-back" style={{ border: 0, background: "none" }}
                        onClick={() => { setStep(1); setMessage(""); }}>
                        Didn’t get a code? Try again
                    </button>
                )}

                {message && <p className="fp-message" role="status">{message}</p>}
                <Link className="fp-back" to="/login">← Back to Login</Link>
            </form>
        </main>
    );
}

export default ForgotPassword;