import { ChangeDetectionStrategy, Component } from '@angular/core';
import { trigger, transition, style, animate } from '@angular/animations';

interface Route {
  path: string;
  label: string;
}

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  animations: [
    trigger('dropdownAnimation', [
      transition(':enter', [
        style({ 
          opacity: 0,
          transform: 'scale(0.95)'
        }),
        animate('100ms ease-out', style({ 
          opacity: 1,
          transform: 'scale(1)'
        }))
      ]),
      transition(':leave', [
        style({ 
          opacity: 1,
          transform: 'scale(1)'
        }),
        animate('75ms ease-in', style({ 
          opacity: 0,
          transform: 'scale(0.95)'
        }))
      ])
    ])
  ]
})
export class HomeComponent {
  isDropdownOpen = false;
  
  protected readonly routes: Route[] = [
    { path: '/profile', label: 'Your Profile' },
    { path: '/settings', label: 'Settings' },
    { path: '/signout', label: 'Sign out' }
  ];

  toggleDropdown(): void {
    this.isDropdownOpen = !this.isDropdownOpen;
  }

  closeDropdown(): void {
    this.isDropdownOpen = false;
  }

  onClickOutside(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.dropdown-container')) {
      this.closeDropdown();
    }
  }
}