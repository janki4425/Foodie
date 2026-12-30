import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import PartnerOrders from "../components/PartnerOrders";
import SalesStats from "../components/SalesStats";
import Swal from "sweetalert2";
import "./PartnerPro.css";

// Shrinks a photo in the browser so much less data goes to ImageKit
async function compressImage(file, maxSize = 1000, quality = 0.8) {
    try {
        const bitmap = await createImageBitmap(file);
        const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));

        const canvas = document.createElement("canvas");
        canvas.width = Math.round(bitmap.width * scale);
        canvas.height = Math.round(bitmap.height * scale);

        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#fff"; // JPEG has no transparency
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        bitmap.close();

        const blob = await new Promise((resolve) =>
            canvas.toBlob(resolve, "image/jpeg", quality)
        );

        if (!blob || blob.size >= file.size) return file;

        return new File([blob], "food.jpg", { type: "image/jpeg" });
    } catch (error) {
        console.error("Image compression failed, using original:", error);
        return file;
    }
}

function FoodPartnerDashboard() {
    const navigate = useNavigate();
    const baseurl = import.meta.env.VITE_API_URL;

    // ADD FOOD STATES
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [price, setPrice] = useState("");
    const [image, setImage] = useState(null);

    // GENERAL STATES
    const [foods, setFoods] = useState([]);
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    // EDIT FOOD STATES
    const [editingFoodId, setEditingFoodId] = useState(null);
    const [editName, setEditName] = useState("");
    const [editDescription, setEditDescription] = useState("");
    const [editPrice, setEditPrice] = useState("");
    const [editImage, setEditImage] = useState(null);

    // FETCH MY FOOD ITEMS
    async function fetchMyFoods() {
        try {
            const response = await fetch(
                `${baseurl}/api/food/my-foods`,
                {
                    method: "GET",
                    credentials: "include"
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to fetch food items");
            }

            setFoods(
                Array.isArray(data)
                    ? data
                    : data.foods || data.data || []
            );

        } catch (error) {
            console.error("Fetch foods error:", error);
            setMessage(error.message);
        }
    }

    useEffect(() => {
        fetchMyFoods();
    }, []);

    // ADD FOOD
    async function handleAddFood(e) {
        e.preventDefault();
        const form = e.target;

        if (!name.trim() || !description.trim() || price === "" || !image) {
            setMessage("Please fill all fields and select an image.");
            return;
        }

        if (!Number.isFinite(Number(price)) || Number(price) < 0) {
            setMessage("Please enter a valid food price.");
            return;
        }

        try {
            setLoading(true);
            setMessage("");

            const formData = new FormData();

            formData.append("name", name);
            formData.append("description", description);
            formData.append("price", price);
            const smallImage = await compressImage(image);
            console.log(`Image: ${image.size} -> ${smallImage.size} bytes`);
            formData.append("image", smallImage);

            const response = await fetch(
                `${baseurl}/api/food`,
                {
                    method: "POST",
                    credentials: "include",
                    body: formData,
                    signal: AbortSignal.timeout(45000)
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to add food");
            }

            setMessage("Food added successfully!");

            setName("");
            setDescription("");
            setPrice("");
            setImage(null);

            form.reset();

            // Show the new item at once, without reloading the whole list
            setFoods((current) => [...current, data.food]);

        } catch (error) {
            console.error("Add food error:", error);
            setMessage(
                error.name === "TimeoutError"
                    ? "Upload took too long. Refresh to check whether it was saved before retrying."
                    : error.message
            );
        } finally {
            setLoading(false);
        }
    }

    // IN STOCK / OUT OF STOCK
    async function toggleStock(food) {
        try {
            const response = await fetch(`${baseurl}/api/food/${food._id}/availability`, {
                method: "PATCH",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ isAvailable: food.isAvailable === false })
            });

            const data = await response.json();
            if (!response.ok) throw new Error(data.message);

            setFoods(current => current.map(item => item._id === food._id ? data.food : item));
        } catch (error) {
            setMessage(error.message || "Unable to update stock");
        }
    }

    // OPEN EDIT FORM
    function handleEditClick(food) {
        setEditingFoodId(food._id);
        setEditName(food.name || "");
        setEditDescription(food.description || "");
        setEditPrice(food.price ?? "");
        setEditImage(null);
        setMessage("");
    }

    // CANCEL EDIT
    function handleCancelEdit() {
        setEditingFoodId(null);
        setEditName("");
        setEditDescription("");
        setEditPrice("");
        setEditImage(null);
    }

    // UPDATE FOOD
    async function handleUpdateFood(e, foodId) {
        e.preventDefault();

        if (!editName.trim() || !editDescription.trim() || editPrice === "") {
            setMessage("Please fill all required fields.");
            return;
        }

        if (!Number.isFinite(Number(editPrice)) || Number(editPrice) < 0) {
            setMessage("Please enter a valid food price.");
            return;
        }

        try {
            setLoading(true);
            setMessage("");

            const formData = new FormData();

            formData.append("name", editName);
            formData.append("description", editDescription);
            formData.append("price", editPrice);

            if (editImage) {
                formData.append("image", await compressImage(editImage));
            }

            const response = await fetch(
                `${baseurl}/api/food/${foodId}`,
                {
                    method: "PUT",
                    credentials: "include",
                    body: formData,
                    signal: AbortSignal.timeout(45000)
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to update food");
            }

            setMessage("Food updated successfully!");

            handleCancelEdit();
            await fetchMyFoods();

        } catch (error) {
            console.error("Update food error:", error);
            setMessage(
                error.name === "TimeoutError"
                    ? "Upload took too long. Refresh to check whether it was saved before retrying."
                    : error.message
            );
        } finally {
            setLoading(false);
        }
    }

    // DELETE FOOD
    async function handleDeleteFood(foodId) {
        const result = await Swal.fire({
            title: "Delete this food item?",
            text: "This action cannot be undone.",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Delete"
        });
        if (!result.isConfirmed) return;

        try {
            setLoading(true);
            setMessage("");

            const response = await fetch(
                `${baseurl}/api/food/${foodId}`,
                {
                    method: "DELETE",
                    credentials: "include"
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to delete food");
            }

            setMessage("Food deleted successfully!");
            await Swal.fire({ icon: "success", title: "Food deleted", text: "The food item was deleted successfully." });

            await fetchMyFoods();

        } catch (error) {
            console.error("Delete food error:", error);
            setMessage(error.message);
            await Swal.fire({ icon: "error", title: "Unable to delete", text: error.message });
        } finally {
            setLoading(false);
        }
    }

    // LOGOUT
    async function handleLogout() {
        try {
            await fetch(
                `${baseurl}/api/auth/food-partner/logout`,
                {
                    method: "POST",
                    credentials: "include"
                }
            );

            navigate("/login");

        } catch (error) {
            console.error("Logout error:", error);
            setMessage("Unable to logout. Please try again.");
        }
    }

    return (
        <div className="dashboard foodpartner-dashboard">

            {/* HEADER */}
            <header className="foodpartner-header">
                <h1>Food Partner Dashboard</h1>

                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <Link
                        to="/partner-profile"
                        className="partner-profile-link"
                    >
                        My Profile
                    </Link>
                    <button
                        type="button"
                        onClick={handleLogout}
                        className="logout-btn"
                    >
                        Logout
                    </button>
                </div>
            </header>

            <SalesStats />

            {/* MESSAGE */}
            {message && (
                <p className="foodpartner-message">
                    {message}
                </p>
            )}

            {/* ADD FOOD */}
            <section className="foodpartner-section">

                <h2>Add New Food Item</h2>

                <form
                    className="foodpartner-form"
                    onSubmit={handleAddFood}
                >
                    <label>Food Name</label>

                    <input
                        type="text"
                        placeholder="Enter food name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                    />

                    <label>Food Description</label>

                    <textarea
                        placeholder="Enter food description"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        required
                    />

                    <label>Food Price (₹)</label>

                    <input
                        className="foodpartner-price-input"
                        type="number"
                        placeholder="Enter food price"
                        min="0"
                        step="0.01"
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        required
                    />

                    <label>Food Image</label>

                    <input
                        type="file"
                        accept="image/png, image/jpeg, image/jpg, image/webp"
                        onChange={(e) => setImage(e.target.files[0])}
                        required
                    />

                    <button
                        type="submit"
                        className="submit"
                        disabled={loading}
                    >
                        {loading ? "Uploading..." : "Add Food"}
                    </button>

                </form>

            </section>

            {/* MY FOOD ITEMS */}
            <section className="foodpartner-section">

                <h2>My Food Items</h2>

                {foods.length === 0 ? (
                    <p>You have not added any food items yet.</p>
                ) : (

                    <div className="foodpartner-food-list">

                        {foods.map((food) => (

                            <div
                                className="foodpartner-food-card"
                                key={food._id}
                            >

                                <img
                                    src={`${food.image}?tr=w-600`}
                                    loading="lazy"
                                    alt={food.name}
                                    className="foodpartner-food-image"
                                />

                                {editingFoodId === food._id ? (

                                    <form
                                        className="foodpartner-form"
                                        onSubmit={(e) =>
                                            handleUpdateFood(e, food._id)
                                        }
                                    >

                                        <label>Food Name</label>

                                        <input
                                            type="text"
                                            value={editName}
                                            onChange={(e) =>
                                                setEditName(e.target.value)
                                            }
                                            required
                                        />

                                        <label>Description</label>

                                        <textarea
                                            value={editDescription}
                                            onChange={(e) =>
                                                setEditDescription(e.target.value)
                                            }
                                            required
                                        />

                                        <label>Food Price (₹)</label>

                                        <input
                                            className="foodpartner-price-input"
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={editPrice}
                                            onChange={(e) =>
                                                setEditPrice(e.target.value)
                                            }
                                            required
                                        />

                                        <label>Change Image (Optional)</label>

                                        <input
                                            type="file"
                                            accept="image/png, image/jpeg, image/jpg, image/webp"
                                            onChange={(e) =>
                                                setEditImage(e.target.files[0])
                                            }
                                        />

                                        <button
                                            type="submit"
                                            className="submit"
                                            disabled={loading}
                                        >
                                            Save Changes
                                        </button>

                                        <button
                                            type="button"
                                            onClick={handleCancelEdit}
                                            className="cancel-btn"
                                        >
                                            Cancel
                                        </button>

                                    </form>

                                ) : (

                                    <div className="foodpartner-food-details">

                                        <h3>{food.name}</h3>

                                        <p>{food.description}</p>

                                        <h3 className="foodpartner-food-price">
                                            ₹{food.price ?? "Not set"}
                                        </h3>

                                        <div className="foodpartner-food-actions">

                                            <button
                                                type="button"
                                                className={`stock-btn ${food.isAvailable === false ? "out" : "in"}`}
                                                onClick={() => toggleStock(food)}
                                            >
                                                {food.isAvailable === false ? "Out of stock" : "In stock"}
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleEditClick(food)
                                                }
                                                className="edit-btn"
                                            >
                                                Edit
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleDeleteFood(food._id)
                                                }
                                                className="delete-btn"
                                                disabled={loading}
                                            >
                                                Delete
                                            </button>

                                        </div>

                                    </div>

                                )}

                            </div>

                        ))}

                    </div>

                )}

            </section>

            {/* CUSTOMER ORDERS */}
            <PartnerOrders />

        </div>
    );
}

export default FoodPartnerDashboard;