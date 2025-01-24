import { ChangeDetectionStrategy, Component } from '@angular/core';
import { animate, style, transition, trigger } from '@angular/animations';
import { AuthenticationService } from 'src/app/core/services/authentication.service';
import { Router } from '@angular/router';

interface Route {
  path: string;
  label: string;
  action?: () => void;
}
import { PricingPlan } from 'src/app/core/models/pricing-plan.model';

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
          transform: 'scale(0.95)',
        }),
        animate(
          '100ms ease-out',
          style({
            opacity: 1,
            transform: 'scale(1)',
          }),
        ),
      ]),
      transition(':leave', [
        style({
          opacity: 1,
          transform: 'scale(1)',
        }),
        animate(
          '75ms ease-in',
          style({
            opacity: 0,
            transform: 'scale(0.95)',
          }),
        ),
      ]),
    ]),
  ],
})
export class HomeComponent {
  constructor(public authService: AuthenticationService, private router: Router) {}

  hero = {
    title: 'The quick, brown fox jumps over a lazy dog.',
    description:
      'Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium, totam rem aperiam.',
    buttonText: 'Get started',
    imageUrl: 'assets/images/facial-recognition-hero.png',
    imageAlt: 'Walnut card tray with white powder coated steel divider and 3 punchout holes.',
  };

  pricing = {
    subtitle: 'Pricing',
    title: 'Choose the right plan for you',
    description:
      "Choose an affordable plan that's packed with the best features for engaging your audience, creating customer loyalty, and driving sales.",
  };

  plans: PricingPlan[] = [
    {
      tier: 'Small',
      price: '4,025,000₫',
      period: 'month',
      description: "The perfect plan if you're just getting started with our product.",
      features: [
        { text: '25 products' },
        { text: 'Up to 10,000 subscribers' },
        { text: 'Advanced analytics' },
        { text: '24-hour support response time' },
      ],
      buttonText: 'Get started today',
    },
    {
      tier: 'Large',
      price: '30,600,000₫',
      period: 'month',
      description: 'Dedicated support and infrastructure for your company.',
      features: [
        { text: 'Unlimited products' },
        { text: 'Unlimited subscribers' },
        { text: 'Advanced analytics' },
        { text: 'Dedicated support representative' },
        { text: 'Marketing automations' },
        { text: 'Custom integrations' },
      ],
      buttonText: 'Get started today',
      isPopular: true,
    },
    {
      tier: 'Medium',
      price: '16.700.000₫',
      period: 'month',
      description: "The perfect plan if you're just getting started with our product.",
      features: [
        { text: '25 products' },
        { text: 'Up to 10,000 subscribers' },
        { text: 'Advanced analytics' },
        { text: '24-hour support response time' },
      ],
      buttonText: 'Get started today',
    },
  ];

  isDropdownOpen = false;

  get routes(): Route[] {
    const baseItems = [
      { path: '/profile', label: 'Your Profile' },
      { path: '/settings', label: 'Settings' },
    ];

    if (this.authService.isAuthenticated) {
      return [
        ...baseItems,
        {
          path: '#',
          label: 'Sign out',
          action: () => this.authService.logOut(),
        },
      ];
    } else {
      return [
        ...baseItems,
        {
          path: '/auth/sign-in',
          label: 'Sign in',
          action: () => void this.router.navigate(['/auth/sign-in']),
        },
      ];
    }
  }
}
