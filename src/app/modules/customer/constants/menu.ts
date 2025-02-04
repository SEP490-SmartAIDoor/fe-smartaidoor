import { MenuItem } from 'src/app/core/models/menu.model';

export class Menu {
  public static pages: MenuItem[] = [
    {
      group: 'Base',
      separator: false,
      items: [
        {
          icon: 'assets/icons/heroicons/outline/chart-pie.svg',
          label: 'My Organization',
          route: '/my-organization',
          children: [
            { label: 'Dashboard', route: '/my-organization/dashboard' },
            { label: 'Companies', route: '/my-organization/companies' },
            { label: 'Access Logs', route: '/my-organization/access-logs' },
            { label: 'Employees', route: '/my-organization/employees' },
            { label: 'Room Gates', route: '/my-organization/gates' },
          ]
        }
      ],
    },
    {
      group: 'Support Center',
      separator: true,
      items: [
        {
          icon: 'assets/icons/heroicons/outline/download.svg',
          label: 'Support Center',
          route: '/support-center',
        },
      ],
    },
    {
      group: 'Config',
      separator: false,
      items: [
        {
          icon: 'assets/icons/heroicons/outline/cog.svg',
          label: 'Settings',
          route: '/settings',
        },
        {
          icon: 'assets/icons/heroicons/outline/bell.svg',
          label: 'Notifications',
          route: '/gift',
        },
        {
          icon: 'assets/icons/heroicons/outline/folder.svg',
          label: 'Profiles',
          route: '/profiles',
          children: [
            { label: 'Current Files', route: '/folders/current-files' },
            { label: 'Downloads', route: '/folders/download' },
            { label: 'Trash', route: '/folders/trash' },
          ],
        },
      ],
    },
  ];
}
