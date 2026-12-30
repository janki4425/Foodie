import { useEffect, useState } from "react";
import "./PartnerOrders.css";

const API = "http://localhost:3000/api/orders";
const STEPS = ["Pending", "Accepted", "Preparing", "Ready", "Out for Delivery", "Delivered"];
const NEXT = {
    Accepted: "Preparing",
    Preparing: "Ready",
    Ready: "Out for Delivery",
    "Out for Delivery": "Delivered"
};
const REASONS = ["Item out of stock", "Kitchen is too busy", "Restaurant is closing", "Cannot deliver to this address"];
const TABS = {
    New: (status) => status === "Pending",
    Active: (status) => status in NEXT,
    Completed: (status) => status === "Delivered",
    Closed: (status) => status === "Rejected" || status === "Cancelled"
};

async function request(url, options = {}) {
    const response = await fetch(url, { credentials: "include", ...options });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Request failed");
    return data;
}

function OrderCard({ order, onUpdated }) {
    const [rejecting, setRejecting] = useState(false);
    const [reason, setReason] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const { orderId, partnerOrder, customer, deliveryAddress: address = {} } = order;
    const { status, items = [] } = partnerOrder;
    const step = STEPS.indexOf(status);

    async function updateStatus(newStatus) {
        setBusy(true);
        setError("");
        try {
            const data = await request(`${API}/${orderId}/status`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status: newStatus, rejectionReason: reason.trim() })
            });
            setRejecting(false);
            onUpdated(orderId, data);
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    }

    return (
        <article className="po-card">
            <div className="po-row">
                <div>
                    <h3>Order #{orderId.slice(-6)}</h3>
                    <small>{new Date(order.createdAt).toLocaleString("en-IN")}</small>
                </div>
                <span className={`po-badge po-${status.replaceAll(" ", "-")}`}>{status}</span>
            </div>

            {step >= 0 && status !== "Rejected" && (
                <div className="po-progress" title={status}>
                    {STEPS.map((name, i) => (
                        <span key={name} className={i <= step ? "done" : ""} />
                    ))}
                </div>
            )}

            <div className="po-customer">
                <strong>{customer?.name || "Customer"}</strong> · {address.phone}
                <p>{address.addressLine}, {address.city}, {address.state} {address.pincode}</p>
                {typeof address.latitude === "number" && (
                    <a target="_blank" rel="noreferrer" style={{ color: "#d94d1a", fontWeight: "bold" }}
                        href={`https://www.google.com/maps/dir/?api=1&destination=${address.latitude},${address.longitude}`}>
                        🗺️ Get directions
                    </a>
                )}
            </div>

            {items.map((item) => (
                <div className="po-item" key={item._id}>
                    <img src={`${item.image}?tr=w-120`} alt={item.name} />
                    <span>{item.quantity} × {item.name}</span>
                    <strong>₹{item.subtotal}</strong>
                </div>
            ))}

            <div className="po-row po-total">
                <span>{order.paymentMethod} · {order.paymentStatus}</span>
                <strong>Total ₹{partnerOrder.subtotal}</strong>
            </div>

            {partnerOrder.rejectionReason && (
                <p className="po-error">Reason: {partnerOrder.rejectionReason}</p>
            )}
            {error && <p className="po-error">{error}</p>}

            {status === "Pending" && !rejecting && (
                <div className="po-actions">
                    <button className="po-btn po-accept" disabled={busy} onClick={() => updateStatus("Accepted")}>
                        {busy ? "Accepting..." : "✓ Accept"}
                    </button>
                    <button className="po-btn po-reject" disabled={busy} onClick={() => setRejecting(true)}>
                        ✕ Reject
                    </button>
                </div>
            )}

            {status === "Pending" && rejecting && (
                <div>
                    <div className="po-chips">
                        {REASONS.map((text) => (
                            <button key={text} className="po-btn po-chip" onClick={() => setReason(text)}>
                                {text}
                            </button>
                        ))}
                    </div>
                    <textarea
                        value={reason}
                        maxLength={200}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="Why are you rejecting this order?"
                    />
                    <div className="po-actions">
                        <button
                            className="po-btn po-danger"
                            disabled={busy || !reason.trim()}
                            onClick={() => updateStatus("Rejected")}
                        >
                            {busy ? "Rejecting..." : "Confirm rejection"}
                        </button>
                        <button className="po-btn" disabled={busy} onClick={() => setRejecting(false)}>
                            Back
                        </button>
                    </div>
                </div>
            )}

            {NEXT[status] && (
                <div className="po-actions">
                    <button className="po-btn po-accept" disabled={busy} onClick={() => updateStatus(NEXT[status])}>
                        {busy ? "Updating..." : `Mark as ${NEXT[status]}`}
                    </button>
                </div>
            )}
        </article>
    );
}

export default function PartnerOrders() {
    const [orders, setOrders] = useState([]);
    const [tab, setTab] = useState("New");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    async function loadOrders() {
        try {
            const data = await request(`${API}/partner-orders`);
            setOrders(data.orders);
            setError("");
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    // Load now, then check for new orders every 15 seconds
    useEffect(() => {
        loadOrders();
        const timer = setInterval(loadOrders, 15000);
        return () => clearInterval(timer);
    }, []);

    function handleUpdated(orderId, data) {
        setOrders((current) =>
            current.map((order) =>
                order.orderId === orderId
                    ? { ...order, partnerOrder: data.partnerOrder, paymentStatus: data.paymentStatus }
                    : order
            )
        );
    }

    const visible = orders.filter((order) => TABS[tab](order.partnerOrder.status));

    return (
        <section className="foodpartner-section po">
            <div className="po-row">
                <h2>Customer Orders</h2>
                <button className="po-btn" onClick={loadOrders}>↻ Refresh</button>
            </div>

            <div className="po-tabs">
                {Object.entries(TABS).map(([name, matches]) => (
                    <button
                        key={name}
                        className={`po-btn ${tab === name ? "po-selected" : ""}`}
                        onClick={() => setTab(name)}
                    >
                        {name} ({orders.filter((o) => matches(o.partnerOrder.status)).length})
                    </button>
                ))}
            </div>

            {error && <p className="po-error">{error}</p>}

            {loading ? (
                <p>Loading orders...</p>
            ) : visible.length === 0 ? (
                <p>No {tab.toLowerCase()} orders.</p>
            ) : (
                <div className="po-grid">
                    {visible.map((order) => (
                        <OrderCard key={order.orderId} order={order} onUpdated={handleUpdated} />
                    ))}
                </div>
            )}
        </section>
    );
}