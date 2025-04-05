import { Component } from '@angular/core';

@Component({
  selector: 'app-home-about-us',
  templateUrl: './home-about-us.component.html',
  styleUrl: './home-about-us.component.scss',
})
export class HomeAboutUsComponent {
  stats = [
    {
      value: '10+',
      label: 'Năm Kinh Nghiệm',
      icon: 'calendar',
    },
    {
      value: '500+',
      label: 'Khách hàng toàn quốc',
      icon: 'building',
    },
    {
      value: '99.9%',
      label: 'Hoạt động hệ thống',
      icon: 'activity',
    },
    {
      value: '24/7',
      label: 'Trợ giúp',
      icon: 'headphones',
    },
  ];

  team = [
    {
      name: 'Lê Thanh Hải',
      role: 'Nhóm Trưởng',
      image: 'https://photo.znews.vn/Uploaded/qfssu/2025_03_25/viruss_2244.jpg',
      description: 'IT Sotfware Engineer Fullstack',
    },
    {
      name: 'Nguyễn Lê Viên Minh',
      role: 'Thành Viên',
      image: 'https://th.bing.com/th/id/OIP.2r-VBweMaSRfftRH9f0GWwHaLF?rs=1&pid=ImgDetMain',
      description: 'IT Sotfware Engineer Fullstack',
    },
    {
      name: 'Nguyễn Minh Huy',
      role: 'Thành Viên',
      image: 'https://th.bing.com/th/id/OIP.-nVPxRSQ2jkYUyLRo42XCQHaJH?rs=1&pid=ImgDetMain',
      description: 'IT Sotfware Engineer Fullstack',
    },
    {
      name: 'Kiều Trần Quốc Sơn',
      role: 'Thành Viên',
      image: 'https://th.bing.com/th/id/OIP.y9WdZL57esdK7v17cNBjBAHaHW?rs=1&pid=ImgDetMain',
      description: 'IT Sotfware Engineer Fullstack',
    },
  ];
}
