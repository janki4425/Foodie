import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import CartDrawer from "../components/CartDrawer";
import printBill from "../utils/printBill";

function CustomerDashboard() {
    const baseurl = import.meta.env.VITE_API_URL;
    const navigate = useNavigate();

    const [foods, setFoods] = useState([]);
    const [search, setSearch] = useState("");
    const [sort, setSort] = useState("newest");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // FOOD DETAILS
    const [selectedFood, setSelectedFood] = useState(null);
    const [quantity, setQuantity] = useState(1);

    // CART
    // Saved in the browser so a page refresh doesn't empty the cart
    const [cart, setCart] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem("foodie-cart")) || [];
        } catch {
            return [];
        }
    });
    const [showCart, setShowCart] = useState(false);

    // CHECKOUT
    const [showCheckout, setShowCheckout] = useState(false);
    const [paymentMethod, setPaymentMethod] = useState("COD");
    const [placingOrder, setPlacingOrder] = useState(false);
    const [orderMessage, setOrderMessage] = useState("");
    const [orderError, setOrderError] = useState("");

    // DELIVERY ADDRESS
    const [address, setAddress] = useState({
        fullName: "",
        phone: "",
        addressLine: "",
        city: "",
        state: "",
        pincode: ""
    });

    // ORDER HISTORY
    const [orders, setOrders] = useState([]);
    const [ordersLoading, setOrdersLoading] = useState(false);

    const [cancellingId, setCancellingId] = useState(null);

    // Only untouched, unpaid orders can be cancelled
    function canCancel(order) {
        return order.orderStatus !== "Cancelled" &&
            order.paymentStatus !== "Paid" &&
            order.partnerOrders?.every(section => section.status === "Pending");
    }

    async function handleCancelOrder(orderId) {
        if (!window.confirm("Cancel this order?")) return;

        try {
            setCancellingId(orderId);

            const response = await fetch(
                `${baseurl}/api/orders/${orderId}/cancel`,
                { method: "PUT", credentials: "include" }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to cancel order");
            }

            setOrderMessage("");
            alert(data.message);

        } catch (error) {
            alert(error.message);
        } finally {
            setCancellingId(null);
            await fetchOrders();
        }
    }

    async function handleHideOrder(orderId) {
        try {
            const response = await fetch(
                `${baseurl}/api/orders/${orderId}/hide`,
                { method: "PUT", credentials: "include" }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to remove order");
            }

            setOrders(current => current.filter(order => order._id !== orderId));

        } catch (error) {
            alert(error.message);
        }
    }

    function cancelButton(order) {
        if (!canCancel(order)) return null;

        return (
            <button
                type="button"
                onClick={() => handleCancelOrder(order._id)}
                disabled={cancellingId === order._id}
                style={cancelButtonStyle}
            >
                {cancellingId === order._id ? "Cancelling..." : "Cancel Order"}
            </button>
        );
    }

    const activeOrders = orders.filter(
        order =>
            !["Delivered", "Cancelled"].includes(order.orderStatus) &&
            order.partnerOrders?.some(
                section => !["Delivered", "Rejected", "Cancelled"].includes(section.status)
            )
    );

    // FETCH FOOD ITEMS
    async function fetchFoods() {
        try {
            setLoading(true);
            setError("");

            const response = await fetch(
                `${baseurl}/api/food`
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to fetch food");
            }

            setFoods(data.foods || []);

        } catch (error) {
            console.error("Food loading error:", error);
            setError("Unable to load food items. Please try again.");
        } finally {
            setLoading(false);
        }
    }

    // FETCH CUSTOMER ORDER HISTORY
    async function fetchOrders() {
        try {
            setOrdersLoading(true);

            const response = await fetch(
                `${baseurl}/api/orders/my-orders`,
                {
                    credentials: "include"
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to fetch orders");
            }

            setOrders(data.orders || []);

        } catch (error) {
            console.error("Order history error:", error);
        } finally {
            setOrdersLoading(false);
        }
    }

    useEffect(() => {
        localStorage.setItem("foodie-cart", JSON.stringify(cart));
    }, [cart]);

    useEffect(() => {
        fetchFoods();
        fetchOrders();
    }, []);

    const [restaurantId, setRestaurantId] = useState("");

    // One entry for each restaurant that has uploaded food
    const restaurants = useMemo(() => {
        const map = new Map();

        foods.forEach(food => {
            const partner = food.foodPartner;
            if (!partner?._id) return;

            const entry = map.get(partner._id) || {
                id: partner._id,
                name: partner.restaurantName || partner.name,
                image: food.image,
                count: 0
            };

            entry.count += 1;
            map.set(partner._id, entry);
        });

        return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
    }, [foods]);

    // SEARCH AND SORT
    const filteredFoods = useMemo(() => {
        let result = foods.filter(food =>
            food.foodPartner?._id === restaurantId &&
            `${food.name} ${food.description || ""}`
                .toLowerCase()
                .includes(search.toLowerCase())
        );

        if (sort === "az") {
            result.sort((a, b) => a.name.localeCompare(b.name));
        } else if (sort === "za") {
            result.sort((a, b) => b.name.localeCompare(a.name));
        } else {
            result.sort((a, b) =>
                new Date(b.createdAt || 0) -
                new Date(a.createdAt || 0)
            );
        }

        return result;
    }, [foods, search, sort, restaurantId]);

    // OPEN FOOD DETAILS
    function handleViewDetails(food) {
        setSelectedFood(food);
        setQuantity(1);
        setOrderError("");
    }

    // CLOSE FOOD DETAILS
    function handleCloseDetails() {
        if (placingOrder) return;

        setSelectedFood(null);
        setQuantity(1);
        setOrderError("");
    }

    // QUANTITY CONTROLS
    function increaseQuantity() {
        setQuantity(previous => Math.min(previous + 1, 20));
    }

    function decreaseQuantity() {
        setQuantity(previous => Math.max(previous - 1, 1));
    }

    // ADD FOOD TO CART
    function addToCart() {
        if (!selectedFood) return;

        const price = Number(selectedFood.price);

        if (!Number.isFinite(price) || price < 0) {
            setOrderError("Invalid food price.");
            return;
        }

        setCart(previous => {
            const existingItem = previous.find(
                item => item._id === selectedFood._id
            );

            if (existingItem) {
                return previous.map(item =>
                    item._id === selectedFood._id
                        ? {
                            ...item,
                            quantity: Math.min(
                                item.quantity + quantity,
                                20
                            )
                        }
                        : item
                );
            }

            return [
                ...previous,
                {
                    ...selectedFood,
                    quantity
                }
            ];
        });

        setSelectedFood(null);
        setQuantity(1);
        setOrderError("");
        setOrderMessage("");

        setShowCart(true);
    }

    // Add or remove one directly from a menu card
    function changeCardQuantity(food, step) {
        setCart(previous => {
            const current = previous.find(item => item._id === food._id);

            if (!current) {
                return step > 0 ? [...previous, { ...food, quantity: 1 }] : previous;
            }

            const next = Math.min(current.quantity + step, 20);

            return next < 1
                ? previous.filter(item => item._id !== food._id)
                : previous.map(item =>
                    item._id === food._id ? { ...item, quantity: next } : item
                );
        });
    }

    // INCREASE CART QUANTITY
    function increaseCartQuantity(foodId) {
        setCart(previous =>
            previous.map(item =>
                item._id === foodId
                    ? {
                        ...item,
                        quantity: Math.min(item.quantity + 1, 20)
                    }
                    : item
            )
        );
    }

    // DECREASE CART QUANTITY
    function decreaseCartQuantity(foodId) {
        setCart(previous =>
            previous.map(item =>
                item._id === foodId
                    ? {
                        ...item,
                        quantity: Math.max(item.quantity - 1, 1)
                    }
                    : item
            )
        );
    }

    // REMOVE ITEM FROM CART
    function removeFromCart(foodId) {
        setCart(previous =>
            previous.filter(item => item._id !== foodId)
        );
    }

    // CART TOTALS
    const cartCount = cart.reduce(
        (total, item) => total + item.quantity,
        0
    );

    const cartTotal = cart.reduce(
        (total, item) =>
            total + Number(item.price) * item.quantity,
        0
    );

    // LOAD RAZORPAY CHECKOUT SCRIPT
    function loadRazorpayScript() {
        return new Promise(resolve => {
            if (window.Razorpay) {
                resolve(true);
                return;
            }

            const script = document.createElement("script");

            script.src = "https://checkout.razorpay.com/v1/checkout.js";

            script.onload = () => resolve(true);
            script.onerror = () => resolve(false);

            document.body.appendChild(script);
        });
    }

    // UPDATE DELIVERY ADDRESS
    function handleAddressChange(event) {
        const { name, value } = event.target;

        setAddress(previous => ({
            ...previous,
            [name]: value
        }));
    }

    // OPEN CHECKOUT
    function openCheckout() {
        if (cart.length === 0) {
            setOrderError("Your cart is empty.");
            return;
        }

        setOrderError("");
        setOrderMessage("");
        setShowCart(false);
        setShowCheckout(true);
    }

    // PLACE COD OR RAZORPAY ORDER
    async function handlePlaceOrder(event) {
        event.preventDefault();

        if (placingOrder) return;

        if (cart.length === 0) {
            setOrderError("Please add food items to your cart.");
            return;
        }

        const requiredFields = [
            "fullName",
            "phone",
            "addressLine",
            "city",
            "state",
            "pincode"
        ];

        for (const field of requiredFields) {
            if (!String(address[field]).trim()) {
                setOrderError("Please fill in all delivery address fields.");
                return;
            }
        }

        if (!/^[0-9]{10}$/.test(address.phone)) {
            setOrderError("Enter a valid 10-digit phone number.");
            return;
        }

        if (!/^[0-9]{6}$/.test(address.pincode)) {
            setOrderError("Enter a valid 6-digit pincode.");
            return;
        }

        try {
            setPlacingOrder(true);
            setOrderError("");
            setOrderMessage("");

            // SEND FOOD IDs AND QUANTITIES ONLY.
            // BACKEND CALCULATES THE ACTUAL PRICES.
            const orderData = {
                items: cart.map(item => ({
                    foodId: item._id,
                    quantity: item.quantity
                })),

                deliveryAddress: address,

                paymentMethod
            };

            const response = await fetch(
                `${baseurl}/api/orders`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    credentials: "include",

                    body: JSON.stringify(orderData)
                }
            );

            const data = await response.json();

            if (!response.ok) {
                if (response.status === 401) {
                    throw new Error(
                        "Please login again to place your order."
                    );
                }

                throw new Error(
                    data.message || "Unable to place order."
                );
            }

            // COD ORDER
            if (paymentMethod === "COD") {
                setOrderMessage(
                    `Your order has been placed successfully! Order ID: ${data.order._id}`
                );

                setCart([]);
                setShowCheckout(false);

                await fetchOrders();

                alert(
                    `Order placed successfully!\n\nOrder ID: ${data.order._id}\nPayment: Cash on Delivery\nTotal: ₹${Number(data.order.grandTotal).toFixed(2)}`
                );

                return;
            }

            // RAZORPAY PAYMENT
            if (paymentMethod === "RAZORPAY") {
                const scriptLoaded = await loadRazorpayScript();

                if (!scriptLoaded) {
                    throw new Error(
                        "Unable to load Razorpay. Please check your internet connection."
                    );
                }

                if (!data.razorpay?.key || !data.razorpay?.orderId) {
                    throw new Error(
                        "Razorpay payment details were not received."
                    );
                }

                const options = {
                    key: data.razorpay.key,
                    amount: data.razorpay.amount,
                    currency: data.razorpay.currency,
                    name: "Foodie",
                    description: "Food Order Payment",
                    order_id: data.razorpay.orderId,

                    handler: async function (paymentResponse) {
                        try {
                            const verifyResponse = await fetch(
                                `${baseurl}/api/orders/verify-payment`,
                                {
                                    method: "POST",

                                    headers: {
                                        "Content-Type": "application/json"
                                    },

                                    credentials: "include",

                                    body: JSON.stringify({
                                        orderId: data.order._id,
                                        razorpayOrderId:
                                            paymentResponse.razorpay_order_id,
                                        razorpayPaymentId:
                                            paymentResponse.razorpay_payment_id,
                                        razorpaySignature:
                                            paymentResponse.razorpay_signature
                                    })
                                }
                            );

                            const verifyData = await verifyResponse.json();

                            if (!verifyResponse.ok) {
                                throw new Error(
                                    verifyData.message ||
                                    "Payment verification failed."
                                );
                            }

                            setCart([]);
                            setShowCheckout(false);

                            setOrderMessage(
                                `Payment successful! Your order ID is ${data.order._id}`
                            );

                            await fetchOrders();

                            alert(
                                `Payment successful!\n\nYour order has been confirmed.\nOrder ID: ${data.order._id}`
                            );

                        } catch (error) {
                            console.error("Payment verification error:", error);

                            setOrderError(
                                "Payment was submitted, but verification failed. Please contact support with Order ID: " +
                                data.order._id
                            );
                        }
                    },

                    prefill: {
                        name: address.fullName,
                        contact: address.phone
                    },

                    theme: {
                        color: "#f15b35"
                    },

                    modal: {
                        ondismiss: function () {
                            setOrderError(
                                "Payment was not completed. Your order is still awaiting payment."
                            );
                        }
                    }
                };

                const razorpay = new window.Razorpay(options);

                razorpay.on("payment.failed", function (paymentError) {
                    console.error("Razorpay payment failed:", paymentError);

                    setOrderError(
                        paymentError.error?.description ||
                        "Payment failed. Please try again."
                    );
                });

                razorpay.open();
            }

        } catch (error) {
            console.error("Order error:", error);
            setOrderError(error.message || "Unable to place order.");
        } finally {
            setPlacingOrder(false);
        }
    }

    // CUSTOMER LOGOUT
    async function handleLogout() {
        try {
            const response = await fetch(
                `${baseurl}/api/auth/logout`,
                {
                    method: "POST",
                    credentials: "include"
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Logout failed");
            }

            localStorage.removeItem("foodie-cart");
            navigate("/login", { replace: true });

        } catch (error) {
            console.error("Logout error:", error);
            alert("Unable to logout. Please try again.");
        }
    }

    // FORMAT DATE
    function formatDate(date) {
        return new Date(date).toLocaleString("en-IN", {
            dateStyle: "medium",
            timeStyle: "short"
        });
    }

    return (
        <div className="customer-page">

            {/* NAVBAR */}
            <nav className="customer-navbar">

                <div
                    className="customer-logo"
                    onClick={() => window.scrollTo({
                        top: 0,
                        behavior: "smooth"
                    })}
                >
                    <span className="logo-icon">🍔</span>
                    <span>Foodie</span>
                </div>

                <div className="customer-nav-links">
                    <a href="#menu">Explore Menu</a>
                    <a href="#my-orders">My Orders</a>
                    <a href="#about-foodie">About</a>
                </div>

                <div style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "12px"
                }}>

                    <button
                        onClick={() => {
                            setShowCart(true);
                            setOrderError("");
                        }}
                        style={{
                            padding: "10px 16px",
                            borderRadius: "8px",
                            border: "none",
                            cursor: "pointer",
                            background: "#fff0e9",
                            color: "#e65332",
                            fontWeight: "bold"
                        }}
                    >
                        🛒 Cart ({cartCount})
                    </button>

                    <button
                        className="customer-logout"
                        onClick={handleLogout}
                    >
                        <span>Logout</span>
                        <span>↗</span>
                    </button>

                </div>

            </nav>

            {/* HERO */}
            <section className="customer-hero">

                <div className="customer-hero-content">

                    <span className="hero-label">
                        ✨ GOOD FOOD, GOOD MOOD
                    </span>

                    <h1>
                        Delicious food,
                        <br />
                        <span>delivered with love.</span>
                    </h1>

                    <p>
                        Explore delicious meals from our food partners.
                        Find your favourite food and enjoy every bite!
                    </p>

                    <button
                        className="explore-button"
                        onClick={() =>
                            document.getElementById("menu")
                                ?.scrollIntoView({ behavior: "smooth" })
                        }
                    >
                        Explore Food Menu <span>→</span>
                    </button>

                </div>

                <div className="customer-hero-image">
                    <img
                        src="https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=900"
                        alt="Delicious food bowl"
                    />

                    <div className="hero-floating-card">
                        <span>🍽️</span>
                        <div>
                            <strong>Fresh & Delicious</strong>
                            <small>Discover your next favourite meal</small>
                        </div>
                    </div>
                </div>

            </section>

            {/* FOOD MENU */}
            <section className="customer-menu" id="menu">

                <div className="menu-heading">

                    <div>
                        <span className="menu-label">OUR MENU</span>
                        <h2>Explore delicious food</h2>
                        <p>
                            Find something delicious to enjoy today.
                        </p>
                    </div>

                    <button
                        className="refresh-button"
                        onClick={fetchFoods}
                        disabled={loading}
                    >
                        ↻ Refresh Menu
                    </button>

                </div>

                {/* SEARCH AND SORT */}
                <div style={restaurantListStyle}>
                    {restaurants.map(restaurant => (
                        <button
                            type="button"
                            key={restaurant.id}
                            aria-pressed={restaurantId === restaurant.id}
                            onClick={() => setRestaurantId(restaurant.id)}
                            style={{
                                ...restaurantCardStyle,
                                borderColor: restaurantId === restaurant.id ? "#f15a24" : "#ece6de",
                                background: restaurantId === restaurant.id ? "#fff0e8" : "#fff"
                            }}
                        >
                            <img src={`${restaurant.image}?tr=w-160`} alt="" style={restaurantImageStyle} />
                            <span>
                                <strong style={{ display: "block" }}>{restaurant.name}</strong>
                                <small>{restaurant.count} {restaurant.count === 1 ? "dish" : "dishes"}</small>
                            </span>
                        </button>
                    ))}
                </div>

                <div className="menu-controls">

                    <div className="food-search">
                        <span>⌕</span>

                        <input
                            type="text"
                            placeholder="Search food or food partner..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                        />

                        {search && (
                            <button
                                onClick={() => setSearch("")}
                                aria-label="Clear search"
                            >
                                ×
                            </button>
                        )}
                    </div>

                    <select
                        className="food-sort"
                        value={sort}
                        onChange={e => setSort(e.target.value)}
                    >
                        <option value="newest">Newest first</option>
                        <option value="az">Name: A to Z</option>
                        <option value="za">Name: Z to A</option>
                    </select>

                </div>

                <div className="food-results-heading">
                    <h3>Available Food</h3>
                    <span>{filteredFoods.length} items found</span>
                </div>

                {loading ? (

                    <div className="food-message">
                        <div className="food-loader"></div>
                        <p>Loading delicious food...</p>
                    </div>

                ) : error ? (

                    <div className="food-message">
                        <p>{error}</p>
                        <button onClick={fetchFoods}>
                            Try Again
                        </button>
                    </div>

                ) : !restaurantId ? (

                    <div className="food-message">
                        <span className="empty-food-icon">🏪</span>
                        <h3>Choose a restaurant</h3>
                        <p>Select a restaurant to see its menu.</p>
                    </div>

                ) : filteredFoods.length === 0 ? (

                    <div className="food-message">
                        <span className="empty-food-icon">🍽️</span>
                        <h3>No food items found</h3>
                        <p>
                            Try another search or check back later.
                        </p>
                    </div>

                ) : (

                    <div className="customer-food-grid">

                        {filteredFoods.map(food => (

                            <article
                                className="customer-food-card"
                                key={food._id}
                            >

                                <div className="food-card-image">

                                    <img
                                        src={`${food.image}?tr=w-600`}
                                        alt={food.name}
                                        onError={e => {
                                            e.currentTarget.onerror = null;
                                            e.currentTarget.src =
                                                "https://placehold.co/600x400?text=Food+Image";
                                        }}
                                    />

                                    <span className="food-image-tag">
                                        Freshly listed
                                    </span>

                                </div>

                                <div className="food-card-content">

                                    <div className="food-card-title">
                                        <h3>{food.name}</h3>
                                    </div>

                                    <p className="food-description">
                                        {food.description}
                                    </p>

                                    <h3 className="customer-food-price">
                                        ₹{food.price ?? "Not set"}
                                    </h3>

                                    <div className="food-partner-info">
                                        <span>🏪</span>
                                        <span>
                                            {food.foodPartner?.restaurantName || food.foodPartner?.name || "Food Partner"}
                                        </span>
                                    </div>

                                    {food.isAvailable === false ? (
                                        <p style={{ color: "#c4271d", fontWeight: "bold", margin: "12px 0" }}>
                                            Out of stock
                                        </p>
                                    ) : (
                                        <div style={stepperStyle}>
                                            <button type="button" style={stepButtonStyle} aria-label="Remove one"
                                                onClick={() => changeCardQuantity(food, -1)}>−</button>
                                            <strong>
                                                {cart.find(item => item._id === food._id)?.quantity || 0} in cart
                                            </strong>
                                            <button type="button" style={stepButtonStyle} aria-label="Add one"
                                                onClick={() => changeCardQuantity(food, 1)}>+</button>
                                        </div>
                                    )}

                                    <button
                                        className="food-card-button"
                                        onClick={() => handleViewDetails(food)}
                                    >
                                        View Details <span>→</span>
                                    </button>

                                </div>

                            </article>

                        ))}

                    </div>

                )}

            </section>

            {/* CUSTOMER ORDER HISTORY */}
            <section
                id="my-orders"
                style={{
                    padding: "55px 7%",
                    background: "#fffaf7"
                }}
            >

                <div style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "12px"
                }}>
                    <div>
                        <span className="menu-label">YOUR ACTIVITY</span>
                        <h2>My Orders</h2>
                        <p>Track your food orders and payment status.</p>
                    </div>

                    <button
                        className="refresh-button"
                        onClick={fetchOrders}
                        disabled={ordersLoading}
                    >
                        ↻ Refresh Orders
                    </button>
                </div>

                {ordersLoading ? (

                    <p style={{ marginTop: "25px" }}>
                        Loading your orders...
                    </p>

                ) : orders.length === 0 ? (

                    <div style={{
                        marginTop: "25px",
                        padding: "25px",
                        background: "white",
                        borderRadius: "12px"
                    }}>
                        <h3>No orders yet</h3>
                        <p>Your placed orders will appear here.</p>
                    </div>

                ) : (

                    <div style={{
                        display: "grid",
                        gap: "18px",
                        marginTop: "25px"
                    }}>

                        {orders.map(order => (

                            <article
                                key={order._id}
                                style={{
                                    background: "white",
                                    padding: "22px",
                                    borderRadius: "12px",
                                    border: "1px solid #eee"
                                }}
                            >

                                <div style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    flexWrap: "wrap",
                                    gap: "12px"
                                }}>
                                    <div>
                                        <strong>
                                            Order #{order._id}
                                        </strong>

                                        <p style={{ marginTop: "6px" }}>
                                            {formatDate(order.createdAt)}
                                        </p>
                                    </div>

                                    <div>
                                        <strong>
                                            ₹{Number(order.grandTotal).toFixed(2)}
                                        </strong>

                                        <p style={{ marginTop: "6px" }}>
                                            {order.orderStatus}
                                        </p>
                                    </div>
                                </div>

                                <p style={{ marginTop: "12px" }}>
                                    Payment: {order.paymentMethod} |
                                    {" "} {order.paymentStatus}
                                </p>

                                {order.partnerOrders?.map((section, index) => (

                                    <div
                                        key={section._id || index}
                                        style={{
                                            marginTop: "15px",
                                            padding: "12px",
                                            background: "#fff8f4",
                                            borderRadius: "8px"
                                        }}
                                    >

                                        <strong>
                                            {section.foodPartner?.name ||
                                                "Food Partner"}
                                        </strong>

                                        <p>
                                            Partner status: {section.status}
                                        </p>

                                        {section.items?.map((item, itemIndex) => (
                                            <p key={item._id || itemIndex}>
                                                {item.name} × {item.quantity}
                                                {" — ₹"}
                                                {Number(item.subtotal).toFixed(2)}
                                            </p>
                                        ))}

                                        {section.rejectionReason && (
                                            <p>
                                                Reason: {section.rejectionReason}
                                            </p>
                                        )}

                                    </div>

                                ))}

                                {cancelButton(order)}

                                {order.orderStatus !== "Cancelled" && (
                                    <button type="button" style={billButtonStyle}
                                        onClick={() => printBill(order)}>
                                        Generate Bill
                                    </button>
                                )}

                                {["Cancelled", "Delivered"].includes(order.orderStatus) && (
                                    <button
                                        type="button"
                                        onClick={() => handleHideOrder(order._id)}
                                        style={cancelButtonStyle}
                                    >
                                        Remove from list
                                    </button>
                                )}

                            </article>

                        ))}

                    </div>

                )}

            </section>

            {/* ABOUT */}
            <section className="customer-about" id="about-foodie">

                <span>MADE FOR FOOD LOVERS</span>

                <h2>
                    Every meal has a story.
                    <br />
                    <span>Find yours with Foodie.</span>
                </h2>

                <p>
                    Discover food from our food partners and make
                    every meal a little more special.
                </p>

            </section>

            {/* FOOTER */}
            <footer className="customer-footer">
                <h2>🍔 Foodie</h2>
                <p>Good food. Great mood. Always.</p>
                <p>© 2026 Foodie. All rights reserved.</p>
            </footer>

            {/* FOOD DETAILS POPUP */}
            {selectedFood && (

                <div
                    className="food-details-overlay"
                    onClick={handleCloseDetails}
                >

                    <div
                        className="food-details-modal"
                        onClick={e => e.stopPropagation()}
                    >

                        <button
                            className="food-details-close"
                            onClick={handleCloseDetails}
                            aria-label="Close food details"
                        >
                            ×
                        </button>

                        <img
                            className="food-details-image"
                            src={`${selectedFood.image}?tr=w-900`}
                            alt={selectedFood.name}
                            onError={e => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src =
                                    "https://placehold.co/600x400?text=Food+Image";
                            }}
                        />

                        <div className="food-details-content">

                            <span className="food-details-label">
                                FOOD DETAILS
                            </span>

                            <h2>{selectedFood.name}</h2>

                            <p className="food-details-description">
                                {selectedFood.description ||
                                    "No description available."}
                            </p>

                            <div className="food-details-partner">
                                <span>🏪</span>
                                <span>
                                    Prepared by:{" "}
                                    {selectedFood.foodPartner?.name ||
                                        "Food Partner"}
                                </span>
                            </div>

                            <div className="food-details-price">
                                Price per item
                                <strong>
                                    ₹{selectedFood.price ?? "Not set"}
                                </strong>
                            </div>

                            <div className="food-quantity-section">

                                <h3>Select Quantity</h3>

                                <div className="food-quantity-control">

                                    <button
                                        onClick={decreaseQuantity}
                                        disabled={quantity <= 1}
                                    >
                                        −
                                    </button>

                                    <span>{quantity}</span>

                                    <button
                                        onClick={increaseQuantity}
                                        disabled={quantity >= 20}
                                    >
                                        +
                                    </button>

                                </div>

                            </div>

                            <div className="food-total-price">
                                <span>Total Amount</span>

                                <strong>
                                    ₹{(
                                        Number(selectedFood.price) * quantity
                                    ).toFixed(2)}
                                </strong>
                            </div>

                            {orderError && (
                                <p style={{ color: "red" }}>
                                    {orderError}
                                </p>
                            )}

                            <button
                                className="place-order-button"
                                onClick={addToCart}
                                disabled={selectedFood.isAvailable === false}
                            >
                                {selectedFood.isAvailable === false ? "Out of stock" : "Add to Cart"}
                            </button>

                        </div>

                    </div>

                </div>

            )}

            {/* CART DRAWER */}
            {showCart && (
                <CartDrawer
                    cart={cart}
                    count={cartCount}
                    total={cartTotal}
                    activeOrders={activeOrders}
                    cancelButton={cancelButton}
                    onIncrease={increaseCartQuantity}
                    onDecrease={decreaseCartQuantity}
                    onRemove={removeFromCart}
                    onCheckout={openCheckout}
                    onClose={() => setShowCart(false)}
                />
            )}

            {/* CHECKOUT POPUP */}
            {showCheckout && (

                <div
                    onClick={() => {
                        if (!placingOrder) {
                            setShowCheckout(false);
                            setOrderError("");
                        }
                    }}
                    style={overlayStyle}
                >

                    <div
                        onClick={e => e.stopPropagation()}
                        style={modalStyle}
                    >

                        <button
                            onClick={() => setShowCheckout(false)}
                            style={closeButtonStyle}
                            disabled={placingOrder}
                        >
                            ×
                        </button>

                        <h2>Checkout</h2>
                        <p>Enter your delivery details.</p>

                        <form onSubmit={handlePlaceOrder}>

                            <div style={formGridStyle}>

                                <input
                                    name="fullName"
                                    placeholder="Full Name"
                                    value={address.fullName}
                                    onChange={handleAddressChange}
                                    required
                                />

                                <input
                                    name="phone"
                                    placeholder="10-digit Phone Number"
                                    value={address.phone}
                                    onChange={handleAddressChange}
                                    maxLength="10"
                                    inputMode="numeric"
                                    required
                                />

                                <input
                                    name="addressLine"
                                    placeholder="House No. / Street / Area"
                                    value={address.addressLine}
                                    onChange={handleAddressChange}
                                    required
                                />

                                <input
                                    name="city"
                                    placeholder="City"
                                    value={address.city}
                                    onChange={handleAddressChange}
                                    required
                                />

                                <input
                                    name="state"
                                    placeholder="State"
                                    value={address.state}
                                    onChange={handleAddressChange}
                                    required
                                />

                                <input
                                    name="pincode"
                                    placeholder="6-digit Pincode"
                                    value={address.pincode}
                                    onChange={handleAddressChange}
                                    maxLength="6"
                                    inputMode="numeric"
                                    required
                                />

                            </div>

                            <h3 style={{ marginTop: "22px" }}>
                                Select Payment Method
                            </h3>

                            <label style={paymentLabelStyle}>
                                <input
                                    type="radio"
                                    name="paymentMethod"
                                    value="COD"
                                    checked={paymentMethod === "COD"}
                                    onChange={e =>
                                        setPaymentMethod(e.target.value)
                                    }
                                />
                                Cash on Delivery
                            </label>

                            <label style={paymentLabelStyle}>
                                <input
                                    type="radio"
                                    name="paymentMethod"
                                    value="RAZORPAY"
                                    checked={paymentMethod === "RAZORPAY"}
                                    onChange={e =>
                                        setPaymentMethod(e.target.value)
                                    }
                                />
                                Pay Online with Razorpay
                            </label>

                            <div style={{
                                background: "#fff7f2",
                                padding: "15px",
                                borderRadius: "8px",
                                marginTop: "18px"
                            }}>
                                <p>Items: {cartCount}</p>
                                <p>Delivery Fee: ₹0</p>

                                <h3>
                                    Total Amount: ₹{cartTotal.toFixed(2)}
                                </h3>
                            </div>

                            {orderError && (
                                <p style={{
                                    color: "red",
                                    marginTop: "12px"
                                }}>
                                    {orderError}
                                </p>
                            )}

                            <button
                                type="submit"
                                className="place-order-button"
                                disabled={placingOrder}
                                style={{
                                    width: "100%",
                                    marginTop: "18px"
                                }}
                            >
                                {placingOrder
                                    ? "Processing..."
                                    : paymentMethod === "COD"
                                        ? "Confirm Order"
                                        : "Proceed to Payment"}
                            </button>

                        </form>

                    </div>

                </div>

            )}

        </div>
    );
}

