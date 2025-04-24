import { MenuItem } from 'src/app/core/models/menu.model';

export class Menu {
  public static pages: MenuItem[] = [
    {
      group: 'Chính',
      separator: false,
      items: [
        {
          icon: 'assets/icons/heroicons/outline/building-office.svg',
          label: 'Tổ chức của tôi',
          route: '/my-organization/dashboard',
        },
        {
          icon: 'assets/icons/heroicons/solid/room.svg',
          label: 'Công ty của tôi',
          route: '/my-organization/companies',
        },
        {
          icon: 'assets/icons/heroicons/solid/arrow-right-end-on-rectangle.svg',
          label: 'Lịch sử vào cửa của tôi',
          route: '/my-organization/access-logs',
        },
        {
          icon: 'assets/icons/heroicons/solid/door-open-fill.svg',
          label: 'Cửa của tôi',
          route: '/my-organization/gate',
        },
        {
          icon: 'assets/icons/heroicons/outline/shopping-bag.svg',
          label: 'Hóa đơn của tôi',
          route: '/my-organization/orders',
        },
      ],
    },
    {
      group: 'Yêu cầu',
      separator: true,
      items: [
        {
          icon: 'assets/icons/heroicons/solid/identification.svg',
          label: 'Duyệt ảnh nhân viên',
          route: '/my-organization/face-approval',
        },
        {
          icon: 'assets/icons/heroicons/solid/calendar.svg',
          label: 'Duyệt yêu cầu làm thêm giờ',
          route: '/my-organization/overtime-approval',
        },
        {
          icon: 'assets/icons/heroicons/solid/rocket-launch.svg',
          label: 'AI Models',
          route: '/my-organization/company-model',
        },
      ],
    },
    {
      group: 'Tùy chỉnh',
      separator: false,
      items: [
        {
          icon: 'assets/icons/heroicons/outline/folder.svg',
          label: 'Trang cá nhân',
          route: '/landing/profile',
        },
      ],
    },
  ];
}
