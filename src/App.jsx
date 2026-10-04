import React from "react";
import Navbar from "./navbar.jsx"
import StartPage from "./startPage.jsx"
import {BrowserRouter, Routes, Route} from 'react-router-dom'


function App() {
  return (
<>
<BrowserRouter>
<Navbar/>
   <Routes>
        <Route path="/" element={<StartPage />} />
        
      </Routes>
</BrowserRouter>
  
  
    
     
     
</>
  )
}

export default App