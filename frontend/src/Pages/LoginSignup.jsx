import React, { useState } from 'react'
import './CSS/LoginSignup.css'
import { apiUrl } from '../api'

const LoginSignup = () => {

  const [state,setState] = useState("Login");
  const [showPassword,setShowPassword] = useState(false);
  const [formData,setFormData] = useState({
    username:"",
    password:"",
    email:""
  })

  const changeHandler = (e) => {
    setFormData({...formData,[e.target.name]:e.target.value})
  }

  const login = async () =>{
    try {
      const response = await fetch(apiUrl('/login'), {
        method:'POST',
        headers:{
          Accept:'application/form-data',
          'Content-Type':'application/json',
        },
        body: JSON.stringify(formData),
      });
      const responseData = await response.json();

      if(response.ok && responseData.success){
        localStorage.setItem('auth-token',responseData.token);
        window.location.replace("/");
      } else {
        alert(responseData.errors || 'Unable to log in.');
      }
    } catch (error) {
      console.error('Login request failed:', error);
      alert('Unable to reach the server. Please try again.');
    }
  }

  const signup = async () =>{
    try {
      const response = await fetch(apiUrl('/signup'), {
        method:'POST',
        headers:{
          Accept:'application/form-data',
          'Content-Type':'application/json',
        },
        body: JSON.stringify(formData),
      });
      const responseData = await response.json();

      if(response.ok && responseData.success){
        localStorage.setItem('auth-token',responseData.token);
        window.location.replace("/");
      } else {
        alert(responseData.errors || 'Unable to create your account.');
      }
    } catch (error) {
      console.error('Signup request failed:', error);
      alert('Unable to reach the server. Please try again.');
    }
  }

  return (
    <div className='loginsignup'>
      <div className="loginsignup-container">
        <h1>{state}</h1>
        <div className="loginsignup-fields">
          {state==="Sign Up"?<input name='username' value={formData.username} onChange={changeHandler} type="text" placeholder="Your Name" />:<></>}
          <input name='email' value={formData.email} onChange={changeHandler} type="email" placeholder="Email Address" />
          <div className="password-field">
            <input name='password' value={formData.password} onChange={changeHandler} type={showPassword ? "text" : "password"} placeholder="Password" />
            <button
              className="password-toggle"
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
            >
              {showPassword ? (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8" />
                  <path d="M9.9 5.2A10.8 10.8 0 0112 5c5 0 8.5 4.2 9.5 6-.4.8-1.3 2-2.5 3.1M6.2 6.2C4.4 7.4 3.1 9.2 2.5 11c1 1.8 4.5 6 9.5 6 1 0 2-.2 2.9-.5" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              )}
            </button>
          </div>
        </div>
        <button onClick={()=>{state==="Login"?login():signup()}}>Continue</button>
        {state==="Sign Up"
        ?<p className="loginsignup-login">Already have an account? <span onClick={()=>{setState("Login")}}>Login here</span></p>
        :<p className="loginsignup-login">Create an account? <span onClick={()=>{setState("Sign Up")}}>Click here</span></p>}
        <div className="loginsignup-agree">
          <input type="checkbox" name='' id='' />
          <p>By continuing, I agree to the terms of use & privacy policy.</p>
        </div>
      </div>
    </div>
  )
}

export default LoginSignup