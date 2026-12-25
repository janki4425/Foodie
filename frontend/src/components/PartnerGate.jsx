import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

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

    useEffect(() => {
        if (status === "approved") return;

        check();
        const timer = setInterval(check, 15000);
        return () => clearInterval(timer);
    }, [status, check]);

    async function logout() {
        await fetch(`${baseurl}/api/auth/food-partner/logout`, {
            method: "POST",
            credentials: "include"
        }).catch(() => {});
        navigate("/login", { replace: true });
    }

    if (status === "approved") return children;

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
                            ? "The admin did not approve this account."
                            : `Hi ${partner.name}, you can add food once the admin accepts your request. We will email ${partner.email}.`}
                    </p>
                    {!rejected && <p style={{ color: "#7a736b" }}>This page updates automatically.</p>}
                    {error && <p style={{ color: "red" }}>{error}</p>}
                    {!rejected && <button type="button" style={button} onClick={check}>Check again</button>}
                    <button type="button" style={button} onClick={logout}>Logout</button>
                </>
            )}
        </main>
    );
}

export default PartnerGate;