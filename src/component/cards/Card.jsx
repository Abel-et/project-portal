import React from 'react'
import { Link } from 'react-router-dom';
import ProjectDetails from '../../container/Details/ProjectDetails';
import "./card.css";


export const Card = (props) => {
  return (
   
      <div className="card-body">
        <div className="above">
           <h2>{props.name}</h2>
      <div className={props.isActive? "live": "dead"}>
              
      </div>
        </div>
     
      <p>
        {props.description}
      </p>
      <hr/>
        <button className="View btn "> <Link className="link" to="/Details" >View Project</Link></button>
    </div>
    
    
  );
  
}

export default Card