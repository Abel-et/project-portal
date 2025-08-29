// src/container/home/Home.jsx
import React from "react";
import ViewCard from "../../component/cards/ViewCard";
import Header from "../../component/header/Header";
import "./home.css";

export const Home = () => {
  return (
    <main className="home-page">
      <Header />
      <section className="home-content">
        <ViewCard />
      </section>
    </main>
  );
};

export default Home;
