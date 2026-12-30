const mongoose = require("mongoose");
const crypto = require("crypto");

const Order = require("../models/order.model");
const Food = require("../models/food.model");

// CUSTOMER: CREATE ORDER
async function createOrder(req, res) {
    try {
        const { items, deliveryAddress, paymentMethod } = req.body;

        // CHECK CUSTOMER CART
        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({
                message: "Please add food items to your cart."
            });
        }

        // CHECK DELIVERY ADDRESS
        const requiredFields = [
            "fullName",
            "phone",
            "addressLine",
            "city",
            "state",
            "pincode"
        ];

        if (
            !deliveryAddress ||
            requiredFields.some(field =>
                !String(deliveryAddress[field] || "").trim()
            )
        ) {
            return res.status(400).json({
                message: "Please provide all delivery address details."
            });
        }

        if (!/^[0-9]{10}$/.test(String(deliveryAddress.phone))) {
            return res.status(400).json({
                message: "Enter a valid 10-digit phone number."
            });
        }

        if (!/^[0-9]{6}$/.test(String(deliveryAddress.pincode))) {
            return res.status(400).json({
                message: "Enter a valid 6-digit pincode."
            });
        }

        if (paymentMethod !== "COD") {
            return res.status(400).json({
                message: "Select a valid payment method."
            });
        }

        // VALIDATE CART ITEMS
        const quantityMap = new Map();

        for (const item of items) {
            if (
                !item.foodId ||
                !mongoose.Types.ObjectId.isValid(item.foodId)
            ) {
                return res.status(400).json({
                    message: "Invalid food item in cart."
                });
            }

            const quantity = Number(item.quantity);

            if (
                !Number.isInteger(quantity) ||
                quantity < 1 ||
                quantity > 20
            ) {
                return res.status(400).json({
                    message: "Each food quantity must be between 1 and 20."
                });
            }

            const id = String(item.foodId);
            quantityMap.set(
                id,
                (quantityMap.get(id) || 0) + quantity
            );
        }

        for (const quantity of quantityMap.values()) {
            if (quantity > 20) {
                return res.status(400).json({
                    message: "Maximum quantity for one food item is 20."
                });
            }
        }

        // FETCH REAL FOOD DATA FROM DATABASE
        const foodIds = [...quantityMap.keys()];

        const foods = await Food.find({
            _id: { $in: foodIds }
        });

        if (foods.length !== foodIds.length) {
            return res.status(404).json({
                message: "One or more food items are unavailable."
            });
        }

        // GROUP FOOD ITEMS BY FOOD PARTNER
        const partnerMap = new Map();
        let itemTotal = 0;

        for (const food of foods) {
            if (food.isAvailable === false) {
                return res.status(400).json({
                    message: `${food.name} is out of stock. Please remove it from your cart.`
                });
            }

            const quantity = quantityMap.get(String(food._id));
            const price = Number(food.price);

            if (
                !Number.isFinite(price) ||
                price < 0 ||
                !food.foodPartner
            ) {
                return res.status(400).json({
                    message: `Invalid food details for ${food.name}.`
                });
            }

            const subtotal = price * quantity;
            itemTotal += subtotal;

            const partnerId = String(food.foodPartner);

            if (!partnerMap.has(partnerId)) {
                partnerMap.set(partnerId, {
                    foodPartner: food.foodPartner,
                    items: [],
                    subtotal: 0
                });
            }

            const partnerOrder = partnerMap.get(partnerId);

            partnerOrder.items.push({
                food: food._id,
                foodPartner: food.foodPartner,
                name: food.name,
                image: food.image,
                price,
                quantity,
                subtotal
            });

            partnerOrder.subtotal += subtotal;
        }

        const partnerOrders = [...partnerMap.values()];

        // DELIVERY FEE IS CURRENTLY ZERO
        const deliveryFee = 0;
        const grandTotal = itemTotal + deliveryFee;

        // CREATE ORDER DATA
        const orderData = {
            customer: req.user._id,
            partnerOrders,
            deliveryAddress: {
                fullName: String(deliveryAddress.fullName).trim(),
                phone: String(deliveryAddress.phone).trim(),
                addressLine: String(deliveryAddress.addressLine).trim(),
                city: String(deliveryAddress.city).trim(),
                state: String(deliveryAddress.state).trim(),
                pincode: String(deliveryAddress.pincode).trim(),
                // Saved only when both are real coordinates
                ...(Number.isFinite(deliveryAddress.latitude) &&
                    Math.abs(deliveryAddress.latitude) <= 90 &&
                    Number.isFinite(deliveryAddress.longitude) &&
                    Math.abs(deliveryAddress.longitude) <= 180 && {
                        latitude: deliveryAddress.latitude,
                        longitude: deliveryAddress.longitude
                    })
            },
            itemTotal,
            deliveryFee,
            grandTotal,
            paymentMethod,
            paymentStatus: "Pending",
            orderStatus: "Placed"
        };

        // COD: SAVE ORDER DIRECTLY
        if (paymentMethod === "COD") {
            const order = await Order.create(orderData);

            return res.status(201).json({
                message: "Order placed successfully.",
                order
            });
        }

        // RAZORPAY: CREATE ONLINE PAYMENT ORDER
        if (
            !process.env.RAZORPAY_KEY_ID ||
            !process.env.RAZORPAY_KEY_SECRET
        ) {
            return res.status(500).json({
                message: "Razorpay configuration is missing in backend .env."
            });
        }

        const Razorpay = require("razorpay");

        const razorpay = new Razorpay({
            key_id: process.env.RAZORPAY_KEY_ID,
            key_secret: process.env.RAZORPAY_KEY_SECRET
        });

        const razorpayOrder = await razorpay.orders.create({
            amount: Math.round(grandTotal * 100),
            currency: "INR",
            receipt: `foodie_${Date.now()}`
        });

        orderData.razorpayOrderId = razorpayOrder.id;

        const order = await Order.create(orderData);

        return res.status(201).json({
            message: "Payment order created successfully.",
            order,
            razorpay: {
                key: process.env.RAZORPAY_KEY_ID,
                orderId: razorpayOrder.id,
                amount: razorpayOrder.amount,
                currency: razorpayOrder.currency
            }
        });

    } catch (error) {
        console.log("Create order error:", error);

        return res.status(500).json({
            message: "Unable to place order.",
            error: error.message
        });
    }
}


