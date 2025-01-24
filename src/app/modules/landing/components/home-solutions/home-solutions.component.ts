import { Component } from '@angular/core';

@Component({
  selector: 'app-home-solutions',
  templateUrl: './home-solutions.component.html',
  styleUrl: './home-solutions.component.scss'
})
export class HomeSolutionsComponent {
  solutions = [
    {
      title: 'AI-Powered Access Control',
      description: 'Advanced facial recognition and machine learning for seamless, secure office access management',
      icon: 'brain',
      features: [
        'Real-time facial recognition',
        'Deep learning algorithms',
        'Anti-spoofing technology',
        'Behavioral pattern analysis'
      ]
    },
    {
      title: 'Smart Facial Recognition',
      description: 'Next-generation facial detection and authentication system with AI-driven security features',
      icon: 'scan-face',
      features: [
        '3D face mapping',
        'Mask detection',
        'Multi-point verification',
        'Identity management'
      ]
    },
    {
      title: 'Intelligent Attendance',
      description: 'AI-enhanced attendance tracking system with automated monitoring and analytics',
      icon: 'activity',
      features: [
        'Automated presence detection',
        'AI attendance verification',
        'Real-time analytics dashboard',
        'Integration with HR systems'
      ]
    }
  ];
}