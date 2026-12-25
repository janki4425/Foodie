const express = require("express");
const jwt = require("jsonwebtoken");
const { OAuth2Client } = require("google-auth-library");
const FoodPartner = require("../models/foodpartner.model");

const router = express.Router();
const googleClient = new OAuth2Client();

// The frontend uses this to decide which screen to show
router.get("/status", async (req, res) => {
    let data;

    try {
        data = jwt.verify(req.cookies.token, process.env.JWT_SECRET);
    } catch {
        return res.status(401).json({ message: "Please log in again" });
    }

    try {
        const partner = data.role === "foodPartner"
            ? await FoodPartner.findById(data.id).lean()
            : null;

        if (!partner) {
            return res.status(401).json({ message: "Food partner not found" });
        }

        res.json({
            name: partner.name,
            email: partner.email,
            status: partner.status || "approved"
        });
    } catch (error) {
        console.log("Partner status error:", error);
        res.status(500).json({ message: "Unable to check approval" });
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