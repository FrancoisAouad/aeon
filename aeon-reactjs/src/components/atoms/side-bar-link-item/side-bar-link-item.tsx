import React, { JSX } from 'react';
import { useNavigate } from 'react-router-dom';
import './side-bar-link-item.css';

interface SidebarLinkItemProps {
  text: string;
  route: string;
  onChangeSelectedItem: (index: number) => void;
  index: number;
  icon?: React.FC<any> | JSX.Element;
  selected: boolean;
  level?: number;
}

export const SidebarLinkItem: React.FC<SidebarLinkItemProps> = ({
  text,
  route,
  onChangeSelectedItem,
  index,
  icon: IconComponent,
  selected,
  level = 0,
}) => {
  const navigate = useNavigate();

  const handleClick = () => {
    onChangeSelectedItem(index);
    navigate(route);
  };

  const indentationStyle = {
    paddingLeft: `${1.375 + level * 1.5}rem`
  };

  const renderIcon = typeof IconComponent === 'function'
    ? <IconComponent />
    : IconComponent;

  return (
    <div
      className={selected ? 'sidebar-link-item-selected' : 'sidebar-link-item'}
      onClick={handleClick}
      style={indentationStyle}
      role="button"
      tabIndex={0}
    >
      {renderIcon && <span className="sidebar-link-icon">{renderIcon}</span>}
      <span className="sidebar-link-text">{text}</span>
    </div>
  );
};