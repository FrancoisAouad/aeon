import React, { useState } from 'react';
import { SidebarLinkItem } from '../../atoms/side-bar-link-item/side-bar-link-item';
import { SidebarItem } from '../../atoms/side-bar-link-item/side-bar-link-item-type';
import './sidebar-group.css';
import { ChevronDown } from 'lucide-react';

interface SidebarGroupProps {
    items: Array<SidebarItem>;
    selectedPage: number;
    onChangeSelectedItem: (arg0: number) => void;
    level?: number;
    selectedRoute?: string;
}

const SubmenuToggle: React.FC<{
    item: SidebarItem;
    level: number;
    selectedRoute?: string;
    onChangeSelectedItem: (index: number) => void;
}> = ({ item, level, selectedRoute, onChangeSelectedItem }) => {
    const isGroup = item.type === 'group';
    const hasChildren = isGroup && item.children && item.children.length > 0;

    const hasSelectedChild = hasChildren && item.children?.some(child =>
        child.type === 'navigation' && child.route === selectedRoute
    );

    const [isOpen, setIsOpen] = useState(hasSelectedChild || false);

    const handleToggle = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (hasChildren) {
            setIsOpen(!isOpen);
        }
    };

    const IconComponent = item.icon;
    const renderIcon = typeof IconComponent === 'function'
        ? <IconComponent />
        : IconComponent;

    const indentationStyle = {
        paddingLeft: `${1.375 + level * 1.5}rem`
    };

    return (
        <div className="sidebar-group-item">
            <div
                className={`sidebar-submenu-toggle ${isOpen ? 'is-open' : ''}`}
                style={indentationStyle}
                onMouseDown={handleToggle}
                role="button"
                aria-expanded={isOpen}
                tabIndex={0}
            >
                <div className="submenu-toggle-text-icon">
                    {renderIcon && <span className="submenu-icon">{renderIcon}</span>}
                    <span className="submenu-text">{item.text}</span>
                </div>

                {hasChildren && (
                    <ChevronDown
                        className="submenu-arrow"
                        size={16}
                    />
                )}
            </div>

            {hasChildren && (
                <div className={`sidebar-submenu-content ${isOpen ? 'is-open' : ''}`}>
                    {isOpen && item.children && (
                        <SidebarGroup
                            items={item.children}
                            selectedPage={0}
                            onChangeSelectedItem={onChangeSelectedItem}
                            level={level + 1}
                            selectedRoute={selectedRoute}
                        />
                    )}
                </div>
            )}
        </div>
    );
};

export const SidebarGroup: React.FC<SidebarGroupProps> = ({
    items,
    selectedPage,
    onChangeSelectedItem,
    level = 0,
    selectedRoute,
}) => {
    return (
        <div className="sidebar-group-container">
            {items.map((item, index) => {
                const key = `item-${level}-${index}`;

                if (item.type === 'navigation') {
                    if (!item.route) return null;

                    const isSelected = item.route === selectedRoute;

                    return (
                        <SidebarLinkItem
                            key={key}
                            text={item.text}
                            route={item.route}
                            onChangeSelectedItem={onChangeSelectedItem}
                            index={index}
                            icon={item.icon}
                            selected={isSelected}
                            level={level}
                        />
                    );
                }

                if (item.type === 'group') {
                    return (
                        <SubmenuToggle
                            key={key}
                            item={item}
                            level={level}
                            selectedRoute={selectedRoute}
                            onChangeSelectedItem={onChangeSelectedItem}
                        />
                    );
                }

                return null;
            })}
        </div>
    );
};