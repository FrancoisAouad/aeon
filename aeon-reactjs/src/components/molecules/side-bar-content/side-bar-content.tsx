import { useLocation } from 'react-router-dom';
import { SidebarItem } from '../../atoms/side-bar-link-item/side-bar-link-item-type';
import { SidebarGroup } from '../sidebar-groups/sidebar-groups';
import './side-bar-content.css';

export const SidebarContent = ({
  onChangeSelectedItem,
  selectedPage,
  sidebarItems,
}: {
  selectedPage: number;
  sidebarItems: Array<SidebarItem>;
  onChangeSelectedItem: (arg0: number) => void;
}) => {
  const location = useLocation();
  const currentRoute = location.pathname;

  return (
    <>

      <div className="sidebar-navigation-group">
        <SidebarGroup
          items={sidebarItems}
          selectedPage={selectedPage}
          onChangeSelectedItem={onChangeSelectedItem}
          level={0}
          selectedRoute={currentRoute}
        />
      </div>
    </>
  );
};