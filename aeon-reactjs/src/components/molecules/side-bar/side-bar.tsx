import { Dispatch, SetStateAction, useState } from 'react';
import { Sidebar as SidebarPrime } from 'primereact/sidebar';
import SidebarOpenIcon from '../../../assets/svg/sidebar-icon.svg?react';
import { SidebarContent } from '../side-bar-content/side-bar-content';
import { SidebarIcon } from '../../atoms/sidebar-icon/side-bar-icon';
import { CustomSidebarHeader } from '../custom-sidebar-header/custom-side-bar-header';
import { sidebarItems } from './side-bar.config';
import './side-bar.scss';

export const Sidebar = ({ onPressItem, selectedPage }: { onPressItem: Dispatch<SetStateAction<number>>; selectedPage: number }) => {
  const [visible, setVisible] = useState(false);

  const handleSelectItem = (selectedItem: number) => {
    onPressItem(selectedItem);
    setVisible(false);
  };

  return (
    <>
      <div className="sidebar-closed-container">
        <div id="sidebar-open-icon-container" onClick={() => setVisible(true)}>
          <SidebarOpenIcon id="sidebar-open-icon" />
        </div>
        {sidebarItems.map((item, index) => (item.icon ? <SidebarIcon icon={item.icon} selected={index === selectedPage} /> : null))}
      </div>
      <SidebarPrime showCloseIcon={false} visible={visible} onHide={() => setVisible(false)}>
        <CustomSidebarHeader
          onClose={() => {
            setVisible(false);
          }}
        />
        <SidebarContent sidebarItems={sidebarItems} onChangeSelectedItem={handleSelectItem} selectedPage={selectedPage} />
      </SidebarPrime>
    </>
  );
};
