import React , { useState } from 'react'
import { useNavigate } from 'react-router-dom';

import image from "../../component/images/LOGO-removebg-preview.png"
import "./login.css";

export const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  const handleLogin = (e) => {
    e.preventDefault();

    // Simulated login check (replace with real auth)
    if (username === 'admin' && password === '1234') {
      navigate('/home'); // Redirect to home
    } else {
      alert('Invalid credentials');
    }
  };

  return (
    
    <div className="container">
      <div className="head">
        <img src= {image} alt="nib bank logo" />
        <h1> NIB PROJECT PORTAL</h1>
      </div>
      <div className="input-filed">
        <form onSubmit={handleLogin}>
        <label htmlFor="">User Name</label>
        <input type="text" onChange={(e)=> setUsername(e.target.value)} placeholder="Enter User Name" />
        <label htmlFor=""> Password</label>
         <input type="password" onChange={(e)=> setPassword(e.target.value)} placeholder="Enter User Password"  />
         <button className="btn" type="submit"> Login</button>
         </form>
      </div>
      
    </div>
  )
}
