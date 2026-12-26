
import { useNavigate, Link } from "react-router-dom";
import "./Home.css";

function Home() {
    const navigate = useNavigate();

    return (
        <div className="home-page">

            {/* NAVBAR */}
            <nav className="home-navbar">
                <div className="home-logo">
                    <img
                        src="/logo.png"
                        alt=""
                        width="36"
                        height="36"
                        style={{
                            verticalAlign: "middle",
                            borderRadius: 8,
                            marginRight: 8
                        }}
                    />
                    Foodie
                </div>

                <div className="home-nav-buttons">
                    <button
                        className="home-login"
                        onClick={() => navigate("/login")}
                    >
                        Login
                    </button>

                    <button
                        className="home-register"
                        onClick={() => navigate("/register")}
                    >
                        Sign Up
                    </button>
                </div>
            </nav>

            {/* HERO SECTION */}
            <section className="home-hero">

                <div className="home-hero-content">

                    <span className="home-tagline">
                        ✨ GOOD FOOD, GOOD MOOD
                    </span>

                    <h1>
                        Delicious food,
                        <br />
                        <span>delivered with love.</span>
                    </h1>

                    <p>
                        Discover amazing food from your favourite
                        food partners. Explore delicious meals,
                        order your favourites and enjoy every bite!
                    </p>

                    <div className="home-hero-buttons">
                        <button
                            className="home-primary-btn"
                            onClick={() => navigate("/register")}
                        >
                            Get Started →
                        </button>

                        <button
                            className="home-secondary-btn"
                            onClick={() => navigate("/login")}
                        >
                            Explore Food
                        </button>
                    </div>

                    <div className="home-highlights">
                        <div>
                            <strong>Fresh</strong>
                            <span>Quality Food</span>
                        </div>

                        <div>
                            <strong>Easy</strong>
                            <span>Online Ordering</span>
                        </div>

                        <div>
                            <strong>Happy</strong>
                            <span>Food Moments</span>
                        </div>
                    </div>

                </div>

                <div className="home-hero-image">
                    <img
                        src="https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=1000"
                        alt="Fresh and delicious food"
                    />

                    <div className="home-floating-card">
                        <span>🍽️</span>
                        <div>
                            <strong>Fresh & Delicious</strong>
                            <small>Made for food lovers</small>
                        </div>
                    </div>
                </div>

            </section>

            {/* FEATURES SECTION */}
            <section className="home-features">

                <span className="home-section-label">
                    WHY CHOOSE FOODIE?
                </span>

                <h2>Everything you need for a great meal.</h2>

                <div className="home-feature-grid">

                    <div className="home-feature-card">
                        <span>🍕</span>
                        <h3>Explore Delicious Food</h3>
                        <p>
                            Discover a variety of delicious meals
                            listed by our food partners.
                        </p>
                    </div>

                    <div className="home-feature-card">
                        <span>🛒</span>
                        <h3>Easy Ordering</h3>
                        <p>
                            Add your favourite dishes to the cart
                            and place your order easily.
                        </p>
                    </div>

                    <div className="home-feature-card">
                        <span>💳</span>
                        <h3>Cash on Delivery</h3>
                        <p>
                            Place your food orders conveniently
                            and pay when your order arrives.
                        </p>
                    </div>

                </div>

            </section>

            {/* FOOTER */}
            <footer className="home-footer">
                <h2>🍔 Foodie</h2>
                <p>Good food. Great mood. Always.</p>

                <div className="home-legal-links">
                    <Link to="/privacy">Privacy Policy</Link>
                    <span>|</span>
                    <Link to="/terms">Terms of Service</Link>
                </div>

                <span>© 2026 Foodie. All rights reserved.</span>
            </footer>

        </div>
    );
}

export default Home;
