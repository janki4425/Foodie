// Opens a printable bill; "Save as PDF" is available in the print window
import Swal from "sweetalert2";

const clean = (value) =>
    String(value ?? "").replace(/[&<>"]/g, (c) =>
        ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

export default function printBill(order) {
    const sections = order.partnerOrders.filter(
        (s) => !["Rejected", "Cancelled"].includes(s.status)
    );
    const items = sections.flatMap((s) => s.items);
    const itemTotal = items.reduce((sum, i) => sum + i.subtotal, 0);
    const delivery = order.deliveryFee || 0;
    const address = order.deliveryAddress || {};

    const rows = items.map((i) =>
        `<tr><td>${clean(i.name)}</td><td>${i.quantity}</td><td>₹${i.price}</td><td>₹${i.subtotal}</td></tr>`
    ).join("");

    const page = window.open("", "_blank");
    if (!page) {
        return Swal.fire({
            icon: "warning",
            title: "Pop-up blocked",
            text: "Please allow pop-ups to generate the bill."
        });
    }

    page.document.write(`<meta charset="utf-8"><title>Bill ${order._id.slice(-6)}</title>
<style>body{font-family:Arial;max-width:600px;margin:30px auto;padding:0 16px}
table{width:100%;border-collapse:collapse;margin:20px 0}td,th{border-bottom:1px solid #ddd;padding:8px;text-align:left}</style>
<h1>Foodie</h1><p>Bill for order #${order._id.slice(-6)}<br>${new Date(order.createdAt).toLocaleString("en-IN")}</p>
<p>${clean(address.fullName)}, ${clean(address.phone)}<br>${clean(address.addressLine)}, ${clean(address.city)} ${clean(address.pincode)}</p>
<table><tr><th>Item</th><th>Qty</th><th>Price</th><th>Amount</th></tr>${rows}</table>
<p>Items: ₹${itemTotal}<br>Delivery: ₹${delivery}</p><h2>Total: ₹${itemTotal + delivery}</h2>
<p>Payment: ${clean(order.paymentMethod)} (${clean(order.paymentStatus)})</p>`);
    page.document.close();
    page.focus();
    page.print();
}