// src/App.js
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Home } from './container/home/Home';
import Login from './container/auth/Login';

import Profile from './container/profile/Profile';
import ProjectRegistrationForm from './container/register/ProjectRegistrationForm';
import ProjectDetails from './container/Details/ProjectDetails';
import MaintenancePage from './container/Maintenancepage/maintenancepage';
import './App.css';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Login />} />
 
        <Route path="/profile" element={<Profile />} />
        <Route path="/home" element={<Home />} />
        <Route path="/register" element={<ProjectRegistrationForm />} />
        <Route path="/register/:id" element={<ProjectRegistrationForm />} />
        <Route path="/Details/:id" element={<ProjectDetails />} />
        <Route path="/Maintenancepage" element={<MaintenancePage />} />
      </Routes>
    </Router>
  );
}

export default App;
