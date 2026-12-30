const crypto = require("crypto");
const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("../models/user.model");
const FoodPartner = require("../models/foodpartner.model");

const router = express.Router();
const MODELS = { customer: User, foodPartner: FoodPartner };
const VALID_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// 8+ characters with a capital, small letter, number, special character, no spaces
const STRONG = /^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9\s])\S{8,64}$/;
const WEAK_MESSAGE = "Password needs 8+ characters with a capital letter, small letter, number, special character and no spaces";

const isStrong = (password) => typeof password === "string" && STRONG.test(password);


// Email codes waiting to be confirmed (cleared if the server restarts)
const codes = new Map();

router.post("/send-code", async (req, res) => {
    const email = String(req.body?.email || "").trim().toLowerCase();

    if (!VALID_EMAIL.test(email)) {
        return res.status(400).json({ message: "Please enter a valid email address" });
    }

    const old = codes.get(email);

    if (old && Date.now() - old.sentAt < 60000) {
        return res.status(429).json({ message: "Please wait a minute before asking for another code" });
    }

    const code = String(crypto.randomInt(100000, 1000000));

    try {
        const response = await fetch("https://api.brevo.com/v3/smtp/email", {
            method: "POST",
            headers: { "api-key": process.env.BREVO_API_KEY, "Content-Type": "application/json" },
            body: JSON.stringify({
                sender: { name: "Foodie", email: process.env.EMAIL_FROM },
                to: [{ email }],
                subject: "Your Foodie verification code",
                textContent: `Your verification code is ${code}. It expires in 10 minutes.`
            })
        });

        if (!response.ok) throw new Error(await response.text());

        codes.set(email, { code, sentAt: Date.now(), tries: 0 });
        res.json({ message: "Code sent. Check your inbox and spam folder." });
    } catch (error) {
        console.log("Code email error:", error.message);
        res.status(500).json({ message: "Unable to send the code" });
    }
});

// Only someone who can read the inbox knows the code
function requireCode(req, res, next) {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const saved = codes.get(email);

    if (!saved || Date.now() - saved.sentAt > 10 * 60000 || saved.tries >= 5) {
        return res.status(400).json({ message: "Please request a new email code" });
    }

    if (String(req.body.code || "").trim() !== saved.code) {
        saved.tries += 1;
        return res.status(400).json({ message: "Incorrect email code" });
    }

    // Use up the code only when the account is actually created
    res.on("finish", () => {
        if (res.statusCode === 201) codes.delete(email);
    });

    next();
}

// Used on the register routes
function requireValidEmail(req, res, next) {
    const email = String(req.body?.email || "").trim();

    if (!VALID_EMAIL.test(email)) {
        return res.status(400).json({ message: "Please enter a valid email address" });
    }

    if (!isStrong(req.body.password)) {
        return res.status(400).json({ message: WEAK_MESSAGE });
    }

    req.body.email = email.toLowerCase();
    next();
}

// Password reset codes (cleared if the server restarts)
const resetCodes = new Map();

router.post("/forgot", async (req, res) => {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const role = req.body?.role === "foodPartner" ? "foodPartner" : "customer";
    const key = `${role}:${email}`;
    // Same reply either way, so nobody can check who has an account
    const reply = { message: "If that account exists, a 6-digit code has been emailed to it." };

    try {
        const account = email && await MODELS[role].findOne({ email });
        const old = resetCodes.get(key);

        // At most one email a minute for each account
        if (account && !(old && Date.now() - old.sentAt < 60000)) {
            const code = String(crypto.randomInt(100000, 1000000));

            const response = await fetch("https://api.brevo.com/v3/smtp/email", {
                method: "POST",
                headers: { "api-key": process.env.BREVO_API_KEY, "Content-Type": "application/json" },
                body: JSON.stringify({
                    sender: { name: "Foodie", email: process.env.EMAIL_FROM },
                    to: [{ email: account.email }],
                    subject: "Your Foodie password reset code",
                    textContent: `Your password reset code is ${code}. It expires in 10 minutes. If you did not ask for this, ignore this email.`
                })
            });

            if (response.ok) resetCodes.set(key, { code, sentAt: Date.now(), tries: 0 });
            else console.log("Reset email error:", await response.text());
        }

        res.json(reply);
    } catch (error) {
        console.log("Forgot password error:", error);
        res.status(500).json({ message: "Unable to send the code" });
    }
});

router.post("/reset", async (req, res) => {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const role = req.body?.role === "foodPartner" ? "foodPartner" : "customer";
    const key = `${role}:${email}`;
    const { code, password } = req.body || {};

    if (!isStrong(password)) {
        return res.status(400).json({ message: WEAK_MESSAGE });
    }

    const saved = resetCodes.get(key);
    const invalid = { message: "Incorrect or expired code" };

    if (!saved || Date.now() - saved.sentAt > 10 * 60000 || saved.tries >= 5) {
        return res.status(400).json(invalid);
    }

    if (String(code || "").trim() !== saved.code) {
        saved.tries += 1;
        return res.status(400).json(invalid);
    }

    try {
        const account = await MODELS[role].findOne({ email });
        if (!account) return res.status(400).json(invalid);

        account.password = await bcrypt.hash(password, 10);
        await account.save();
        resetCodes.delete(key);

        res.json({ message: "Password changed. You can now log in." });
    } catch (error) {
        console.log("Reset password error:", error);
        res.status(500).json({ message: "Unable to change the password" });
    }
});

// app.js runs both checks, in this order
module.exports = { router, requireValidEmail: [requireValidEmail, requireCode] };