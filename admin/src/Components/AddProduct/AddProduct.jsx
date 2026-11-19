import { useState } from 'react'
import './AddProduct.css'
import upload_area from '../../assets/upload_area.svg'
import { adminAuthHeaders, apiUrl } from '../../api'

const AddProduct = () => {

    const [image,setImage] = useState(false);
    const [productDetails,setProductDetails] = useState({
        name:"",
        image:"",
        category:"women",
        new_price:"",
        old_price:""
    })

    const imageHandler = (e) =>{
        setImage(e.target.files[0]);
    }
    const changeHandler = (e) =>{
        setProductDetails({...productDetails,[e.target.name]:e.target.value})
    }

    const [isSubmitting, setIsSubmitting] = useState(false)

    const Add_Product = async () => {
        if (!image) {
            alert('Choose a product image before adding it.')
            return
        }

        setIsSubmitting(true)
        try {
            const formData = new FormData()
            formData.append('product', image)
            const uploadResponse = await fetch(apiUrl('/upload'), {
                method: 'POST',
                headers: adminAuthHeaders(),
                body: formData,
            })
            const uploadData = await uploadResponse.json()
            if (!uploadResponse.ok || !uploadData.success) {
                throw new Error(uploadData.errors || 'Image upload failed.')
            }

            const productResponse = await fetch(apiUrl('/addproduct'), {
                method: 'POST',
                headers: {
                    ...adminAuthHeaders(),
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ ...productDetails, image: uploadData.image_url }),
            })
            const productData = await productResponse.json()
            if (!productResponse.ok || !productData.success) {
                throw new Error(productData.errors || 'Product could not be added.')
            }
            alert('Product added.')
        } catch (error) {
            alert(error.message || 'Product could not be added.')
        } finally {
            setIsSubmitting(false)
        }
    }

  return (
    <div className='add-product'>
        <div className="addproduct-itemfield">
            <p>Product title</p>
            <input value={productDetails.name} onChange={changeHandler} type="text" name='name' placeholder='Type here' />
        </div>
        <div className="addproduct-price">
            <div className="addproduct-itemfield">
                <p>Price</p>
                <input value={productDetails.old_price} onChange={changeHandler} type="text" name="old_price" placeholder='Type here' />
            </div>
            <div className="addproduct-itemfield">
                <p>Offer Price</p>
                <input value={productDetails.new_price} onChange={changeHandler} type="text" name="new_price" placeholder='Type here' />
            </div>
        </div>
        <div className="addproduct-itemfield">
            <p>Product Category</p>
            <select value={productDetails.category} onChange={changeHandler} name="category" className='add-product-selector'>
                <option value="women">Women</option>
                <option value="men">Men</option>
                <option value="kid">Kid</option>
            </select>
        </div>
        <div className="addproduct-itemfield">
            <label htmlFor="file-input">
                <img src={image?URL.createObjectURL(image):upload_area} className='addproduct-thumbnail-img' alt="" />
            </label>
            <input onChange={imageHandler} type="file" name='image' id='file-input' hidden />
        </div>
        <button disabled={isSubmitting} onClick={Add_Product} className='addproduct-btn'>
            {isSubmitting ? 'ADDING...' : 'ADD'}
        </button>
    </div>
  )
}

export default AddProduct