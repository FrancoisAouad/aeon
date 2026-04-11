import type { JSX } from 'react';

export type IconType = React.FC<any> | JSX.Element;

export interface SidebarItem {
  text: string;
  type: 'navigation' | 'group';
  route?: string;
  icon?: IconType;
  children?: SidebarItem[];
}

export interface SidebarProps {
  items?: SidebarItem[];
  version?: string;
}
