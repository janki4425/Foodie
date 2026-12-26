const mongoose = require("mongoose");

const foodSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },

    description: {
        type: String
    },

    price: {
        type: Number,
        required: true,
        min: 0
    },

    image: {
        type: String,
        required: true
    },

    isAvailable: {
        type: Boolean,
        default: true
    },

    foodPartner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "FoodPartner",
        required: true
    }

}, { timestamps: true });

const Food = mongoose.model("Food", foodSchema);

module.exports = Food;