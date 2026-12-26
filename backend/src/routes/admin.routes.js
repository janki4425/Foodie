const crypto = require("crypto");
const express = require("express");
const jwt = require("jsonwebtoken");
const FoodPartner = require("../models/foodpartner.model");

const { sendPartnerStatusEmail } = require("../services/email.service");

const router = express.Router();

const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax"
};

// Constant-time comparison for the admin credentials
function matches(a, b) {
    const hash = (value) => crypto.createHash("sha256").update(String(value)).digest();
    return crypto.timingSafeEqual(hash(a), hash(b));
}

router.post("/login", (req, res) => {
    const { email, password } = req.body;
    const { ADMIN_EMAIL, ADMIN_PASSWORD, JWT_SECRET } = process.env;

    if (!ADMIN_EMAIL || !ADMIN_PASSWORD ||
        !matches(email, ADMIN_EMAIL) || !matches(password, ADMIN_PASSWORD)) {
        return res.status(401).json({ message: "Invalid admin email or password" });
    }

    const token = jwt.sign({ role: "admin" }, JWT_SECRET, { expiresIn: "8h" });
    res.cookie("adminToken", token, { ...cookieOptions, maxAge: 8 * 60 * 60 * 1000 });
    res.json({ message: "Logged in" });
});

router.post("/logout", (req, res) => {
    res.clearCookie("adminToken", cookieOptions);
    res.json({ message: "Logged out" });
});

// Everything below needs an admin login
router.use((req, res, next) => {
    try {
        const data = jwt.verify(req.cookies.adminToken, process.env.JWT_SECRET);
        if (data.role !== "admin") throw new Error("Not an admin");
        next();
    } catch {
        res.status(401).json({ message: "Admin login required" });
    }
});

// Delivered sales for each food partner
router.get("/sales", async (req, res) => {
    try {
        const sales = await require("../models/order.model").aggregate([
            { $unwind: "$partnerOrders" },
            { $match: { "partnerOrders.status": "Delivered" } },
            { $group: {
                _id: "$partnerOrders.foodPartner",
                total: { $sum: "$partnerOrders.subtotal" },
                orders: { $sum: 1 }
            } },
            { $sort: { total: -1 } }
        ]);

        const partners = await FoodPartner.find({ _id: { $in: sales.map((s) => s._id) } })
            .select("name restaurantName")
            .lean();
        const names = new Map(partners.map((p) => [String(p._id), p.restaurantName || p.name]));

        res.json({
            sales: sales.map((s) => ({ ...s, name: names.get(String(s._id)) || "Removed partner" }))
        });
    } catch (error) {
        console.log("Sales error:", error);
        res.status(500).json({ message: "Unable to load sales" });
    }
});

// One row per restaurant section of every order, for the sales dashboard
router.get("/analytics", async (req, res) => {
    try {
        const Order = require("../models/order.model");

        // Unpaid online orders are not real orders
        const orders = await Order.find({
            $or: [{ paymentMethod: "COD" }, { paymentStatus: "Paid" }]
        })
            .populate("partnerOrders.foodPartner", "name restaurantName")
            .lean();

        const rows = orders.flatMap((order) =>
            (order.partnerOrders || []).map((section) => ({
                id: String(order._id),
                date: order.createdAt,
                partner: section.foodPartner?.restaurantName || section.foodPartner?.name || "Removed partner",
                status: section.status,
                amount: section.subtotal,
                items: section.items
            }))
        );

        res.json({ rows });
    } catch (error) {
        console.log("Analytics error:", error);
        res.status(500).json({ message: "Unable to load sales" });
    }
});

router.get("/partners", async (req, res) => {
    try {
        const status = ["pending", "approved", "rejected"].includes(req.query.status)
            ? req.query.status
            : "pending";

        // Older accounts have no status and count as approved
        const filter = status === "approved"
            ? { status: { $in: ["approved", null] } }
            : { status };

        const partners = await FoodPartner.find(filter)
            .select("name restaurantName email createdAt")
            .sort({ createdAt: -1 })
            .lean();

        res.json({ partners });
    } catch (error) {
        console.log("Admin list error:", error);
        res.status(500).json({ message: "Unable to load food partners" });
    }
});

router.patch("/partners/:id", async (req, res) => {
    try {
        const { status, reason } = req.body;

        if (!["approved", "rejected"].includes(status)) {
            return res.status(400).json({ message: "Invalid status" });
        }

        const partner = await FoodPartner.findByIdAndUpdate(
            req.params.id,
            {
                status,
                approvalNotice: status === "approved",
                rejectionReason: status === "rejected"
                    ? String(reason || "").trim().slice(0, 200)
                    : ""
            },
            { new: true }
        );

        if (!partner) {
            return res.status(404).json({ message: "Food partner not found" });
        }

        const name = partner.restaurantName || partner.name;

        try {
            await sendPartnerStatusEmail(partner, partner.rejectionReason);
            res.json({ message: `${name} has been ${status} and emailed at ${partner.email}` });
        } catch (error) {
            console.log("Email error:", error.message);
            res.json({ message: `${name} has been ${status}, but the email could not be sent.` });
        }
    } catch (error) {
        console.log("Admin update error:", error);
        res.status(500).json({ message: "Unable to update food partner" });
    }
});

// Send the status email again
router.post("/partners/:id/email", async (req, res) => {
    try {
        const partner = await FoodPartner.findById(req.params.id);

        if (!partner || partner.status === "pending") {
            return res.status(400).json({ message: "Approve or reject this partner first" });
        }

        await sendPartnerStatusEmail(partner, partner.rejectionReason);
        res.json({ message: `Email sent to ${partner.email}` });
    } catch (error) {
        console.log("Email error:", error.message);
        res.status(500).json({ message: `The email could not be sent: ${error.message}` });
    }
});

module.exports = router;