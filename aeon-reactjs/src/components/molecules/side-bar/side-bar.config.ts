import { Route } from '../../../configs/enums';
import { sidebarIcons } from '../../../assets/sidebar-icons';
import { SidebarItem } from '../../atoms/side-bar-link-item/side-bar-link-item-type';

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
  // {
  //   text: 'Jira Tickets',
  //   type: 'navigation',
  //   route: Route.JIRA,
  //   icon: sidebarIcons.jira,
  // },
  {
    text: 'Inventory',
    type: 'navigation',
    route: Route.INVENTORY,
    icon: sidebarIcons.inventory,
  },
  // {
  //   text: 'Jenkins Builds',
  //   type: 'navigation',
  //   route: Route.JENKINS,
  //   icon: sidebarIcons.jenkins,
  // },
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
        route: 'workflows/executions',
      },
      {
        text: 'Integrations',
        type: 'navigation',
        route: '/workflows/integrations',
      },
    ],
  },
  // {
  //   text: 'Infrastructure Composer',
  //   type: 'navigation',
  //   route: Route.COMPOSER,
  //   icon: sidebarIcons.composer,
  // },
  {
    text: 'Documentation',
    type: 'navigation',
    route: Route.DOCUMENTATION,
    icon: sidebarIcons.documentation,
  },
];
