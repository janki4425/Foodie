import { Link } from "react-router-dom";

const CONTACT = "jankihbhavsar@gmail.com";

const PAGES = {
    privacy: {
        title: "Privacy Policy",
        sections: [
            ["What we collect", "Your name and email address, restaurant name for food partners, delivery name, phone number and address, your device location if you choose to share it (looked up with OpenStreetMap and shown on Google Maps), order history, and food details and images that partners upload. With Google sign-in we receive your name, email address, Google account ID and basic profile information. We never receive your Google password."],
            ["How we use it", "To create your account, process and deliver orders, show sales reports to food partners and the admin, and send approval emails to food partners."],
            ["Who sees it", "A food partner sees the name, email and delivery details for orders placed with them. The admin sees partner details and order totals. We use service providers to run Foodie: Vercel and Render (hosting), MongoDB (database), ImageKit (images), Brevo (email) and Google (sign-in). We do not sell your data."],
            ["Cookies and storage", "We use a login cookie to keep you signed in and browser storage to remember your cart."],
            ["Your choices", "To access, correct or delete your account data, email us."]
        ]
    },
    terms: {
        title: "Terms of Service",
        sections: [
            ["About Foodie", "Foodie is a food ordering app that connects customers with food partners."],
            ["Your account", "Give accurate information and keep your password private. Food partners must be approved by the admin before adding food."],
            ["Orders and payment", "Prices and availability are set by food partners. A food partner may reject an order. An order can be cancelled only before it is accepted. For order or payment problems, contact us."],
            ["Acceptable use", "Do not misuse the app, post false information or upload content you have no right to use. We may suspend accounts that do."],
            ["Changes", "We may update these terms. Continuing to use Foodie means you accept the updated terms."]
        ]
    }
};

function Legal({ type }) {
    const page = PAGES[type];

    return (
        <main style={{ maxWidth: 720, margin: "0 auto", padding: "40px 20px", lineHeight: 1.7 }}>
            <Link to="/">← Back to Home</Link>
            <h1 style={{ fontSize: "2rem", fontWeight: 800, marginTop: 20 }}>Foodie {page.title}</h1>
            <p>Last updated: 26 December 2026</p>

            {page.sections.map(([heading, text]) => (
                <section key={heading} style={{ marginTop: 20 }}>
                    <h2 style={{ fontWeight: 700 }}>{heading}</h2>
                    <p>{text}</p>
                </section>
            ))}

            <p style={{ marginTop: 24 }}>Contact: <a href={`mailto:${CONTACT}`}>{CONTACT}</a></p>
        </main>
    );
}

export default Legal;