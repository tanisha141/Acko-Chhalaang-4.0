import logo from "./images/Logo.png";
import Hamburger from 'hamburger-react'
import { useEffect, useState } from "react";
import { useHistory } from "react-router-dom";
import Nav2 from "./Nav2";

const  Navbar = () => {
    const [isOpen, setOpen] = useState(false);
    const history = useHistory();
    const [role, setRole] = useState(null);

    useEffect(() => {
        if (typeof window !== 'undefined') {
            setRole(localStorage.getItem('ackoRole'));
        }
    }, []);

    const handleLogout = async () => {
        const token = typeof window !== 'undefined' ? localStorage.getItem('ackoToken') : null;
        try {
            await fetch('http://localhost:8080/auth/logout', {
                method: 'POST',
                headers: { Authorization: token ? `Bearer ${token}` : '' }
            });
        } catch (e) {}
        if (typeof window !== 'undefined') {
            localStorage.removeItem('ackoToken');
            localStorage.removeItem('ackoUserId');
            localStorage.removeItem('ackoRole');
        }
        setRole(null);
        history.push('/');
    }
    return (
        <div>
        <div className='home_nav'>
         <nav className='main_nav'>
         <a href="/"><img src={logo} alt="logo" className="hid"></img></a>


         <div className="navlinks_div nav_left">
         <ul class="navlinks">
            <li> <a href="/"><img src={logo} alt="logo"></img></a></li>
                    <li><a href="#">Product</a></li>
                    <li><a href="#">Resources</a></li>
                </ul>
                </div>


                <div className="navlinks_div nav_right">
             <ul class="navlinks">
                    <li><a href="#"><div className="nav_claim">
                        <p style={{marginTop:"3px"}}>Claim, edit, renew & more</p>
                        {role ? (
                          <button
                            type="button"
                            className="nav_login"
                            onClick={(e) => { e.preventDefault(); handleLogout(); }}
                          >
                            Logout
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="nav_login"
                            onClick={(e) => { e.preventDefault(); history.push('/login'); }}
                          >
                            Login <i class="fas fa-chevron-down"></i>
                          </button>
                        )}
                    </div></a>
                    </li>
                    <li>
                        <button
                          type="button"
                          className="nav_login"
                          onClick={() => history.push('/doctor')}
                          style={{ display: role === 'doctor' ? 'inline-block' : 'none' }}
                        >
                          Doctor Dashboard
                        </button>
                    </li>
                    <li className="nav_help"><a href="#">Help</a></li>
                </ul>

                </div>
                <div className="hamburger-menu">
                <Hamburger toggled={isOpen} toggle={setOpen} duration={0.8} size={20}/><a href="#" className="" onClick={()=>setOpen(!setOpen)}></a>
                </div>
         </nav>

        </div>
       {isOpen? <Nav2></Nav2> : null}

        </div>
    )
}

export default Navbar
