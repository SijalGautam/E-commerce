import React from "react";
import Navbar from "./navbar.jsx"
import Footer from "./footer.jsx"
import StartPage from "./startPage.jsx"
import HomePage from "./homePage.jsx"
import SearchPage from "./catalogue.jsx"
import ProdDetails from "./ProductPage.jsx"
import {BrowserRouter, Routes, Route} from 'react-router-dom'


function App() {
  return (
<>
<BrowserRouter>
<Navbar/>
   <Routes>
        <Route path="/" element={<StartPage />} />
        <Route path="/home" element={<HomePage />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/product/:id" element={<ProdDetails />} />
      </Routes>
      
      <Footer/>
</BrowserRouter>
  
  
    
     
     
</>
  )
}

export default App