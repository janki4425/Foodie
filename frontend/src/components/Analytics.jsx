import { useEffect, useState } from "react";
import "./Analytics.css";

const baseurl = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
const money = (n) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const total = (rows) => rows.reduce((sum, r) => sum + r.amount, 0);
const RANGES = [[7, "7 days"], [30, "30 days"], [0, "All time"]];

// Group rows by a name and add up quantity and amount, highest first
function rank(entries) {
    const map = new Map();
    entries.forEach(([name, qty, amount]) => {
        const row = map.get(name) || { name, qty: 0, amount: 0 };
        row.qty += qty;
        row.amount += amount;
        map.set(name, row);
    });
    return [...map.values()].sort((a, b) => b.amount - a.amount).slice(0, 5);
}

function Ranking({ title, rows, unit }) {
    return (
        <section className="an-card">
            <h3>{title}</h3>
            {rows.length === 0 && <p className="an-muted">No sales yet.</p>}
            {rows.map((row) => (
                <div className="an-rank" key={row.name}>
                    <div><span>{row.name} · {row.qty} {unit}</span><strong>{money(row.amount)}</strong></div>
                    <i style={{ width: `${(row.amount / rows[0].amount) * 100 || 0}%` }} />
                </div>
            ))}
        </section>
    );
}

export default function Analytics({ admin = false }) {
    const [rows, setRows] = useState([]);
    const [days, setDays] = useState(7);
    const [error, setError] = useState("");

    useEffect(() => {
        async function load() {
            try {
                const path = admin ? "/api/admin/analytics" : "/api/orders/partner-orders";
                const response = await fetch(`${baseurl}${path}`, { credentials: "include" });
                const data = await response.json();
                if (!response.ok) throw new Error(data.message);

                setRows(admin ? data.rows : data.orders.map((o) => ({
                    id: o.orderId,
                    date: o.createdAt,
                    status: o.partnerOrder.status,
                    amount: o.partnerOrder.subtotal,
                    items: o.partnerOrder.items
                })));
                setError("");
            } catch (err) {
                setError(err.message || "Unable to load sales");
            }
        }

        load();
        const timer = setInterval(load, 15000);
        return () => clearInterval(timer);
    }, [admin]);

    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - (days - 1));

    const shown = days ? rows.filter((r) => new Date(r.date) >= start) : rows;
    const sold = shown.filter((r) => r.status === "Delivered");
    const open = shown.filter((r) => !["Delivered", "Rejected", "Cancelled"].includes(r.status));
    const lost = shown.length - sold.length - open.length;

    const chart = Array.from({ length: days || 30 }, (_, i) => {
        const day = new Date();
        day.setDate(day.getDate() - ((days || 30) - 1 - i));
        return {
            label: day.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
            amount: total(rows.filter((r) =>
                r.status === "Delivered" && new Date(r.date).toDateString() === day.toDateString()))
        };
    });
    const peak = Math.max(...chart.map((d) => d.amount), 1);

    const kpis = [
        ["Revenue (delivered)", money(total(sold))],
        ["Delivered orders", sold.length],
        ["Average order value", money(sold.length ? total(sold) / sold.length : 0)],
        ["In progress", money(total(open))],
        ["Rejected / cancelled", lost]
    ];

    return (
        <div className="an">
            <header className="an-head">
                <h2>Sales Overview</h2>
                <div>
                    {RANGES.map(([value, label]) => (
                        <button key={value} type="button" className={days === value ? "on" : ""}
                            onClick={() => setDays(value)}>{label}</button>
                    ))}
                </div>
            </header>

            {error && <p role="alert" style={{ color: "#c4271d" }}>{error}</p>}

            <div className="an-kpis">
                {kpis.map(([label, value]) => (
                    <div className="an-card" key={label}>
                        <span className="an-muted">{label}</span>
                        <strong>{value}</strong>
                    </div>
                ))}
            </div>

            <section className="an-card">
                <h3>Daily revenue {days ? "" : "(last 30 days)"}</h3>
                <div className="an-chart">
                    {chart.map((d) => (
                        <div key={d.label} title={`${d.label}: ${money(d.amount)}`}>
                            <i style={{ height: `${(d.amount / peak) * 100}%` }} />
                        </div>
                    ))}
                </div>
                <div className="an-axis">
                    <span>{chart[0].label}</span>
                    <span>Highest day: {money(Math.max(...chart.map((d) => d.amount)))}</span>
                    <span>{chart[chart.length - 1].label}</span>
                </div>
            </section>

            <div className="an-grid">
                <Ranking title="Top dishes" unit="sold"
                    rows={rank(sold.flatMap((r) => r.items.map((i) => [i.name, i.quantity, i.subtotal])))} />
                {admin && (
                    <Ranking title="Top restaurants" unit="orders"
                        rows={rank(sold.map((r) => [r.partner, 1, r.amount]))} />
                )}
            </div>

            <section className="an-card an-scroll">
                <h3>Recent orders</h3>
                <table>
                    <thead>
                        <tr>
                            <th>Order</th><th>Date</th>{admin && <th>Restaurant</th>}
                            <th>Status</th><th>Amount</th>
                        </tr>
                    </thead>
                    <tbody>
                        {[...shown].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 8).map((r) => (
                            <tr key={`${r.id}-${r.partner || ""}`}>
                                <td>#{r.id.slice(-6)}</td>
                                <td>{new Date(r.date).toLocaleDateString("en-IN")}</td>
                                {admin && <td>{r.partner}</td>}
                                <td><span className="an-badge">{r.status}</span></td>
                                <td>{money(r.amount)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </section>
        </div>
    );
}