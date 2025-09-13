import React from 'react';
import './homepage.css';
import Navbar from './Navbar';
import HomeMain from './HomeMain';
import Sub from './Sub';
import Main2 from './Main2';
import Sub2 from './Sub2';
import Nav2 from './Nav2';
import ChatWidget from '../Chat/ChatWidget';


const Home = () => {
    return (
        <div className='home_home'>
            <Navbar></Navbar>
            <HomeMain></HomeMain>
            <Sub></Sub>
            <Main2></Main2>
             <Sub2></Sub2>
             <ChatWidget />
        </div>
    )
}

export default Home
