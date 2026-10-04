import Button from "./button.jsx"
import { NavLink} from 'react-router-dom'
import { useState, useEffect } from 'react';


  

function App() {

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

      <NavLink className={(e)=>(e.isActive? "text-[#522E92]":"")} to="/home">
    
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

      <div className=" w-[419px] h-[49px]  bg-[#D9D9D9] rounded-[19px]
    
     
    ">

    </div>

    </div>

    
      

      <div className="
      flex gap-[68px]
      ">
      


      <NavLink className={(e)=>(e.isActive? "text-[#522E92]":"")} to ="/About">  <div className="
      relative hover:text-[#522E92] transition duration-100 ease-linear
     group origin-center active:text-[#3c206d]
      ">  <div>FAQ</div>
       <div className="
      absolute w-full bg-[#522E92] h-1 scale-x-0 left-0 -bottom-2
group-active:bg-[#3c206d] active:duration-100
      group-hover:scale-x-100 transition-transform duration-300 origin-left
      "></div></div>
      
      </NavLink>

      <NavLink className={(e)=>(e.isActive? "text-[#522E92]":"")} to="/Contact">  <div className="
      relative hover:text-[#522E92] transition duration-100 ease-linear
     group origin-center active:text-[#3c206d]
      ">  <div>Contact</div>
      <div className="
      absolute w-full bg-[#522E92] h-1 scale-x-0 left-0 -bottom-2
group-active:bg-[#3c206d] active:duration-100
      group-hover:scale-x-100 transition-transform duration-300 origin-left
      "></div></div>
      
       </NavLink>

        <NavLink className={(e)=>(e.isActive? "text-[#522E92]":"")} to="Login"> 
            
            <div className="
      relative hover:text-[#522E92] transition duration-100 ease-linear
     group origin-center">
                <Button  >
                Log In
            </Button>
            </div>
       </NavLink>

      </div>
     </div>
    </>
  )
}

export default App
