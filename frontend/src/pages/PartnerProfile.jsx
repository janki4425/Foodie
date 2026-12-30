import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "./Profile.css";

const baseurl = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

function PartnerProfile() {
    const [user, setUser] = useState(null);
    const [details, setDetails] = useState({ name: "", restaurantName: "", phone: "" });
    const [passwords, setPasswords] = useState({ currentPassword: "", newPassword: "", confirm: "" });
    const [message, setMessage] = useState("");
    const [busy, setBusy] = useState(false);
    const [showPasswords, setShowPasswords] = useState({});

    async function call(path, options = {}) {
        setBusy(true);
        setMessage("");
        try {
            const response = await fetch(`${baseurl}/api/partner-profile${path}`, { credentials: "include", ...options });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(data.message || "Request failed");
            setUser(data.user);
            setMessage(data.message || "");
            return data.user;
        } catch (error) {
            setMessage(error.message);
        } finally {
            setBusy(false);
        }
    }

    const json = (method, body) => ({
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
    });

    useEffect(() => {
        call("").then(found => found && setDetails({
            name: found.name,
            restaurantName: found.restaurantName,
            phone: found.phone
        }));
    }, []);

    function uploadPhoto(e) {
        const file = e.target.files[0];
        if (!file) return;
        const body = new FormData();
        body.append("photo", file);
        call("/photo", { method: "POST", body });
        e.target.value = "";
    }

    async function changePassword(e) {
        e.preventDefault();
        if (passwords.newPassword !== passwords.confirm) return setMessage("New passwords do not match");
        if (await call("/password", json("PUT", passwords))) {
            setPasswords({ currentPassword: "", newPassword: "", confirm: "" });
        }
    }

    const passwordField = (key, label) => (
        <label>
            {label}
            <div className="pf-password" style={{ position: "relative" }}>
                <input type={showPasswords[key] ? "text" : "password"} required value={passwords[key]}
                    onChange={e => setPasswords({ ...passwords, [key]: e.target.value })} />
                <button type="button" aria-label={showPasswords[key] ? "Hide password" : "Show password"}
                    onClick={() => setShowPasswords(current => ({ ...current, [key]: !current[key] }))}>
                    {showPasswords[key] ? "👁️" : "👁"}
                </button>
            </div>
        </label>
    );

    return (
        <main className="pf">
            <Link to="/food-partner" className="pf-back">← Back to dashboard</Link>
            {message && <p className="pf-message" role="status">{message}</p>}
            {user && (
                <>
                    <section className="pf-card pf-head">
                        {user.avatar
                            ? <img src={`${user.avatar}?tr=w-240,h-240`} alt="Profile" />
                            : <span>{user.name[0].toUpperCase()}</span>}
                        <div>
                            <h1>{user.name}</h1>
                            <p>{user.restaurantName}</p>
                            <p>{user.email}</p>
                            <label className="pf-upload">
                                Change photo (max 2 MB)
                                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadPhoto} hidden />
                            </label>
                        </div>
                    </section>

                    <form className="pf-card" onSubmit={e => {
                        e.preventDefault();
                        call("", json("PUT", details));
                    }}>
                        <h2>My details</h2>
                        <label>Full name
                            <input required maxLength={60} value={details.name}
                                onChange={e => setDetails({ ...details, name: e.target.value })} />
                        </label>
                        <label>Restaurant name
                            <input required maxLength={80} value={details.restaurantName}
                                onChange={e => setDetails({ ...details, restaurantName: e.target.value })} />
                        </label>
                        <label>Mobile number
                            <input inputMode="numeric" maxLength={10} value={details.phone}
                                onChange={e => setDetails({ ...details, phone: e.target.value })} />
                        </label>
                        <button disabled={busy}>Save details</button>
                    </form>

                    <form className="pf-card" onSubmit={changePassword}>
                        <h2>{user.hasPassword ? "Change password" : "Set a password"}</h2>
                        {user.hasPassword && passwordField("currentPassword", "Current password")}
                        {passwordField("newPassword", "New password")}
                        {passwordField("confirm", "Confirm new password")}
                        <button disabled={busy}>Update password</button>
                    </form>
                </>
            )}
        </main>
    );
}

export default PartnerProfile;
