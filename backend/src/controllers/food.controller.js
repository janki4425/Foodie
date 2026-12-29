const foodModel = require("../models/food.model");
const storageService = require("../services/storage.service");
const { v4: uuid } = require("uuid");

// FOOD PARTNER: ADD FOOD
async function createFood(req, res) {
    try {
        console.log("1. Food controller reached");

        const { name, description, price } = req.body;

        console.log("2. Food partner:", req.foodPartner?._id);
        console.log("3. Food details:", req.body);
        console.log("4. Image received:", !!req.file);

        if (!name || !description || price === undefined || price === "") {
            return res.status(400).json({
                message: "Name, description and price are required"
            });
        }

        if (Number.isNaN(Number(price)) || Number(price) < 0) {
            return res.status(400).json({
                message: "Please enter a valid price"
            });
        }

        if (!req.file) {
            return res.status(400).json({
                message: "Food image is required"
            });
        }

        console.log("5. Sending image to ImageKit");

        const fileUploadResult = await storageService.uploadFile(
            req.file.buffer,
            uuid()
        );

        console.log("6. ImageKit response received");

        const foodItem = await foodModel.create({
            name,
            description,
            price: Number(price),
            image: fileUploadResult.url,
            foodPartner: req.foodPartner._id
        });

        console.log("7. Food saved in MongoDB");

        res.status(201).json({
            message: "Food created successfully",
            food: foodItem
        });

    } catch (error) {
        console.log("Food upload error:", error);

        res.status(500).json({
            message: "Food creation failed",
            error: error.message
        });
    }
}


// CUSTOMER: GET ALL FOOD ITEMS
async function getAllFoods(req, res) {
    try {
        const foods = await foodModel.find()
            .populate("foodPartner", "name restaurantName");

        res.status(200).json({
            message: "Food items fetched successfully",
            foods
        });

    } catch (error) {
        console.log("Get foods error:", error);

        res.status(500).json({
            message: "Unable to fetch food items",
            error: error.message
        });
    }
}


// FOOD PARTNER: GET THEIR OWN FOOD ITEMS
async function getMyFoods(req, res) {
    try {
        const foods = await foodModel.find({
            foodPartner: req.foodPartner._id
        });

        res.status(200).json({
            message: "Your food items fetched successfully",
            foods
        });

    } catch (error) {
        console.log("Get partner foods error:", error);

        res.status(500).json({
            message: "Unable to fetch your food items",
            error: error.message
        });
    }
}


// FOOD PARTNER: EDIT FOOD ITEM
async function updateFood(req, res) {
    try {
        const { id } = req.params;
        const { name, description, price } = req.body;

        const food = await foodModel.findOne({
            _id: id,
            foodPartner: req.foodPartner._id
        });

        if (!food) {
            return res.status(404).json({
                message: "Food item not found"
            });
        }

        if (name !== undefined) {
            food.name = name;
        }

        if (description !== undefined) {
            food.description = description;
        }

        if (price !== undefined && price !== "") {
            if (Number.isNaN(Number(price)) || Number(price) < 0) {
                return res.status(400).json({
                    message: "Please enter a valid price"
                });
            }

            food.price = Number(price);
        }

        if (req.file) {
            const fileUploadResult = await storageService.uploadFile(
                req.file.buffer,
                uuid()
            );

            food.image = fileUploadResult.url;
        }

        await food.save();

        res.status(200).json({
            message: "Food updated successfully",
            food
        });

    } catch (error) {
        console.log("Update food error:", error);

        res.status(500).json({
            message: "Food update failed",
            error: error.message
        });
    }
}


// FOOD PARTNER: DELETE FOOD ITEM
async function deleteFood(req, res) {
    try {
        const { id } = req.params;

        const food = await foodModel.findOneAndDelete({
            _id: id,
            foodPartner: req.foodPartner._id
        });

        if (!food) {
            return res.status(404).json({
                message: "Food item not found"
            });
        }

        res.status(200).json({
            message: "Food deleted successfully"
        });

    } catch (error) {
        console.log("Delete food error:", error);

        res.status(500).json({
            message: "Food deletion failed",
            error: error.message
        });
    }
}


module.exports = {
    createFood,
    getAllFoods,
    getMyFoods,
    updateFood,
    deleteFood
};