import { MenuItem } from 'src/app/core/models/menu.model';

export class Menu {
  public static pages: MenuItem[] = [
    {
      group: 'Chính',
      separator: false,
      items: [
        {
          icon: 'assets/icons/heroicons/outline/users.svg',
          label: 'Khách hàng',
          route: '/manager/user-manager',
        },
        {
          icon: 'assets/icons/heroicons/outline/shopping-bag.svg',
          label: 'Đơn hàng',
          route: '/manager/order-manager',
        },
        {
          icon: 'assets/icons/heroicons/outline/information-circle.svg',
          label: 'Khách hàng liên hệ',
          route: '/manager/enterprise-manager',
        },
        {
          icon: 'assets/icons/heroicons/outline/wrench.svg',
          label: 'Yêu cầu khách hàng',
          route: '/manager/support-manager',
        },
      ],
    },
  ];
}
