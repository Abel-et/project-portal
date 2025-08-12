 import React  from 'react'
 import Cards from './Card'
 import './card.css';
 
 export  const ViewCard = () => {

   return (
     <>
     <div className="card-container">
            <Cards
             name ="FinDash Analytics"
            isActive = {true}
     description="An interactive dashboard that visualizes real-time financial KPIs for bank executives.
Includes revenue trends, branch performance, customer insights, and alerts.
Built for speed, clarity, and decision-making with secure user roles. "/>
     
     <Cards
     isActive = {false}
      name="NIB Project Portal"
      
     description="A centralized web platform for managing internal bank projects and employee access.
It streamlines task assignments, progress tracking, and team collaboration.
Designed with a secure login system and responsive UI for internal stakeholders."/>
     <Cards name ="SafeAccess System"
      isActive = {true}
     description="A secure authentication and user management module for banking applications.
Supports multi-factor authentication, role-based access, and audit logging.
Ensures data protection and compliance with modern financial regulatio"/>
<Cards name ="SafeAccess System"
 isActive = {false}
     description="A secure authentication and user management module for banking applications.

Ensures data protection and compliance with modern financial regulatio"/>
 <Cards
     isActive = {true}
      name="NIB Project Portal"
      
     description="A centralized web platform for managing internal bank projects and employee access.
It streamlines task assignments, progress tracking, and team collaboration.
Designed with a secure login system and responsive UI for internal stakeholders."/>
<Cards name ="SafeAccess System"
 
     description="A secure authentication and user management module for banking applications.

Ensures data protection and compliance with modern financial regulatio"/>
     
     </div>
   
     </>
   )
 }
 
 export default ViewCard