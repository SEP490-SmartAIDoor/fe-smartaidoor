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
      image: 'https://th.bing.com/th/id/OIP.C0eivypupINla4175iAheAHaEK?w=747&h=420&rs=1&pid=ImgDetMain',
      description: 'IT Sotfware Engineer Fullstack',
    },
    {
      name: 'Nguyễn Lê Viên Minh',
      role: 'Thành Viên',
      image: 'https://images.hdqwalls.com/download/4k-iron-man-new-2020-4n-1440x900.jpg',
      description: 'IT Sotfware Engineer Fullstack',
    },
    {
      name: 'Nguyễn Minh Huy',
      role: 'Thành Viên',
      image:
        'https://w0.peakpx.com/wallpaper/446/435/HD-wallpaper-captain-america-2020-captain-america-superheroes-artwork-artist.jpg',
      description: 'IT Sotfware Engineer Fullstack',
    },
    {
      name: 'Kiều Trần Quốc Sơn',
      role: 'Thành Viên',
      image: 'https://th.bing.com/th/id/OIP.RCWxBwyhuEoK_L6yp51IowHaEK?rs=1&pid=ImgDetMain',
      description: 'IT Sotfware Engineer Fullstack',
    },
  ];
}
