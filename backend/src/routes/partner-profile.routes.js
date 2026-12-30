const express = require("express");
const bcrypt = require("bcryptjs");
const multer = require("multer");
const { v4: uuid } = require("uuid");
const FoodPartner = require("../models/foodpartner.model");
const storageService = require("../services/storage.service");
const { authFoodPartnerMiddleware } = require("../middlewares/auth.middleware");

const router = express.Router();
router.use(authFoodPartnerMiddleware);

const STRONG = /^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9\s])\S{8,64}$/;
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 2 * 1024 * 1024 },
    fileFilter: (req, file, cb) =>
        cb(null, ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype))
});

const view = (partner) => ({
    name: partner.name,
    restaurantName: partner.restaurantName || "",
    email: partner.email,
    phone: partner.phone || "",
    avatar: partner.avatar || "",
    hasPassword: Boolean(partner.password)
});

router.get("/", async (req, res) => {
    res.json({ user: view(req.foodPartner) });
});

router.put("/", async (req, res) => {
    const name = String(req.body.name || "").trim();
    const restaurantName = String(req.body.restaurantName || "").trim();
    const phone = String(req.body.phone || "").trim();

    if (!name || name.length > 60) {
        return res.status(400).json({ message: "Enter a name (up to 60 characters)" });
    }
    if (!restaurantName || restaurantName.length > 80) {
        return res.status(400).json({ message: "Enter a restaurant name (up to 80 characters)" });
    }
    if (phone && !/^[6-9]\d{9}$/.test(phone)) {
        return res.status(400).json({ message: "Enter a valid 10-digit mobile number" });
    }

    const partner = await FoodPartner.findById(req.foodPartner._id);
    partner.name = name;
    partner.restaurantName = restaurantName;
    partner.phone = phone;
    await partner.save();
    res.json({ message: "Profile saved", user: view(partner) });
});

router.put("/password", async (req, res) => {
    const partner = await FoodPartner.findById(req.foodPartner._id);
    const { currentPassword, newPassword } = req.body;

    if (partner.password && !(await bcrypt.compare(String(currentPassword || ""), partner.password))) {
        return res.status(400).json({ message: "Current password is incorrect" });
    }
    if (!STRONG.test(String(newPassword || ""))) {
        return res.status(400).json({ message: "New password needs 8+ characters with capital, small, number and special character" });
    }

    partner.password = await bcrypt.hash(newPassword, 10);
    await partner.save();
    res.json({ message: "Password changed", user: view(partner) });
});

router.post("/photo", upload.single("photo"), async (req, res) => {
    if (!req.file) return res.status(400).json({ message: "Choose a JPG, PNG or WEBP image" });

    const partner = await FoodPartner.findById(req.foodPartner._id);
    const result = await storageService.uploadFile(req.file.buffer, uuid());
    partner.avatar = result.url;
    await partner.save();
    res.json({ message: "Photo updated", user: view(partner) });
});

router.use((error, req, res, next) => res.status(400).json({ message: error.message }));

module.exports = router;
