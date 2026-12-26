const express = require("express");
const foodController = require("../controllers/food.controller");
const authMiddleware = require("../middlewares/auth.middleware");
const multer = require("multer");

const { requireApproved } = require("../middlewares/approval.middleware");
const router = express.Router();

// Multer configuration
const upload = multer({
    storage: multer.memoryStorage(),

    limits: {
        fileSize: 5 * 1024 * 1024
    },

    fileFilter: (req, file, cb) => {
        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/jpg",
            "image/webp"
        ];

        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error("Only JPG, JPEG, PNG and WEBP images are allowed!"));
        }
    }
});

// CUSTOMER: GET ALL FOOD ITEMS
router.get("/", foodController.getAllFoods);

// FOOD PARTNER: GET THEIR OWN FOOD ITEMS
router.get(
    "/my-foods",
    authMiddleware.authFoodPartnerMiddleware,
    requireApproved,
    foodController.getMyFoods
);

// FOOD PARTNER: ADD FOOD ITEM
router.post(
    "/",
    authMiddleware.authFoodPartnerMiddleware,
    requireApproved,
    upload.single("image"),
    foodController.createFood
);

// FOOD PARTNER: EDIT FOOD ITEM
router.put(
    "/:id",
    authMiddleware.authFoodPartnerMiddleware,
    requireApproved,
    upload.single("image"),
    foodController.updateFood
);

// FOOD PARTNER: DELETE FOOD ITEM
router.delete(
    "/:id",
    authMiddleware.authFoodPartnerMiddleware,
    requireApproved,
    foodController.deleteFood
);

// Multer error handling
router.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        return res.status(400).json({
            message: err.message
        });
    }

    if (err) {
        return res.status(400).json({
            message: err.message
        });
    }

    next();
});

// FOOD PARTNER: IN STOCK / OUT OF STOCK
router.patch(
    "/:id/availability",
    authMiddleware.authFoodPartnerMiddleware,
    requireApproved,
    async (req, res) => {
        try {
            const food = await require("../models/food.model").findOneAndUpdate(
                { _id: req.params.id, foodPartner: req.foodPartner._id },
                { isAvailable: req.body.isAvailable === true },
                { new: true }
            );

            if (!food) return res.status(404).json({ message: "Food item not found" });
            res.json({ food });
        } catch (error) {
            console.log("Stock update error:", error);
            res.status(500).json({ message: "Unable to update stock" });
        }
    }
);

module.exports = router;