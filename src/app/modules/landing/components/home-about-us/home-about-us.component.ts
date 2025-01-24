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
      label: 'Years Experience',
      icon: 'calendar',
    },
    {
      value: '500+',
      label: 'Clients Worldwide',
      icon: 'building',
    },
    {
      value: '99.9%',
      label: 'System Uptime',
      icon: 'activity',
    },
    {
      value: '24/7',
      label: 'Support Available',
      icon: 'headphones',
    },
  ];

  team = [
    {
      name: 'Sarah Chen',
      role: 'Chief Technology Officer',
      image: '/assets/avatars/avt-01.jpg',
      description: 'Expert in AI and security systems with 15+ years experience',
    },
    {
      name: 'Michael Rodriguez',
      role: 'Head of Product Development',
      image: '/assets/avatars/avt-01.jpg',
      description: 'Specializes in biometric systems and access control solutions',
    },
    {
      name: 'Emma Watson',
      role: 'Security Solutions Architect',
      image: '/assets/avatars/avt-01.jpg',
      description: 'Leading expert in enterprise security architecture',
    },
  ];
}
