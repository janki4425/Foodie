
import { Link } from "react-router-dom";

const CONTACT = "jankihbhavsar@gmail.com";

const PAGES = {
    privacy: {
        title: "Privacy Policy",
        sections: [
            [
                "What we collect",
                "Your name and email address, restaurant name for food partners, delivery name, phone number and address, order history, and food details and images that partners upload. With Google sign-in, we receive your name, email address, Google account ID and basic profile information. We never receive your Google password."
            ],
            [
                "How we use it",
                "To create your account, process and deliver orders, show sales reports to food partners and the admin, and send approval emails to food partners."
            ],
            [
                "Who sees it",
                "A food partner can see the name, email and delivery details for orders placed with them. The admin can see partner details and order totals. We use service providers to run Foodie: Vercel and Render (hosting), MongoDB (database), ImageKit (images), Brevo (email) and Google (sign-in). We do not sell your personal data."
            ],
            [
                "Cookies and storage",
                "We use a login cookie to keep you signed in and browser storage to remember your cart."
            ],
            [
                "Your choices",
                "You can request access to, correction of or deletion of your account data by contacting us through the email address below."
            ]
        ]
    },

    terms: {
        title: "Terms of Service",
        sections: [
            [
                "About Foodie",
                "Foodie is a food ordering application that connects customers with food partners."
            ],
            [
                "Your account",
                "You must provide accurate information and keep your password private. Food partners must be approved by the admin before adding food."
            ],
            [
                "Orders and payment",
                "Food prices and availability are set by food partners. A food partner may accept or reject an order. Orders can be cancelled only before they are accepted. Foodie currently supports Cash on Delivery (COD). Customers pay when their order is delivered. For order or payment-related concerns, contact us."
            ],
            [
                "Acceptable use",
                "Do not misuse the application, post false information or upload content that you do not have the right to use. We may suspend accounts that violate these terms."
            ],
            [
                "Changes",
                "We may update these terms from time to time. Continuing to use Foodie after changes means you accept the updated terms."
            ]
        ]
    }
};

function Legal({ type }) {
    const page = PAGES[type];

    if (!page) {
        return <h2>Page not found</h2>;
    }

    return (
        <main
            style={{
                maxWidth: 720,
                margin: "0 auto",
                padding: "40px 20px",
                lineHeight: 1.7
            }}
        >
            <Link to="/">← Back to Home</Link>

            <h1
                style={{
                    fontSize: "2rem",
                    fontWeight: 800,
                    marginTop: 20
                }}
            >
                Foodie {page.title}
            </h1>

            <p>Last updated: 26 December 2026</p>

            {page.sections.map(([heading, text]) => (
                <section
                    key={heading}
                    style={{ marginTop: 20 }}
                >
                    <h2 style={{ fontWeight: 700 }}>
                        {heading}
                    </h2>

                    <p>{text}</p>
                </section>
            ))}

            <p style={{ marginTop: 24 }}>
                Contact:{" "}
                <a href={`mailto:${CONTACT}`}>
                    {CONTACT}
                </a>
            </p>
        </main>
    );
}

export default Legal;
