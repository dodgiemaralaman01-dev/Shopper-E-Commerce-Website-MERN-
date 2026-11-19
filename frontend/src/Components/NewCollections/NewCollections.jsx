import React, { useEffect, useState } from 'react'
import './NewCollections.css'
import Item from '../Item/Item'
import { apiUrl } from '../../api'

const NewCollections = () => {

  const [new_collection,setNew_collection] = useState([]);
  const [error,setError] = useState(null);

  useEffect(()=>{
    fetch(apiUrl('/newcollections'))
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
      setNew_collection(data);
    })
    .catch((requestError)=>{
      setError(requestError.message);
    });
  },[])

  return (
    <div className='new-collections'>
        <h1>NEW COLLECTIONS</h1>
        <hr />
        {error && <p className="collections-error" role="alert">Could not load new collections. Make sure the backend is running on port 4000. ({error})</p>}
        <div className="collections">
            {new_collection.map((item,i) =>{
                return <Item key={i} id={item.id} name={item.name} image={item.image} new_price={item.new_price} old_price={item.old_price}/>
            })}

        </div>
    </div>
  )
}

export default NewCollections