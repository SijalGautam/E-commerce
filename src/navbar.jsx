import Button from "./button.jsx"
import { NavLink, useNavigate, useSearchParams, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import { useAuth } from "./AuthContext.jsx";

function App() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState("");

  // keep the box in sync with the URL (cleared when you leave the search page)
  useEffect(() => {
    setQuery(searchParams.get("search") || "");
  }, [searchParams]);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    navigate(`/search?search=${encodeURIComponent(q)}`);
  };
  const [isVisible, setIsVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);

  useEffect(() => {
    const controlNavbar = () => {
      // Current scroll position
      const currentScrollY = window.scrollY;

      if (currentScrollY > lastScrollY && currentScrollY > 80) {
        // If scrolling down and past the navbar height, hide it
        setIsVisible(false);
      } else {
        // If scrolling up, show it
        setIsVisible(true);
      }

      // Remember the current scroll position for the next move
      setLastScrollY(currentScrollY);
    };

    window.addEventListener('scroll', controlNavbar);

    // Clean up event listener on unmount
    return () => {
      window.removeEventListener('scroll', controlNavbar);
    };
  }, [lastScrollY]);



  return (
    <>

      <div className={`
     fixed top-0 left-0 w-full transition-transform duration-300
     flex justify-between items-center
     px-[112px]
     gap-3
     h-30
     text-xl
     font-semibold
     select-none
    bg-[#c4afe7] opacity-100
    rounded-b-2xl
      z-40
     ${isVisible ? 'translate-y-0' : '-translate-y-full'}
     `}>

        <div className="
      flex gap-[68px] items-center">
          <div>
            Logo
          </div>

          <NavLink className={(e) => (e.isActive ? "text-[#522E92]" : "")} to="/home">

            <div className="
      relative hover:text-[#522E92] transition duration-100 ease-linear
     group  origin-center  active:text-[#3c206d]
      ">  <div>Home</div>

              <div className="
      absolute w-full bg-[#522E92] h-1 scale-x-0 left-0 -bottom-2
group-active:bg-[#3c206d] active:duration-100
      group-hover:scale-x-100 transition-transform duration-300 origin-left
      "></div>

            </div>

          </NavLink>

          <form
            onSubmit={handleSearch}
            className="w-[419px] h-[49px] bg-[#D9D9D9] rounded-[19px] flex items-center px-4 gap-2"
          >
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products..."
              className="flex-1 bg-transparent outline-none text-base font-normal"
            />

            <button type="submit" className="cursor-pointer text-[#522E92]" aria-label="Search">
              <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24"
                fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                <circle cx="11" cy="11" r="7" />
                <line x1="16.5" y1="16.5" x2="22" y2="22" />
              </svg>
            </button>
          </form>

        </div>




        <div className="
      flex gap-[68px]
      ">



          {user?.role === "customer" && (
            <NavLink to="/cart" aria-label="Shopping cart" title="Cart" className={({ isActive }) => `relative transition hover:text-[#522E92] ${isActive ? "text-[#522E92]" : ""}`}>
              <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" />
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
              </svg>
            </NavLink>
          )}
          {user?.role === "seller" && (
            <NavLink to="/shop" aria-label="My shop" title="My shop" className={({ isActive }) => `transition hover:text-[#522E92] ${isActive ? "text-[#522E92]" : ""}`}>
              <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 9 4.5 3h15L21 9"/><path d="M4 9v11h16V9M4 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 5 1"/><path d="M9 20v-6h6v6"/></svg>
            </NavLink>
          )}

          <NavLink className={(e) => (e.isActive ? "text-[#522E92]" : "")} to="/Contact">  <div className="
      relative hover:text-[#522E92] transition duration-100 ease-linear
     group origin-center active:text-[#3c206d]
      ">  <div>Contact</div>
            <div className="
      absolute w-full bg-[#522E92] h-1 scale-x-0 left-0 -bottom-2
group-active:bg-[#3c206d] active:duration-100
      group-hover:scale-x-100 transition-transform duration-300 origin-left
      "></div></div>

          </NavLink>

          {user ? (
            <NavLink to="/profile" className={(e) => (e.isActive ? "text-[#522E92]" : "")}>
    <div className="flex items-center gap-3 hover:text-[#522E92] transition">
      <div className="w-10 h-10 rounded-full overflow-hidden bg-[#522E92] text-white flex items-center justify-center">
        {user.profile_image ? (
          <img
            src={`http://localhost:5000${user.profile_image}`}
            alt="Profile"
            className="w-full h-full object-cover"
          />
        ) : (
          user.name?.[0]?.toUpperCase()
        )}
      </div>
      <span></span>
    </div>
  </NavLink>
          ) : (
            <NavLink to="/login" state={{ from: location }}>
              <Button>Log In</Button>
            </NavLink>
          )}

        </div>
      </div>
    </>
  )
}

export default App
