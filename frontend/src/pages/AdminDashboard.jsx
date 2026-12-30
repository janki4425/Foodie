import { useCallback, useEffect, useState } from "react";
import Swal from "sweetalert2";
import Analytics from "../components/Analytics";
import "./AdminDashboard.css";

const baseurl = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

async function api(path, method = "GET", body) {
    const response = await fetch(`${baseurl}/api/admin${path}`, {
        method,
        credentials: "include",
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        const error = new Error(data.message || "Request failed");
        error.status = response.status;
        throw error;
    }

    return data;
}

function AdminDashboard() {
    const [loggedIn, setLoggedIn] = useState(false);
    const [tab, setTab] = useState("pending");
    const [partners, setPartners] = useState([]);
    const [login, setLogin] = useState({ email: "", password: "" });
    const [message, setMessage] = useState("");
    const [busyId, setBusyId] = useState(null);
    const [showPassword, setShowPassword] = useState(false);

    const load = useCallback(async () => {
        try {
            const data = await api(`/partners?status=${tab}`);
            setPartners(data.partners);
            setLoggedIn(true);
        } catch (error) {
            if (error.status === 401) setLoggedIn(false);
            else setMessage(error.message);
        }
    }, [tab]);

    useEffect(() => {
        load();
    }, [load]);

    async function handleLogin(e) {
        e.preventDefault();
        setMessage("");

        try {
            await api("/login", "POST", login);
            setLogin({ email: "", password: "" });
            await load();
        } catch (error) {
            setMessage(error.message);
        }
    }

    async function handleLogout() {
        await api("/logout", "POST").catch(() => {});
        setLoggedIn(false);
        setPartners([]);
        setMessage("");
    }

    async function decide(id, status) {
        let reason = "";

        if (status === "rejected") {
            const result = await Swal.fire({
                title: "Reject food partner",
                input: "text",
                inputLabel: "Reason for rejection (shown to the partner)",
                inputPlaceholder: "Enter a reason",
                showCancelButton: true,
                confirmButtonText: "Reject",
                inputValidator: value => value.trim() ? undefined : "Please enter a rejection reason"
            });
            if (!result.isConfirmed) return;
            reason = result.value.trim();
        }

        setBusyId(id);
        setMessage("");

        try {
            const data = await api(`/partners/${id}`, "PATCH", { status, reason });
            setMessage(data.message);
            await load();
        } catch (error) {
            setMessage(error.message);
        } finally {
            setBusyId(null);
        }
    }

    async function sendEmail(id) {
        setBusyId(id);
        setMessage("");

        try {
            const data = await api(`/partners/${id}/email`, "POST");
            setMessage(data.message);
        } catch (error) {
            setMessage(error.message);
        } finally {
            setBusyId(null);
        }
    }

    if (!loggedIn) {
        return (
            <main className="admin admin-login">
                <form className="admin-card" onSubmit={handleLogin}>
                    <h1>Admin Login</h1>
                    <input type="email" placeholder="Admin email" required value={login.email}
                        onChange={(e) => setLogin({ ...login, email: e.target.value })} />
                    <div style={{ position: "relative" }}>
                        <input type={showPassword ? "text" : "password"} placeholder="Password" required value={login.password}
                            onChange={(e) => setLogin({ ...login, password: e.target.value })} style={{ width: "100%", paddingRight: "44px" }} />
                        <button type="button" className="admin-btn" aria-label={showPassword ? "Hide password" : "Show password"}
                            onClick={() => setShowPassword(!showPassword)}
                            style={{ position: "absolute", right: "8px", top: "50%", transform: "translateY(-50%)", width: "28px", height: "28px", display: "grid", placeItems: "center", padding: 0, fontSize: "1.1rem", lineHeight: 1, background: "transparent", color: "inherit" }}>
                            {showPassword ? "👁️" : "👁"}
                        </button>
                    </div>
                    <button type="submit" className="admin-btn admin-primary">Login</button>
                    {message && <p role="alert">{message}</p>}
                </form>
            </main>
        );
    }

    return (
        <main className="admin" style={{ maxWidth: "1200px" }}>
            <header className="admin-row">
                <h1>Admin Dashboard</h1>
                <button type="button" className="admin-btn" onClick={handleLogout}>Logout</button>
            </header>

            <Analytics admin />

            <h2>Food partners</h2>

            <nav className="admin-tabs">
                {["pending", "approved", "rejected"].map((name) => (
                    <button key={name} type="button"
                        className={`admin-btn ${tab === name ? "admin-primary" : ""}`}
                        onClick={() => { setTab(name); setPartners([]); setMessage(""); }}>
                        {name[0].toUpperCase() + name.slice(1)}
                    </button>
                ))}
                <button type="button" className="admin-btn" onClick={load}>↻ Refresh</button>
            </nav>

            {message && <p role="status" className="admin-message">{message}</p>}
            {partners.length === 0 && <p>No {tab} food partners.</p>}

            {partners.map((partner) => (
                <article className="admin-card admin-row" key={partner._id}>
                    <div>
                        <strong>{partner.restaurantName || "Restaurant name not added"}</strong>
                        <p>{partner.name} · {partner.email}</p>
                        <small>Registered {new Date(partner.createdAt).toLocaleDateString("en-IN")}</small>
                    </div>
                    <div className="admin-tabs">
                        {tab !== "pending" && (
                            <button type="button" className="admin-btn" disabled={busyId === partner._id}
                                onClick={() => sendEmail(partner._id)}>
                                Send email
                            </button>
                        )}
                        {tab !== "approved" && (
                            <button type="button" className="admin-btn admin-approve" disabled={busyId === partner._id}
                                onClick={() => decide(partner._id, "approved")}>
                                Approve
                            </button>
                        )}
                        {tab !== "rejected" && (
                            <button type="button" className="admin-btn admin-reject" disabled={busyId === partner._id}
                                onClick={() => decide(partner._id, "rejected")}>
                                Reject
                            </button>
                        )}
                    </div>
                </article>
            ))}
        </main>
    );
}

export default AdminDashboard;