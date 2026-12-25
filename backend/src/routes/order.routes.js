const express = require("express");
const { requireApproved } = require("../middlewares/approval.middleware");
const router = express.Router();

const orderController = require("../controllers/order.controller");

const {
    authUserMiddleware,
    authFoodPartnerMiddleware
} = require("../middlewares/auth.middleware");

// CUSTOMER ROUTES
router.post(
    "/",
    authUserMiddleware,
    orderController.createOrder
);

router.post(
    "/verify-payment",
    authUserMiddleware,
    orderController.verifyPayment
);

router.get(
    "/my-orders",
    authUserMiddleware,
    orderController.getMyOrders
);

router.put(
    "/:orderId/cancel",
    authUserMiddleware,
    orderController.cancelOrder
);

router.put(
    "/:orderId/hide",
    authUserMiddleware,
    orderController.hideOrder
);

// FOOD PARTNER ROUTES
router.get(
    "/partner-orders",
    authFoodPartnerMiddleware,
    requireApproved,
    orderController.getPartnerOrders
);

router.put(
    "/:orderId/status",
    authFoodPartnerMiddleware,
    requireApproved,
    orderController.updatePartnerOrderStatus
);

module.exports = router;