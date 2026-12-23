import "./CartDrawer.css";

export default function CartDrawer({
    cart, count, total, activeOrders, cancelButton,
    onIncrease, onDecrease, onRemove, onCheckout, onClose
}) {
    return (
        <div className="cd-overlay" onClick={onClose}>
            <aside className="cd-panel" role="dialog" aria-label="Your cart" onClick={(e) => e.stopPropagation()}>
                <header className="cd-head">
                    <div>
                        <h2>Your Cart</h2>
                        <p>{count} {count === 1 ? "item" : "items"}</p>
                    </div>
                    <button type="button" className="cd-close" onClick={onClose} aria-label="Close cart">×</button>
                </header>

                <div className="cd-body">
                    {cart.length === 0 && (
                        <div className="cd-empty">
                            <span>🍽️</span>
                            <h3>Your cart is empty</h3>
                            <p>Add something delicious from the menu.</p>
                            <button type="button" className="cd-primary" onClick={onClose}>Browse menu</button>
                        </div>
                    )}

                    {cart.map((item) => (
                        <div className="cd-item" key={item._id}>
                            <img src={`${item.image}?tr=w-200`} alt={item.name} />
                            <div className="cd-info">
                                <strong>{item.name}</strong>
                                <small>{item.foodPartner?.name || "Food Partner"}</small>
                                <div className="cd-qty">
                                    <button type="button" onClick={() => onDecrease(item._id)} disabled={item.quantity <= 1} aria-label="Decrease">−</button>
                                    <span>{item.quantity}</span>
                                    <button type="button" onClick={() => onIncrease(item._id)} disabled={item.quantity >= 20} aria-label="Increase">+</button>
                                </div>
                            </div>
                            <div className="cd-side">
                                <strong>₹{(Number(item.price) * item.quantity).toFixed(2)}</strong>
                                <button type="button" className="cd-remove" onClick={() => onRemove(item._id)}>Remove</button>
                            </div>
                        </div>
                    ))}

                    {activeOrders.length > 0 && (
                        <section className="cd-orders">
                            <h3>Already ordered</h3>
                            {activeOrders.map((order) => (
                                <div className="cd-order" key={order._id}>
                                    <div className="cd-row">
                                        <strong>#{order._id.slice(-6)}</strong>
                                        <span className="cd-badge">{order.orderStatus}</span>
                                    </div>
                                    <p>
                                        {order.partnerOrders
                                            .flatMap((section) => section.items)
                                            .map((item) => `${item.name} × ${item.quantity}`)
                                            .join(", ")}
                                    </p>
                                    {cancelButton(order)}
                                </div>
                            ))}
                        </section>
                    )}
                </div>

                {cart.length > 0 && (
                    <footer className="cd-foot">
                        <div className="cd-row"><span>Delivery fee</span><span className="cd-free">Free</span></div>
                        <div className="cd-row cd-total"><span>Total</span><span>₹{total.toFixed(2)}</span></div>
                        <button type="button" className="cd-primary" onClick={onCheckout}>Proceed to Checkout →</button>
                    </footer>
                )}
            </aside>
        </div>
    );
}