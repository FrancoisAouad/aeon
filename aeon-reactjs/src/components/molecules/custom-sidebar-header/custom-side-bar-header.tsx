import SidebarCloseIcon from '../../../assets/svg/sidebar-icon.svg?react';
import CMSLogoSvg from '../../../assets/svg/aeon-logo.svg?react';
import { CustomSidebarHeaderProps } from '../../../global/global.types';
import './custom-side-bar-header.css';

export const CustomSidebarHeader = ({ onClose }: CustomSidebarHeaderProps) => (
  <div id="sidebar-header-container">
    <div id="sidebar-header-left-container">
      <CMSLogoSvg id="sidebar-logo" />
      <div id="sidebar-user-container">
        Aeon
      </div>
    </div>
    <div onClick={onClose} id="sidebar-back-button-container">
      <SidebarCloseIcon id="sidebar-back-button" />
    </div>
  </div>
);
