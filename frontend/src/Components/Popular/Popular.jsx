import React, { useEffect, useState } from 'react'
import './Popular.css'
import Item from '../Item/Item'
import { apiUrl } from '../../api'

const Popular = () => {

  const [popularProducts,setPopularProducts] = useState([]);
  const [error,setError] = useState(null);

  useEffect(()=>{
    fetch(apiUrl('/popularinwomen'))
    .then((response)=>{
      if (!response.ok) {
        throw new Error(`Request failed (${response.status})`);
      }
      return response.json();
    })
    .then((data)=>{
      if (!Array.isArray(data)) {
        throw new Error('The API returned an invalid response');
      }
      setPopularProducts(data);
    })
    .catch((requestError)=>{
      setError(requestError.message);
    });
  },[])

  return (
    <div className='popular'>
        <h1>POPULAR IN WOMEN</h1>
        <hr />
        {error && <p className="popular-error" role="alert">Could not load popular products. Make sure the backend is running on port 4000. ({error})</p>}
        <div className="popular-item">
            {popularProducts.map((item,i) =>{
                return <Item key={i} id={item.id} name={item.name} image={item.image} new_price={item.new_price} old_price={item.old_price}/>
            })}
        </div>
    </div>
  )
}

export default Popular