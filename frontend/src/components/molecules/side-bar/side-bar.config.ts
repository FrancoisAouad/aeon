import { Route } from '../../../configs/enums';
import { sidebarIcons } from '../../../assets/sidebar-icons';
import type { SidebarItem } from './side-bar.types';

export const sidebarItems: SidebarItem[] = [
  {
    text: 'Home',
    type: 'navigation',
    route: Route.HOME,
    icon: sidebarIcons.home,
  },
  {
    text: 'CloudWatch Alarms',
    type: 'navigation',
    route: Route.AWS_ALARMS,
    icon: sidebarIcons.aws_alarms,
  },
  {
    text: 'Inventory',
    type: 'navigation',
    route: Route.INVENTORY,
    icon: sidebarIcons.inventory,
  },
  {
    text: 'Astora',
    type: 'navigation',
    route: Route.OLLAMA_AI,
    icon: sidebarIcons.ollama_ai,
  },
  {
    text: 'Products',
    type: 'navigation',
    route: Route.PRODUCTS,
    icon: sidebarIcons.products,
  },
  {
    text: 'Workflow Management',
    type: 'group',
    route: Route.WORKFLOWS,
    icon: sidebarIcons.workflows,
    children: [
      {
        text: 'Configure Users',
        type: 'navigation',
        route: '/workflows/users',
      },
      {
        text: 'Workflows',
        type: 'navigation',
        route: '/workflows',
      },
      {
        text: 'Executions',
        type: 'navigation',
        route: '/workflows/executions',
      },
      {
        text: 'Integrations',
        type: 'navigation',
        route: '/workflows/integrations',
      },
    ],
  },
  {
    text: 'Documentation',
    type: 'navigation',
    route: Route.DOCUMENTATION,
    icon: sidebarIcons.documentation,
  },
];
