import { useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Navbar from './Components/Navbar/Navbar'
import Admin from './Pages/Admin/Admin'
import AdminLogin from './Pages/AdminLogin/AdminLogin'

const App = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(
    () => Boolean(localStorage.getItem('admin-token')),
  )

  const logout = () => {
    localStorage.removeItem('admin-token')
    setIsAuthenticated(false)
  }

  return (
    <div>
      {isAuthenticated && <Navbar onLogout={logout} />}
      <Routes>
        <Route
          path="/login"
          element={isAuthenticated
            ? <Navigate to="/addproduct" replace />
            : <AdminLogin onLogin={() => setIsAuthenticated(true)} />}
        />
        <Route
          path="/*"
          element={isAuthenticated ? <Admin /> : <Navigate to="/login" replace />}
        />
      </Routes>
    </div>
  )
}

export default App