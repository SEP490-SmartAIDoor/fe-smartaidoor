import { Component } from '@angular/core';
import { MenuService } from '../services/menu.service';
import { Router } from '@angular/router';
import { AuthenticationService } from 'src/app/core/services/authentication.service';

interface Route {
  path: string;
  label: string;
  action?: () => void;
}

@Component({
  selector: 'app-customer-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.scss']
})
export class NavbarComponent {
  isDropdownOpen = false;

  constructor(
    public menuService: MenuService,
    private authService: AuthenticationService,
    private router: Router
  ) {}

  // Kiểm tra trạng thái xác thực
  get isAuthenticated(): boolean {
    return this.authService.isAuthenticated;
  }

  // Định nghĩa các menu item cho dropdown
  get routes(): Route[] {
    if (!this.isAuthenticated) {
      return [
        {
          path: '/auth/sign-in',
          label: 'Đăng nhập',
          action: () => this.router.navigate(['/auth/sign-in']),
        },
      ];
    }

    return [
      {
        path: '/my-organization/dashboard',
        label: 'Bảng quản lý',
      },
      {
        path: '/profile',
        label: 'Hồ sơ của bạn',
      },
      {
        path: '/settings',
        label: 'Cài đặt',
      },
      {
        path: '/auth/sign-in',
        label: 'Đăng xuất',
        action: (): void => {
          this.authService.logOut();
          this.router.navigate(['/auth/sign-in']);
        },
      },
    ];
  }

  // Mở/đóng dropdown
  toggleDropdown(): void {
    this.isDropdownOpen = !this.isDropdownOpen;
  }

  // Xử lý khi click vào 1 mục trong dropdown
  handleMenuItemClick(route: Route): void {
    if (route.action) {
      route.action();
    } else {
      void this.router.navigate([route.path]);
    }
    this.isDropdownOpen = false;
  }
}
