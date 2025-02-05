import { MenuItem } from 'src/app/core/models/menu.model';

export class Menu {
  public static pages: MenuItem[] = [
    {
      group: 'Chính',
      separator: false,
      items: [
        {
          icon: 'assets/icons/heroicons/outline/chart-pie.svg',
          label: 'Tổ chức của tôi',
          route: '/my-organization',
          children: [
            { label: 'Tổ chức', route: '/my-organization/dashboard' },
            { label: 'Công ty', route: '/my-organization/companies' },
            { label: 'Lịch sử ra vào', route: '/my-organization/access-logs' },
            { label: 'Nhân viên', route: '/my-organization/employees' },
            { label: 'Cửa phòng', route: '/my-organization/gates' },
          ]
        }
      ],
    },
    {
      group: 'Trợ giúp',
      separator: true,
      items: [
        {
          icon: 'assets/icons/heroicons/outline/download.svg',
          label: 'Trung tâm hỗ trợ',
          route: '/support-center',
        },
      ],
    },
    {
      group: 'Tùy chỉnh',
      separator: false,
      items: [
        {
          icon: 'assets/icons/heroicons/outline/cog.svg',
          label: 'Cài đặt',
          route: '/settings',
        },
        {
          icon: 'assets/icons/heroicons/outline/bell.svg',
          label: 'Thông báo',
          route: '/gift',
        },
        {
          icon: 'assets/icons/heroicons/outline/folder.svg',
          label: 'Trang cá nhân',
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
