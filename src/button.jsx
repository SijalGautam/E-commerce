import { useAuth } from "./AuthContext.jsx";


function Button({children}){
    
    const { logout } = useAuth();
    return(

         <button onClick={logout} className="
      w-[134px] py-1 bg-[#522E92]
      font-semibold
      box-border
      shadow-[2px_4px_9px_rgba(0,0,0,0.3),_-2px_-4px_9px_#fcfcfc]
      hover:scale-[1.03] 
      active:scale-[1]
      cursor-pointer
      hover:bg-[#3c206d]
      active:shadow-[2px_4px_9px_rgba(0,0,0,0.2),_-2px_-4px_9px_rgba(250,250,250,1)]
      hover:shadow-[2px_4px_9px_rgba(0,0,0,0.4),_-2px_-4px_9px_rgba(250,250,250,1)]
      transition duration-150 ease-in-out
      active:translate-y-0.5
      select-none
      text-white
      "
      
        
      >{children}</button>
    )
}
export default Button