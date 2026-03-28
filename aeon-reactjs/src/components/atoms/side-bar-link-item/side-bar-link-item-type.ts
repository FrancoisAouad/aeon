import { FunctionComponent, JSX, SVGProps } from 'react';

type IconType = React.FC<any> | JSX.Element;

export type SidebarItem = {
  text: string;
  type: 'navigation' | 'group';
  icon?: IconType;
  route?: string;
  children?: Array<SidebarItem>;
};
