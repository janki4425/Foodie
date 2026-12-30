const express = require("express");
const bcrypt = require("bcryptjs");
const multer = require("multer");
const { v4: uuid } = require("uuid");
const User = require("../models/user.model");
const storageService = require("../services/storage.service");
const { authUserMiddleware } = require("../middlewares/auth.middleware");

const router = express.Router();
router.use(authUserMiddleware);

const STRONG = /^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9\s])\S{8,64}$/;
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 2 * 1024 * 1024 },
    fileFilter: (req, file, cb) =>
        cb(null, ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype))
});

// Only safe fields go to the browser
const view = (user) => ({
    name: user.name,
    email: user.email,
    phone: user.phone || "",
    avatar: user.avatar || "",
    hasPassword: Boolean(user.password)
});

// Loads the logged-in user and reports errors in one place
const handle = (action) => async (req, res) => {
    try {
        const user = await User.findById(req.user._id);
        if (!user) return res.status(404).json({ message: "User not found" });
        await action(req, res, user);
    } catch (error) {
        console.log("Profile error:", error);
        res.status(500).json({ message: "Something went wrong" });
    }
};

router.get("/", handle(async (req, res, user) => res.json({ user: view(user) })));

router.put("/", handle(async (req, res, user) => {
    const name = String(req.body.name || "").trim();
    const phone = String(req.body.phone || "").trim();

    if (!name || name.length > 60) {
        return res.status(400).json({ message: "Enter a name (up to 60 characters)" });
    }
    if (phone && !/^[6-9]\d{9}$/.test(phone)) {
        return res.status(400).json({ message: "Enter a valid 10-digit mobile number" });
    }

    user.name = name;
    user.phone = phone;
    await user.save();
    res.json({ message: "Profile saved", user: view(user) });
}));

router.put("/password", handle(async (req, res, user) => {
    const { currentPassword, newPassword } = req.body;

    if (user.password && !(await bcrypt.compare(String(currentPassword || ""), user.password))) {
        return res.status(400).json({ message: "Current password is incorrect" });
    }
    if (!STRONG.test(String(newPassword || ""))) {
        return res.status(400).json({ message: "New password needs 8+ characters with capital, small, number and special character" });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();
    res.json({ message: "Password changed", user: view(user) });
}));

router.post("/photo", upload.single("photo"), handle(async (req, res, user) => {
    if (!req.file) {
        return res.status(400).json({ message: "Choose a JPG, PNG or WEBP image" });
    }

    const result = await storageService.uploadFile(req.file.buffer, uuid());
    user.avatar = result.url;
    await user.save();
    res.json({ message: "Photo updated", user: view(user) });
}));

// Upload errors such as a file over 2 MB
router.use((error, req, res, next) => res.status(400).json({ message: error.message }));

module.exports = router;