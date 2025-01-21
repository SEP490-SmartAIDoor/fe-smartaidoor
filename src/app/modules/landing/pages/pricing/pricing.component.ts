import { ChangeDetectionStrategy, Component } from '@angular/core';

export interface Feature {
  text: string;
}

export interface PricingPlan {
  tier: string;
  price: string;
  period: string;
  description: string;
  features: Feature[];
  buttonText: string;
  isPopular?: boolean;
}

export interface PricingTableData {
  tier: string;
  price: string;
  period: string;
  features: string[];
}

@Component({
  selector: 'app-pricing',
  templateUrl: './pricing.component.html',
  styleUrl: './pricing.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PricingComponent {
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

  protected readonly tableData: PricingTableData[] = [
    {
      tier: 'Small',
      price: '4,025,000₫',
      period: 'month',
      features: [
        '25 products',
        'Up to 10,000 subscribers',
        'Advanced analytics',
        '24-hour support response time'
      ]
    },
    {
      tier: 'Medium',
      price: '16,700,000₫',
      period: 'month',
      features: [
        '25 products',
        'Up to 10,000 subscribers',
        'Advanced analytics',
        '24-hour support response time'
      ]
    },
    {
      tier: 'Large',
      price: '30,600,000₫',
      period: 'month',
      features: [
        'Unlimited products',
        'Unlimited subscribers',
        'Advanced analytics',
        'Dedicated support representative',
        'Marketing automations',
        'Custom integrations'
      ]
    }
  ];

  protected readonly columns = ['tier', 'price', 'period', 'features'];
}
