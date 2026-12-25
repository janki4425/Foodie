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
            .select("name email createdAt")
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
            { status },
            { new: true }
        );

        if (!partner) {
            return res.status(404).json({ message: "Food partner not found" });
        }

        try {
            await sendPartnerStatusEmail(partner, String(reason || "").trim());
            res.json({ message: `Partner ${status} and email sent to ${partner.email}` });
        } catch (error) {
            console.log("Email error:", error.message);
            res.json({ message: `Partner ${status}, but the email could not be sent.` });
        }
    } catch (error) {
        console.log("Admin update error:", error);
        res.status(500).json({ message: "Unable to update food partner" });
    }
});

module.exports = router;