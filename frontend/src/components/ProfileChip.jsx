import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

const baseurl = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

// Shows who is logged in; opens the profile page
function ProfileChip() {
    const [user, setUser] = useState(null);

    useEffect(() => {
        fetch(`${baseurl}/api/profile`, { credentials: "include" })
            .then((response) => (response.ok ? response.json() : null))
            .then((data) => data && setUser(data.user))
            .catch(() => {});
    }, []);

    if (!user) return null;

    return (
        <Link to="/profile" style={{ display: "inline-flex", alignItems: "center", gap: 8, textDecoration: "none", color: "#27231f", fontWeight: 700 }}>
            {user.avatar ? (
                <img src={`${user.avatar}?tr=w-80,h-80`} alt="" style={{ width: 38, height: 38, borderRadius: "50%", objectFit: "cover" }} />
            ) : (
                <span style={{ width: 38, height: 38, borderRadius: "50%", display: "grid", placeItems: "center", background: "#f15a24", color: "#fff" }}>
                    {user.name[0].toUpperCase()}
                </span>
            )}
            Hi, {user.name.split(" ")[0]}
        </Link>
    );
}

export default ProfileChip;