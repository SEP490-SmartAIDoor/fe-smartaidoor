import { animate, style, transition, trigger } from '@angular/animations';
import { Component } from '@angular/core';
@Component({
  selector: 'app-home-header',
  templateUrl: './home-header.component.html',
  styleUrl: './home-header.component.scss',
  animations: [
    trigger('dropdownAnimation', [
      transition(':enter', [
        style({ opacity: 0, transform: 'scale(0.95)' }),
        animate('100ms ease-out', style({ opacity: 1, transform: 'scale(1)' }))
      ]),
      transition(':leave', [
        animate('75ms ease-in', style({ opacity: 0, transform: 'scale(0.95)' }))
      ])
    ]),
    trigger('mobileMenuAnimation', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(-10px)' }),
        animate('150ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ]),
      transition(':leave', [
        animate('100ms ease-in', style({ opacity: 0, transform: 'translateY(-10px)' }))
      ])
    ])
  ],
})
export class HomeHeaderComponent {
  isMobileMenuOpen = false;
  isDropdownOpen = false;
  userEmail = 'example@email.com';

  navigationItems = [
    { label: 'Dashboard', path: '/dashboard', active: true },
    { label: 'Home', path: '/home', active: false },
    { label: 'Pricing', path: '/home/pricing', active: false },
    { label: 'About Us', path: '#', active: false }
  ];

  routes = [
    { label: 'Your Profile', path: '#' },
    { label: 'Settings', path: '#' },
    { label: 'Sign out', path: '#' }
  ];

  toggleMobileMenu(): void {
    this.isMobileMenuOpen = !this.isMobileMenuOpen;
  }

  toggleDropdown(): void {
    this.isDropdownOpen = !this.isDropdownOpen;
  }
}