// CUSTOMER: VERIFY RAZORPAY PAYMENT
async function verifyPayment(req, res) {
    try {
        const {
            orderId,
            razorpayOrderId,
            razorpayPaymentId,
            razorpaySignature
        } = req.body;

        if (
            !orderId ||
            !mongoose.Types.ObjectId.isValid(orderId) ||
            !razorpayOrderId ||
            !razorpayPaymentId ||
            !razorpaySignature
        ) {
            return res.status(400).json({
                message: "Payment verification details are incomplete."
            });
        }

        const order = await Order.findOne({
            _id: orderId,
            customer: req.user._id
        });

        if (!order) {
            return res.status(404).json({
                message: "Order not found."
            });
        }

        if (order.paymentMethod !== "RAZORPAY") {
            return res.status(400).json({
                message: "This is not an online payment order."
            });
        }

        if (order.paymentStatus === "Paid") {
            return res.status(200).json({
                message: "Payment was already verified.",
                order
            });
        }

        if (order.razorpayOrderId !== razorpayOrderId) {
            return res.status(400).json({
                message: "Razorpay order ID does not match."
            });
        }

        if (!process.env.RAZORPAY_KEY_SECRET) {
            return res.status(500).json({
                message: "Razorpay secret is missing."
            });
        }

        // VERIFY SIGNATURE ON BACKEND
        const expectedSignature = crypto
            .createHmac(
                "sha256",
                process.env.RAZORPAY_KEY_SECRET
            )
            .update(`${razorpayOrderId}|${razorpayPaymentId}`)
            .digest("hex");

        const expectedBuffer = Buffer.from(expectedSignature);
        const receivedBuffer = Buffer.from(razorpaySignature);

        const signatureValid =
            expectedBuffer.length === receivedBuffer.length &&
            crypto.timingSafeEqual(
                expectedBuffer,
                receivedBuffer
            );

        if (!signatureValid) {
            return res.status(400).json({
                message: "Payment verification failed."
            });
        }

        order.razorpayPaymentId = razorpayPaymentId;
        order.razorpaySignature = razorpaySignature;
        order.paymentStatus = "Paid";

        await order.save();

        return res.status(200).json({
            message: "Payment verified successfully.",
            order
        });

    } catch (error) {
        console.log("Payment verification error:", error);

        return res.status(500).json({
            message: "Unable to verify payment."
        });
    }
}


