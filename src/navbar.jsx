import Button from "./button.jsx"
import {Link} from 'react-router-dom'

function App() {

  return (
    <>
     <div className="
     
     flex justify-between items-center
     px-[112px]
     gap-3
     h-30
     text-xl
     font-semibold
     select-none
    
     ">

    <div className="
      flex gap-[68px] items-center">
        <div>
        Logo
      </div>

      <Link to="/home">
    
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
      
      </Link>

      <div className=" w-[419px] h-[49px]  bg-[#D9D9D9] rounded-[19px]
    
     
    ">

    </div>

    </div>

    
      

      <div className="
      flex gap-[68px]
      ">
      


      <Link to ="/About">  <div className="
      relative hover:text-[#522E92] transition duration-100 ease-linear
     group origin-center active:text-[#3c206d]
      ">  <div>About</div>
       <div className="
      absolute w-full bg-[#522E92] h-1 scale-x-0 left-0 -bottom-2
group-active:bg-[#3c206d] active:duration-100
      group-hover:scale-x-100 transition-transform duration-300 origin-left
      "></div></div>
      
      </Link>

      <Link to="/Contact">  <div className="
      relative hover:text-[#522E92] transition duration-100 ease-linear
     group origin-center active:text-[#3c206d]
      ">  <div>Contact</div>
      <div className="
      absolute w-full bg-[#522E92] h-1 scale-x-0 left-0 -bottom-2
group-active:bg-[#3c206d] active:duration-100
      group-hover:scale-x-100 transition-transform duration-300 origin-left
      "></div></div>
      
       </Link>

        <Link to="Login"> 
            
            <div className="
      relative hover:text-[#522E92] transition duration-100 ease-linear
     group origin-center">
                <Button  >
                Log In
            </Button>
            </div>
       </Link>

      </div>
     </div>
    </>
  )
}

export default App
