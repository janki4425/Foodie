const mongoose = require("mongoose");

const foodPartnerSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        restaurantName: {
            type: String,
            trim: true,
            maxlength: 80
        },

        phone: String,
        avatar: String,

        // True until the partner has seen the approval message
        approvalNotice: {
            type: Boolean,
            default: false
        },

        rejectionReason: {
            type: String,
            default: ""
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },

        // Google accounts have no password
        password: {
            type: String,
            required: function () {
                return !this.googleId;
            }
        },

        googleId: {
            type: String
        },

        // New partners wait for the admin; accounts created
        // before this field existed count as approved
        status: {
            type: String,
            enum: ["pending", "approved", "rejected"],
            default: function () {
                return this.isNew ? "pending" : "approved";
            }
        }
    },
    {
        timestamps: true
    }
);

const FoodPartner = mongoose.model(
    "FoodPartner",
    foodPartnerSchema
);

module.exports = FoodPartner;