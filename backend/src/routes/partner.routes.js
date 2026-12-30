const express = require("express");
const jwt = require("jsonwebtoken");
const FoodPartner = require("../models/foodpartner.model");

const router = express.Router();

// Reads the logged-in partner's ID from the cookie
function requirePartner(req, res, next) {
    try {
        const data = jwt.verify(req.cookies.token, process.env.JWT_SECRET);
        if (data.role !== "foodPartner") throw new Error("Not a partner");
        req.partnerId = data.id;
        next();
    } catch {
        res.status(401).json({ message: "Please log in again" });
    }
}

// The frontend uses this to decide which screen to show
router.get("/status", requirePartner, async (req, res) => {
    try {
        const partner = await FoodPartner.findById(req.partnerId).lean();

        if (!partner) {
            return res.status(401).json({ message: "Food partner not found" });
        }

        res.json({
            name: partner.name,
            email: partner.email,
            status: partner.status || "approved",
            restaurantName: partner.restaurantName || "",
            approvalNotice: Boolean(partner.approvalNotice),
            rejectionReason: partner.rejectionReason || ""
        });
    } catch (error) {
        console.log("Partner status error:", error);
        res.status(500).json({ message: "Unable to check approval" });
    }
});

// The partner has seen the approval message
router.post("/notice-seen", requirePartner, async (req, res) => {
    try {
        await FoodPartner.findByIdAndUpdate(req.partnerId, { approvalNotice: false });
        res.json({ message: "Saved" });
    } catch (error) {
        console.log("Notice error:", error);
        res.status(500).json({ message: "Unable to save" });
    }
});

// Google sign-ups add their restaurant name here
router.put("/restaurant", requirePartner, async (req, res) => {
    const restaurantName = String(req.body.restaurantName || "").trim();

    if (!restaurantName || restaurantName.length > 80) {
        return res.status(400).json({ message: "Enter a restaurant name (up to 80 characters)" });
    }

    try {
        await FoodPartner.findByIdAndUpdate(req.partnerId, { restaurantName });
        res.json({ message: "Saved" });
    } catch (error) {
        console.log("Restaurant name error:", error);
        res.status(500).json({ message: "Unable to save" });
    }
});

module.exports = router;