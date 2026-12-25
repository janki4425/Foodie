const express = require("express");
const jwt = require("jsonwebtoken");
const { OAuth2Client } = require("google-auth-library");
const FoodPartner = require("../models/foodpartner.model");

const router = express.Router();
const googleClient = new OAuth2Client();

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

// Sign up or sign in with Google (food partners)
router.post("/google", async (req, res) => {
    const { credential } = req.body;

    if (!credential || !process.env.GOOGLE_CLIENT_ID) {
        return res.status(400).json({ message: "Google sign-in is not available" });
    }

    let profile;

    try {
        const ticket = await googleClient.verifyIdToken({
            idToken: credential,
            audience: process.env.GOOGLE_CLIENT_ID
        });
        profile = ticket.getPayload();
    } catch {
        return res.status(401).json({ message: "Google sign-in could not be verified" });
    }

    if (!profile.email_verified) {
        return res.status(401).json({ message: "Your Google email is not verified" });
    }

    try {
        const email = profile.email.toLowerCase();
        let partner = await FoodPartner.findOne({ email });

        if (!partner) {
            // The model starts every new partner as "pending"
            partner = await FoodPartner.create({
                name: profile.name || email.split("@")[0],
                email,
                googleId: profile.sub
            });
        } else if (partner.googleId !== profile.sub) {
            const trusted = email.endsWith("@gmail.com") || profile.hd;

            if (partner.googleId || !trusted) {
                return res.status(409).json({
                    message: "This email is already registered. Please use your password."
                });
            }

            // Signup never verified emails, so drop the old password
            partner.googleId = profile.sub;
            partner.password = undefined;
            await partner.save();
        }

        const token = jwt.sign(
            { id: partner._id, role: "foodPartner" },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        const production = process.env.NODE_ENV === "production";

        res.cookie("token", token, {
            httpOnly: true,
            secure: production,
            sameSite: production ? "none" : "lax",
            maxAge: 7 * 24 * 60 * 60 * 1000
        });

        res.json({ message: "Signed in with Google" });
    } catch (error) {
        console.log("Partner Google error:", error);
        res.status(500).json({ message: "Google sign-in failed" });
    }
});

module.exports = router;