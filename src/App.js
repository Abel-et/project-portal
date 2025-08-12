import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Home } from './container/home/Home';
import { Login } from './container/login/Login';
import ProjectRegistrationForm from './container/register/ProjectRegistrationForm';
import ProjectDetails from './container/Details/ProjectDetails';
import MaintenancePage from './container/Maintenancepage/maintenancepage';
import './App.css';

function App() {
  return (
    <>
    
   <Router>
      <Routes>
          <Route path="/" element={<Login />} />
        <Route path="/home" element={<Home />} />
        <Route path="/register" element={<ProjectRegistrationForm />} />
         <Route path="/Details" element={<ProjectDetails />} />
          <Route path="/Maintenancepage" element={< MaintenancePage />} />
      </Routes>
    </Router> 
    </>
  );
}

export default App;
