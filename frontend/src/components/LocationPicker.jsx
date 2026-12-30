import { useState } from "react";

// Fills the delivery address from the device's location
function LocationPicker({ address, setAddress }) {
    const [status, setStatus] = useState("");
    const [busy, setBusy] = useState(false);
    const { latitude, longitude } = address;
    const pinned = typeof latitude === "number";

    function locate() {
        if (!navigator.geolocation) {
            return setStatus("Your browser does not support location.");
        }

        setBusy(true);
        setStatus("Finding your location...");

        navigator.geolocation.getCurrentPosition(
            async ({ coords }) => {
                const { latitude, longitude, accuracy } = coords;
                setAddress((old) => ({ ...old, latitude, longitude }));

                try {
                    const response = await fetch(
                        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`
                    );
                    const found = (await response.json()).address || {};
                    const line = [found.house_number, found.road, found.neighbourhood, found.suburb]
                        .filter(Boolean)
                        .join(", ");

                    setAddress((old) => ({
                        ...old,
                        addressLine: line || old.addressLine,
                        city: found.city || found.town || found.village || old.city,
                        state: found.state || old.state,
                        pincode: (found.postcode || "").replace(/\s/g, "") || old.pincode
                    }));

                    setStatus(`Check the address and add your house or flat number. Accurate to about ${Math.round(accuracy)} m.`);
                } catch {
                    setStatus("Location pinned. Please type the address.");
                } finally {
                    setBusy(false);
                }
            },
            (error) => {
                setBusy(false);
                setStatus(error.code === 1
                    ? "Location permission is blocked. Allow it in your browser, or type the address."
                    : "Could not get your location. Please type the address.");
            },
            { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
        );
    }

    return (
        <div style={{ margin: "12px 0" }}>
            <button type="button" onClick={locate} disabled={busy}
                style={{ padding: "10px 16px", border: "1px solid #f15a24", borderRadius: 10, background: "#fff0e8", color: "#d94d1a", fontWeight: "bold", cursor: "pointer" }}>
                📍 {busy ? "Locating..." : "Use my current location"}
            </button>

            {status && <p style={{ fontSize: 13, marginTop: 8 }}>{status}</p>}

            {pinned && (
                <>
                    <iframe
                        title="Delivery location"
                        src={`https://maps.google.com/maps?q=${latitude},${longitude}&z=17&output=embed`}
                        style={{ width: "100%", height: 200, border: 0, borderRadius: 12, marginTop: 8 }}
                    />
                    <button type="button"
                        onClick={() => { setAddress((old) => ({ ...old, latitude: null, longitude: null })); setStatus(""); }}
                        style={{ border: 0, background: "none", color: "#c4271d", cursor: "pointer" }}>
                        Remove map pin (delivering elsewhere)
                    </button>
                </>
            )}

            <small style={{ display: "block", color: "#7a736b" }}>Address data © OpenStreetMap contributors</small>
        </div>
    );
}

export default LocationPicker;