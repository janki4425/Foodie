import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";

const baseurl = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

const box = {
    minHeight: "100vh", display: "flex", flexDirection: "column", gap: "14px",
    alignItems: "center", justifyContent: "center", textAlign: "center", padding: "24px"
};
const button = {
    padding: "12px 22px", border: 0, borderRadius: "10px", cursor: "pointer",
    background: "#f15a24", color: "#fff", fontWeight: "bold"
};

// Shows the dashboard only after the admin approves the partner
function PartnerGate({ children }) {
    const navigate = useNavigate();
    const [partner, setPartner] = useState(null);
    const [error, setError] = useState("");
    const [restaurantName, setRestaurantName] = useState("");
    const [permission, setPermission] = useState(
        "Notification" in window ? Notification.permission : "unsupported"
    );

    const check = useCallback(async () => {
        try {
            const response = await fetch(`${baseurl}/api/partner/status`, { credentials: "include" });

            if (response.status === 401) return navigate("/login", { replace: true });
            if (!response.ok) throw new Error();

            setPartner(await response.json());
            setError("");
        } catch {
            setError("Unable to check your approval. Please try again.");
        }
    }, [navigate]);

    const status = partner?.status;
    const [approvalAlertShown, setApprovalAlertShown] = useState(false);

    useEffect(() => {
        if (status === "approved") return;

        check();
        const timer = setInterval(check, 15000);
        return () => clearInterval(timer);
    }, [status, check]);

    useEffect(() => {
        if (!partner || approvalAlertShown) return;

        if (partner.status === "pending") {
            setApprovalAlertShown(true);
            Swal.fire({
                icon: "info",
                title: "Waiting for admin approval",
                text: "Your food partner account is registered and waiting for an admin to approve it."
            });
        } else if (partner.status === "rejected") {
            setApprovalAlertShown(true);
            Swal.fire({
                icon: "error",
                title: "Registration not approved",
                text: partner.rejectionReason || "The admin did not approve this account."
            });
        } else if (partner.status === "approved" && partner.approvalNotice) {
            setApprovalAlertShown(true);
            Swal.fire({
                icon: "success",
                title: "Account approved",
                text: "The admin approved your food partner account. You can now open your dashboard."
            });
        }
    }, [partner, approvalAlertShown]);

    // Browser pop-up when the approval arrives (needs permission)
    const approvalNotice = partner?.approvalNotice;

    useEffect(() => {
        if (!approvalNotice || permission !== "granted") return;

        try {
            new Notification("Foodie", {
                body: "Your food partner account is approved!",
                tag: "partner-approved"
            });
        } catch {
            // Some mobile browsers block this; the on-screen message still shows
        }
    }, [approvalNotice, permission]);

    async function send(path, method, body) {
        const response = await fetch(`${baseurl}/api/partner${path}`, {
            method,
            credentials: "include",
            headers: body ? { "Content-Type": "application/json" } : undefined,
            body: body ? JSON.stringify(body) : undefined
        });

        if (!response.ok) throw new Error();
    }

    async function openDashboard() {
        // Even if saving fails, let the partner continue
        await send("/notice-seen", "POST").catch(() => {});
        setPartner((current) => ({ ...current, approvalNotice: false }));
    }

    async function saveRestaurant(e) {
        e.preventDefault();

        try {
            await send("/restaurant", "PUT", { restaurantName });
            await check();
        } catch {
            setError("Unable to save the restaurant name.");
        }
    }

    async function logout() {
        await fetch(`${baseurl}/api/auth/food-partner/logout`, {
            method: "POST",
            credentials: "include"
        }).catch(() => {});
        navigate("/login", { replace: true });
    }

    if (status === "approved" && !partner.approvalNotice) return children;

    if (status === "approved") {
        return (
            <main style={box}>
                <span style={{ fontSize: "3rem" }}>🎉</span>
                <h1 style={{ fontSize: "1.6rem", fontWeight: 800 }}>Your account is approved!</h1>
                <p>The admin accepted your request. You can now add your food items.</p>
                <button type="button" style={button} onClick={openDashboard}>Open Dashboard</button>
            </main>
        );
    }

    const rejected = status === "rejected";

    return (
        <main style={box}>
            {!partner ? (
                <p>{error || "Checking your account..."}</p>
            ) : (
                <>
                    <span style={{ fontSize: "3rem" }}>{rejected ? "❌" : "⏳"}</span>
                    <h1 style={{ fontSize: "1.6rem", fontWeight: 800 }}>
                        {rejected ? "Registration not approved" : "Waiting for admin approval"}
                    </h1>
                    <p>
                        {rejected
                            ? `The admin did not approve this account. ${partner.rejectionReason}`
                            : `Hi ${partner.name}, you can add food once the admin accepts your request. You will be notified here.`}
                    </p>
                    {!rejected && <p style={{ color: "#7a736b" }}>This page updates automatically.</p>}
                    {!rejected && !partner.restaurantName && (
                        <form onSubmit={saveRestaurant} style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                            <input
                                required
                                maxLength={80}
                                placeholder="Your restaurant name"
                                value={restaurantName}
                                onChange={(e) => setRestaurantName(e.target.value)}
                                style={{ padding: "12px", border: "1px solid #d8d1c8", borderRadius: "10px" }}
                            />
                            <button type="submit" style={button}>Save</button>
                        </form>
                    )}
                    {!rejected && permission === "default" && (
                        <button type="button" style={button}
                            onClick={() => Notification.requestPermission().then(setPermission)}>
                            🔔 Notify me
                        </button>
                    )}
                    {error && <p style={{ color: "red" }}>{error}</p>}
                    {!rejected && <button type="button" style={button} onClick={check}>Check again</button>}
                    <button type="button" style={button} onClick={logout}>Logout</button>
                </>
            )}
        </main>
    );
}

export default PartnerGate;