// CUSTOMER: GET OWN ORDER HISTORY
async function getMyOrders(req, res) {
    try {
        const orders = await Order.find({
            customer: req.user._id,
            hiddenByCustomer: { $ne: true },
            // Skip old test orders saved without any items
            "partnerOrders.0": { $exists: true }
        })
            .populate("partnerOrders.foodPartner", "name")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            orders
        });

    } catch (error) {
        console.log("Get customer orders error:", error);

        return res.status(500).json({
            message: "Unable to fetch your orders."
        });
    }
}


// CUSTOMER: CANCEL OWN ORDER
async function cancelOrder(req, res) {
    try {
        const { orderId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({ message: "Invalid order ID." });
        }

        const order = await Order.findOne({
            _id: orderId,
            customer: req.user._id
        });

        if (!order) {
            return res.status(404).json({ message: "Order not found." });
        }

        if (order.partnerOrders.some(section => section.status !== "Pending")) {
            return res.status(400).json({
                message: "This order can no longer be cancelled."
            });
        }

        if (order.paymentStatus === "Paid") {
            return res.status(400).json({
                message: "Paid online orders can't be cancelled here yet."
            });
        }

        order.partnerOrders.forEach(section => {
            section.status = "Cancelled";
        });
        order.orderStatus = "Cancelled";

        // Fail if the restaurant accepted it at the same moment
        order.increment();
        await order.save();

        return res.status(200).json({ message: "Order cancelled." });

    } catch (error) {
        console.log("Cancel order error:", error);

        if (error.name === "VersionError") {
            return res.status(409).json({
                message: "This order just changed. Please refresh and try again."
            });
        }

        return res.status(500).json({ message: "Unable to cancel order." });
    }
}


// CUSTOMER: REMOVE A FINISHED ORDER FROM THEIR LIST
async function hideOrder(req, res) {
    try {
        const { orderId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({ message: "Invalid order ID." });
        }

        // Hidden, not deleted: the restaurant still keeps its record
        const order = await Order.findOneAndUpdate(
            {
                _id: orderId,
                customer: req.user._id,
                orderStatus: { $in: ["Cancelled", "Delivered"] }
            },
            { hiddenByCustomer: true }
        );

        if (!order) {
            return res.status(404).json({
                message: "Only cancelled or delivered orders can be removed."
            });
        }

        return res.status(200).json({ message: "Order removed from your list." });

    } catch (error) {
        console.log("Hide order error:", error);
        return res.status(500).json({ message: "Unable to remove order." });
    }
}


// FOOD PARTNER: GET THEIR OWN ORDER SECTIONS
async function getPartnerOrders(req, res) {
    try {
        const orders = await Order.find({
            "partnerOrders.foodPartner": req.foodPartner._id,
            $or: [
                { paymentMethod: "COD" },
                { paymentStatus: "Paid" }
            ]
        })
            .populate("customer", "name email")
            .sort({ createdAt: -1 });

        const partnerOrders = [];

        for (const order of orders) {
            const ownSection = order.partnerOrders.find(
                section =>
                    String(section.foodPartner) ===
                    String(req.foodPartner._id)
            );

            if (ownSection) {
                partnerOrders.push({
                    orderId: order._id,
                    customer: order.customer,
                    deliveryAddress: order.deliveryAddress,
                    paymentMethod: order.paymentMethod,
                    paymentStatus: order.paymentStatus,
                    grandTotal: order.grandTotal,
                    createdAt: order.createdAt,
                    partnerOrder: ownSection
                });
            }
        }

        return res.status(200).json({
            orders: partnerOrders
        });

    } catch (error) {
        console.log("Get partner orders error:", error);

        return res.status(500).json({
            message: "Unable to fetch partner orders."
        });
    }
}


