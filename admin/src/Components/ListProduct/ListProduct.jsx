import React, { useCallback, useEffect, useState } from 'react'
import './ListProduct.css'
import cross_icon from '../../assets/cross_icon.png'
import { adminAuthHeaders, apiUrl } from '../../api'

const ListProduct = () => {

    const [allproducts,setAllProducts] = useState([]);
    const [error,setError] = useState('');

    const fetchInfo = useCallback(async ()=>{
      const response = await fetch(apiUrl('/allproducts'))
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.errors || 'Products could not be loaded.')
      }
      return data
    }, [])

    useEffect(()=>{
      let isCurrent = true
      fetchInfo()
        .then((products) => {
          if (isCurrent) {
            setAllProducts(products)
          }
        })
        .catch((requestError) => {
          if (isCurrent) {
            setError(requestError.message)
          }
        })
      return () => {
        isCurrent = false
      }
    },[fetchInfo])

    const remove_product = async (id)=>{
      try {
        const response = await fetch(apiUrl('/removeproduct'),{
          method:'POST',
          headers:{
            Accept:'application/json',
            'Content-Type':'application/json',
            ...adminAuthHeaders(),
          },
          body:JSON.stringify({id:id})
        })
        const data = await response.json()
        if (!response.ok || !data.success) {
          throw new Error(data.errors || 'Product could not be removed.')
        }
        setError('')
        setAllProducts(await fetchInfo())
      } catch (requestError) {
        setError(requestError.message)
      }
    }

  return (
    <div className='list-product'>
        <h1>All Products List</h1>
        {error && <p role="alert">{error}</p>}
        <div className="listproduct-format-main">
          <p>Product</p>
          <p>Title</p>
          <p>Old Price</p>
          <p>New Price</p>
          <p>Category</p>
          <p>Remove</p>
        </div>
        <div className="listproduct-allproducts">
          <hr />
          {allproducts.map((product,index)=>{
              return <React.Fragment key={product.id || index}>
              <div className="listproduct-format-main listproduct-format">
                  <img src={product.image} alt="" className="listproduct-product-icon" />
                  <p>{product.name}</p>
                  <p>${product.old_price}</p>
                  <p>${product.new_price}</p>
                  <p>{product.category}</p>
                  <img onClick={()=>{remove_product(product.id)}} className='listproduct-remove-icon' src={cross_icon} alt="Remove product" />
              </div>
              <hr />
              </React.Fragment>
          })}
        </div>
    </div>
  )
}

export default ListProduct