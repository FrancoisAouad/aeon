import CMSLogoSvg from '../../assets/svg/aeon-logo.svg?react';
import { Outlet } from 'react-router-dom';
import './auth-layout.css';

export const AuthLayout = () => {
  return (
    <div className="login-container">
      <div className="left-side">
        <div id="logo-container">
          <CMSLogoSvg className="cms-logo-svg" />
          <div>
            <h1 id="welcome-text">Welcome to Aeon</h1>
          </div>
        </div>

        <div className="left-side-footer-text">
          <p className="rights-reserved-text">All Rights reserved</p>
        </div>
      </div>
      <div className="right-side">
        <Outlet />
      </div>
    </div>
  );
};
