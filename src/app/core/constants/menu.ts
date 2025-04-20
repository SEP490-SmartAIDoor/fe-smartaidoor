import { MenuItem } from '../models/menu.model';

export class Menu {
  public static pages: MenuItem[] = [
    {
      group: 'Base',
      separator: false,
      items: [
        {
          icon: 'assets/icons/heroicons/outline/chart-pie.svg',
          label: 'Dashboard',
          route: '/dashboard',
          children: [
            // { label: 'Nfts', route: '/dashboard/dashboard/nfts' },
            { label: 'Bảng điều khiển quản trị', route: '/dashboard/dashboard/admin-dashboard' },
            { label: 'Khách hàng', route: '/dashboard/dashboard/user' },
            // { label: 'Podcast', route: '/dashboard/podcast' },
            { label: 'Thiết bị', route: '/dashboard/dashboard/devices' },
            { label: 'Phân công thiết bị', route: '/dashboard/dashboard/user-devices' },
            { label: 'Huấn luyện AI', route: '/dashboard/dashboard/models' },
            { label: 'Gói dịch vụ', route: '/dashboard/dashboard/subscriptions' },
          ],
        },
      ],
    },
  ];
}
