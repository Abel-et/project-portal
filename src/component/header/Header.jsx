import React from 'react'

import { Link } from 'react-router-dom';
import logo from "../images/LOGO-removebg-preview.png";
import "./header.css"
import ProjectRegistrationForm from '../../container/register/ProjectRegistrationForm';
import MaintenancePage from '../../container/Maintenancepage/maintenancepage';
export const Header = () => {
  return (
    
    <div className='portal-header'>
      <div className="header">
        <img src ={logo} alt="Nib bank log0" />
        <h1>Nib Project portal</h1>
      </div>
      <div className="header-links">
        <ul>
          <li className="nav-link"> Home</li>
          <li ><Link className="nav-link" to="/register">Register</Link></li>
          <li className="nav-link" > <Link to ="/Maintenancepage" >Maintenance</Link></li>
        </ul>
      </div>
      <div className="input-fileds">
        <input type="text" placeholder='Search' />
      </div>
    </div>
  )
}