const overlayStyle = {
    position: "fixed",
    inset: 0,
    background: "rgba(0,0,0,0.65)",
    zIndex: 1000,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: "15px"
};

const modalStyle = {
    background: "white",
    width: "100%",
    maxWidth: "550px",
    maxHeight: "90vh",
    overflowY: "auto",
    padding: "25px",
    borderRadius: "14px",
    position: "relative"
};

const closeButtonStyle = {
    position: "absolute",
    top: "12px",
    right: "15px",
    border: "none",
    background: "transparent",
    fontSize: "28px",
    cursor: "pointer"
};

const formGridStyle = {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "12px",
    marginTop: "20px"
};

const paymentLabelStyle = {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    padding: "12px",
    border: "1px solid #ddd",
    borderRadius: "8px",
    marginTop: "10px",
    cursor: "pointer"
};

const cancelButtonStyle = {
    marginTop: "12px",
    padding: "9px 16px",
    border: "1px solid #c4271d",
    borderRadius: "8px",
    background: "white",
    color: "#c4271d",
    fontWeight: "bold",
    cursor: "pointer"
};

const stepperStyle = {
    display: "flex", justifyContent: "space-between", alignItems: "center",
    margin: "12px 0", padding: "6px", borderRadius: "10px", background: "#fff0e8"
};

const stepButtonStyle = {
    width: "34px", height: "34px", border: 0, borderRadius: "8px",
    background: "#f15a24", color: "#fff", fontSize: "18px", cursor: "pointer"
};

const billButtonStyle = {
    margin: "12px 0 0 10px", padding: "9px 16px", border: 0, borderRadius: "8px",
    background: "#f15a24", color: "#fff", fontWeight: "bold", cursor: "pointer"
};

const restaurantListStyle = {
    display: "grid", gap: "14px", margin: "20px 0",
    gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))"
};

const restaurantCardStyle = {
    display: "flex", alignItems: "center", gap: "12px", padding: "12px",
    border: "2px solid", borderRadius: "14px", textAlign: "left", cursor: "pointer"
};

const restaurantImageStyle = {
    width: "58px", height: "58px", borderRadius: "10px", objectFit: "cover"
};

export default CustomerDashboard;