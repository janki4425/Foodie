import { useNavigate } from "react-router-dom";

function Home() {
    const baseurl = import.meta.env.VITE_API_URL;
    const navigate = useNavigate();

    return (
        <div>
            <h1>Welcome to Foodie</h1>

            <button onClick={() => navigate("/login")}>
                Login
            </button>

            <button onClick={() => navigate("/register")}>
                Register
            </button>
        </div>
    );
}

export default Home;