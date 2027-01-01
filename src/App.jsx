import Navbar from "./navbar.jsx"
import Footer from "./footer.jsx"
import StartPage from "./startPage.jsx"
import HomePage from "./homePage.jsx"
import SearchPage from "./catalogue.jsx"
import ProdDetails from "./ProductPage.jsx"
import Profile from "./profile.jsx"
import Cart from "./Cart.jsx"
import SellerShop from "./SellerShop.jsx"
import Auth from "./Auth.jsx"
import OrdersPage from "./OrdersPage.jsx"
import ProtectedRoute from './protectedRoutes.jsx'
import {AuthProvider} from './AuthContext.jsx'
import {BrowserRouter, Routes, Route} from 'react-router-dom'


function App() {
  return (
<>
<BrowserRouter>
<AuthProvider>
  <Navbar/>
   <Routes>
        <Route path="/" element={<StartPage />} />
        <Route path="/home" element={<HomePage />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/product/:id" element={<ProdDetails />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/orders" element={<ProtectedRoute><OrdersPage /></ProtectedRoute>} />
        <Route path="/shop" element={<SellerShop />} />
        
        <Route path="/login" element={<Auth mode="login" />} />
        <Route path="/register" element={<Auth mode="register" />} />

        {/* examples of protected pages 
        <Route
        path="/seller/dashboard"
        element={<ProtectedRoute roles={["seller"]}><SellerDashboard /></ProtectedRoute>}
        />

        <Route
        path="/cart"
        element={<ProtectedRoute roles={["customer"]}><Cart /></ProtectedRoute>}
        />
        */}

        <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />

      </Routes>
      
      <Footer/>
</AuthProvider>

</BrowserRouter>
  
  
    
     
     
</>
  )
}

export default App
