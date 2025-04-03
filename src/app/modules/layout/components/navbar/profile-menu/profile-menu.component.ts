import { Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgClass } from '@angular/common';
import { ClickOutsideDirective } from '../../../../../shared/directives/click-outside.directive';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { ThemeService } from '../../../../../core/services/theme.service';
import { AuthenticationService } from 'src/app/core/services/authentication.service';
import { animate, state, style, transition, trigger } from '@angular/animations';

interface UserData {
  name: string;
  avatar: string;
  role: string;
}

@Component({
  selector: 'app-profile-menu',
  templateUrl: './profile-menu.component.html',
  styleUrls: ['./profile-menu.component.scss'],
  standalone: true,
  imports: [ClickOutsideDirective, NgClass, RouterLink, AngularSvgIconModule],
  animations: [
    trigger('openClose', [
      state(
        'open',
        style({
          opacity: 1,
          transform: 'translateY(0)',
          visibility: 'visible',
        }),
      ),
      state(
        'closed',
        style({
          opacity: 0,
          transform: 'translateY(-20px)',
          visibility: 'hidden',
        }),
      ),
      transition('open => closed', [animate('0.2s')]),
      transition('closed => open', [animate('0.2s')]),
    ]),
  ],
})
export class ProfileMenuComponent implements OnInit {
  public isOpen = false;
  currentUser: UserData = {
    name: '',
    avatar: '',
    role: '',
  };
  public profileMenu = [
    {
      title: 'Trang chủ',
      icon: './assets/icons/heroicons/outline/home.svg',
      link: '/landing/home',
    },
    {
      title: 'Hồ sơ',
      icon: './assets/icons/heroicons/outline/cog-6-tooth.svg',
      link: '/landing/profile',
    },
    {
      title: 'Đăng xuất',
      icon: './assets/icons/heroicons/outline/logout.svg',
      link: '/auth/sign-in',
    },
  ];

  public themeColors = [
    {
      name: 'base',
      code: '#e11d48',
    },
    {
      name: 'yellow',
      code: '#f59e0b',
    },
    {
      name: 'green',
      code: '#22c55e',
    },
    {
      name: 'blue',
      code: '#3b82f6',
    },
    {
      name: 'orange',
      code: '#ea580c',
    },
    {
      name: 'red',
      code: '#cc0022',
    },
    {
      name: 'violet',
      code: '#6d28d9',
    },
  ];

  public themeMode = ['light', 'dark'];

  constructor(public themeService: ThemeService, public authService: AuthenticationService) {}

  ngOnInit(): void {
    this.getCurrentUser();
    console.log('ProfileMenuComponent initialized');
  }

  public toggleMenu(): void {
    this.isOpen = !this.isOpen;
  }

  toggleThemeMode(): any {
    this.themeService.theme.update((theme) => {
      const mode = !this.themeService.isDark ? 'dark' : 'light';
      return { ...theme, mode: mode };
    });
  }

  toggleThemeColor(color: string): any {
    this.themeService.theme.update((theme) => {
      return { ...theme, color: color };
    });
  }

  handleMenuItemClick(title: string): void {
    if (title === 'Log out') {
      this.authService.logOut();
    }
  }

  private getCurrentUser(): void {
    const user = this.authService.currentUserValue;
    if (user) {
      const email = this.authService.getEmailFromToken() || user.email || '';
      const role = this.authService.getRoleFromToken() || user.role || '';

      this.currentUser = {
        name: email.split('@')[0],
        avatar: 'assets/avatars/avt-01.jpg',
        role: role,
      };
    } else {
      this.currentUser = {
        name: 'Guest',
        avatar: 'assets/avatars/avt-01.jpg',
        role: 'Guest',
      };
    }
  }
}
