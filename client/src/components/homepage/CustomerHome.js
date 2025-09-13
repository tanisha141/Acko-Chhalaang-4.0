import React from 'react';
import './customerhome.css';
import Navbar from './Navbar';
import CustomerMain from './CustomerMain';
import Sub from './Sub';
import Main2 from './Main2';
import Sub2 from './Sub2';
import Nav2 from './Nav2';
import ChatWidget from '../Chat/ChatWidget';


const CustomerHome = () => {
    return (
        <div className='customer_home'>
            <Navbar></Navbar>
            <CustomerMain></CustomerMain>
            <Sub></Sub>
            <Main2></Main2>
             <Sub2></Sub2>
             <ChatWidget />
        </div>
    )
}

export default CustomerHome
