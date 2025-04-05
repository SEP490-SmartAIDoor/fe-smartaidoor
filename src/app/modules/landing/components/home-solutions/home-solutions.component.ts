import { Component } from '@angular/core';

@Component({
  selector: 'app-home-solutions',
  templateUrl: './home-solutions.component.html',
  styleUrls: ['./home-solutions.component.scss'],
})
export class HomeSolutionsComponent {
  solutions = [
    {
      title: 'Quản Lý Truy Cập Bằng Nhận Diện Khuôn Mặt',
      description:
        'Hệ thống nhận diện khuôn mặt tích hợp AI để quản lý ra vào văn phòng, đảm bảo an toàn và hiệu quả thời gian thực.',
      icon: 'DoorOpen',
      features: [
        'Đăng ký và xác thực khuôn mặt tự động',
        'Tích hợp khóa cửa thông minh',
        'Ngăn chặn truy cập trái phép',
        'Quản lý thiết bị IoT',
      ],
    },
    {
      title: 'Quản Lý Doanh Nghiệp và Nhân Viên',
      description: 'Quản lý thông tin nhân viên, lịch làm việc và lịch sử truy cập hiệu quả với hệ thống AI tiên tiến.',
      icon: 'Building2',
      features: [
        'Quản lý thông tin và nhận diện nhân viên',
        'Theo dõi lịch sử truy cập thời gian thực',
        'Cấu hình lịch làm việc linh hoạt',
        'Quản lý tổ chức và công ty dễ dàng',
      ],
    },
    {
      title: 'Dịch Vụ Đăng Ký và Thanh Toán Thuận Tiện',
      description:
        'Cung cấp hệ thống đăng ký dịch vụ và thanh toán tích hợp, đơn giản hóa quy trình quản lý dịch vụ truy cập văn phòng.',
      icon: 'CreditCard',
      features: [
        'Xem và chọn gói dịch vụ nhanh chóng',
        'Thanh toán online dễ dàng và an toàn',
        'Thông báo hết hạn dịch vụ tự động',
        'Cấu hình gói dịch vụ linh hoạt',
      ],
    },
  ];
}