// FOOD PARTNER: UPDATE THEIR OWN ORDER STATUS
async function updatePartnerOrderStatus(req, res) {
    try {
        const { orderId } = req.params;
        const { status, rejectionReason } = req.body;

        const allowedStatuses = [
            "Accepted",
            "Rejected",
            "Preparing",
            "Ready",
            "Out for Delivery",
            "Delivered"
        ];

        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({
                message: "Invalid order ID."
            });
        }

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid order status."
            });
        }

        const order = await Order.findOne({
            _id: orderId,
            "partnerOrders.foodPartner": req.foodPartner._id,
            $or: [
                { paymentMethod: "COD" },
                { paymentStatus: "Paid" }
            ]
        });

        if (!order) {
            return res.status(404).json({
                message: "Order not found or not available."
            });
        }

        if (status === "Rejected" && !String(rejectionReason || "").trim()) {
            return res.status(400).json({
                message: "Please give a reason for rejection."
            });
        }

        const section = order.partnerOrders.find(
            item =>
                String(item.foodPartner) ===
                String(req.foodPartner._id)
        );

        if (!section) {
            return res.status(403).json({
                message: "You cannot update another partner's order."
            });
        }

        // CHECK STATUS TRANSITIONS
        const transitions = {
            Pending: ["Accepted", "Rejected"],
            Accepted: ["Preparing"],
            Preparing: ["Ready"],
            Ready: ["Out for Delivery"],
            "Out for Delivery": ["Delivered"],
            Rejected: [],
            Delivered: []
        };

        if (!transitions[section.status]?.includes(status)) {
            return res.status(400).json({
                message: `Cannot change status from ${section.status} to ${status}.`
            });
        }

        section.status = status;

        if (status === "Rejected") {
            section.rejectionReason =
                String(rejectionReason).trim().slice(0, 200);
        }

        // RECALCULATE MAIN ORDER STATUS
        const statuses = order.partnerOrders.map(
            item => item.status
        );

        if (statuses.every(value => value === "Rejected")) {
            order.orderStatus = "Cancelled";
        } else if (statuses.every(value =>
            value === "Rejected" || value === "Delivered"
        ) && statuses.some(value => value === "Delivered")) {
            order.orderStatus = "Delivered";
        } else if (statuses.some(value =>
            value === "Out for Delivery"
        )) {
            order.orderStatus = "Out for Delivery";
        } else if (statuses.some(value => value === "Ready")) {
            order.orderStatus = "Ready";
        } else if (statuses.some(value => value === "Preparing")) {
            order.orderStatus = "Preparing";
        } else if (statuses.some(value =>
            ["Accepted", "Delivered", "Rejected"].includes(value)
        )) {
            order.orderStatus = "Confirmed";
        } else {
            order.orderStatus = "Placed";
        }

        const rejectedCount = statuses.filter(
            value => value === "Rejected"
        ).length;

        if (
            rejectedCount > 0 &&
            rejectedCount < statuses.length
        ) {
            order.orderStatus = "Partially Rejected";
        }

        // Cash is collected once every accepted section is delivered
        if (
            order.paymentMethod === "COD" &&
            statuses.includes("Delivered") &&
            statuses.every(value =>
                value === "Delivered" || value === "Rejected"
            )
        ) {
            order.paymentStatus = "Paid";
        }

        // Fail the save if someone else changed this order in the meantime
        order.increment();
        await order.save();

        // Send back only this partner's section, not other partners' data
        return res.status(200).json({
            message: "Order status updated successfully.",
            partnerOrder: section,
            paymentStatus: order.paymentStatus,
            orderStatus: order.orderStatus
        });

    } catch (error) {
        console.log("Update partner order error:", error);

        if (error.name === "VersionError") {
            return res.status(409).json({
                message: "This order just changed. Please try again."
            });
        }

        return res.status(500).json({
            message: "Unable to update order status."
        });
    }
}


module.exports = {
    createOrder,
    verifyPayment,
    getMyOrders,
    cancelOrder,
    hideOrder,
    getPartnerOrders,
    updatePartnerOrderStatus
};