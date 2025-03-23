import { Component, OnInit } from '@angular/core';
import { animate, style, transition, trigger } from '@angular/animations';

interface TabContent {
  title: string;
  content: string;
}

@Component({
  selector: 'app-software',
  templateUrl: './software.component.html',
  styleUrls: ['./software.component.scss'],
  animations: [
    trigger('fadeInFromTop', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(-50px)' }),
        animate('2s ease-out', style({ opacity: 1, transform: 'translateY(0)' })),
      ]),
    ]),
    trigger('fadeInFromRight', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateX(50px)' }),
        animate('2s ease-out', style({ opacity: 1, transform: 'translateX(0)' })),
      ]),
    ]),
    trigger('fadeInFromLeft', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateX(-50px)' }),
        animate('2s ease-out', style({ opacity: 1, transform: 'translateX(0)' })),
      ]),
    ]),
    trigger('fadeInFromBottom', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(50px)' }),
        animate('1s ease-out', style({ opacity: 1, transform: 'translateY(0)' })),
      ]),
    ]),
    trigger('fadeChange', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateX(100%)' }), // Bắt đầu từ phải
        animate('0.8s ease-out', style({ opacity: 1, transform: 'translateX(0)' })), // Di chuyển vào từ phải
      ]),
      transition(':leave', [
        animate('1s ease-in', style({ opacity: 0, transform: 'translateX(-100%)' })), // Di chuyển ra sang trái
      ]),
    ]),
  ],
})
export class SoftwareComponent implements OnInit {
  ngOnInit(): void {}
  activeTab = 'login';

  tabKeys = ['login', 'face', 'accesslog', 'schedule'];

  tabs: { [key: string]: TabContent & { image: string } } = {
    login: {
      title: 'Financial Overview',
      content: 'This is some random financial information including budgets, forecasts, and expense reports.',
      image: 'assets/images/hinh-nen.jpg', // Ảnh dành cho tab Finances
    },
    face: {
      title: 'Alerts & Notifications',
      content: 'Here you can see a summary of alerts such as system messages, warnings, and notifications.',
      image: 'assets/images/img-01.jpg', // Ảnh dành cho tab Alerts
    },
    accesslog: {
      title: 'Third-Party Integrations',
      content: 'Discover integrations with external platforms. Random info: API connections, data sync, and more.',
      image: 'assets/images/img-02.jpg', // Ảnh dành cho tab Integrations
    },
    schedule: {
      title: 'Dashboard Statistics',
      content:
        'Random stats: Over 1000 users, 250 transactions today, and a 75% success rate for completed operations.',
      image: 'assets/images/img-03.jpg', // Ảnh dành cho tab Stats
    },
  };

  switchTab(tab: string): void {
    if (this.activeTab !== tab) {
      // Ẩn tab cũ (với độ trễ 300ms để hiệu ứng fadeChange có thể chạy)
      this.activeTab = '';
      setTimeout(() => {
        this.activeTab = tab;
      }, 1000); // Độ trễ 300ms
    }
  }

  isActive(tab: string): boolean {
    return this.activeTab === tab;
  }

  handleKeydown(event: KeyboardEvent, tab: string): void {
    if (event.key === 'Enter' || event.key === ' ') {
      this.switchTab(tab);
    }
  }
}
