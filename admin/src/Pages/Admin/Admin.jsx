import './Admin.css'
import Sidebar from '../../Components/Sidebar/Sidebar.jsx'
import { Navigate, Routes,Route } from 'react-router-dom'
import AddProduct from '../../Components/AddProduct/AddProduct.jsx'
import ListProduct from '../../Components/ListProduct/ListProduct.jsx'

const Admin = () => {
  return (
    <div className='admin'>
        <Sidebar/>
        <Routes>
            <Route path='/addproduct' element={<AddProduct/>}/>
            <Route path='/listproduct' element={<ListProduct/>}/>
            <Route path='*' element={<Navigate to='/addproduct' replace/>}/>
        </Routes>
    </div>
  )
}

export default Admin