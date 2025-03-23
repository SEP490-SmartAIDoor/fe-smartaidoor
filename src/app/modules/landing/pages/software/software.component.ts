import { Component, ElementRef, OnDestroy, OnInit, ViewChild, inject } from '@angular/core';
import { animate, style, transition, trigger } from '@angular/animations';
import { ThemeService } from 'src/app/core/services/theme.service';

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
    trigger('fadeInUp', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(20px)' }),
        animate('0.6s cubic-bezier(0.35, 0, 0.25, 1)', style({ opacity: 1, transform: 'translateY(0)' })),
      ]),
    ]),
    trigger('fadeIn', [
      transition(':enter', [
        style({ opacity: 0 }),
        animate('0.6s cubic-bezier(0.35, 0, 0.25, 1)', style({ opacity: 1 })),
      ]),
    ]),
  ],
  styles: [
    `
      @keyframes float {
        0% {
          transform: translateY(0px);
        }
        50% {
          transform: translateY(-20px);
        }
        100% {
          transform: translateY(0px);
        }
      }

      @keyframes scroll-down {
        0% {
          transform: translate(-50%, -50%);
          opacity: 0;
        }
        50% {
          transform: translate(-50%, 100%);
          opacity: 1;
        }
        100% {
          transform: translate(-50%, 100%);
          opacity: 0;
        }
      }

      .animate-float {
        animation: float 6s ease-in-out infinite;
      }

      .animate-float-delayed {
        animation: float 6s ease-in-out infinite;
        animation-delay: -3s;
      }

      .animate-scroll-down {
        animation: scroll-down 2s cubic-bezier(0.45, 0, 0.55, 1) infinite;
      }
    `,
  ],
})
export class SoftwareComponent implements OnInit, OnDestroy {
  @ViewChild('gifElement') gifElement?: ElementRef;

  private themeService = inject(ThemeService);
  isGifLoaded = false;
  currentTextIndex = 0;
  private interval: any;

  gifUrl = 'assets/videos/mobile.gif';
  lottieUrl = 'assets/animations/smart-door.lottie';

  heroTexts = ['Kiểm soát cửa văn phòng bạn bằng AI nhận diện FaceID', 'Biến đổi không gian làm việc của bạn'];

  activeTab = 'login';

  tabKeys = ['login', 'face', 'accesslog', 'schedule'];
  // Theme-aware getters
  get isDarkTheme(): boolean {
    return this.themeService.isDark;
  }

  tabs: { [key: string]: TabContent & { image: string } } = {
    login: {
      title: 'Login',
      content: 'This is some random financial information including budgets, forecasts, and expense reports.',
      image: 'assets/images/login.png',
    },
    face: {
      title: 'Alerts & Notifications',
      content: 'Here you can see a summary of alerts such as system messages, warnings, and notifications.',
      image: 'assets/images/face.png',
    },
    accesslog: {
      title: 'Third-Party Integrations',
      content: 'Discover integrations with external platforms. Random info: API connections, data sync, and more.',
      image: 'assets/images/accesslog.png',
    },
    schedule: {
      title: 'Dashboard Statistics',
      content:
        'Random stats: Over 1000 users, 250 transactions today, and a 75% success rate for completed operations.',
      image: 'assets/images/schedule.png',
    },
  };
  ngOnInit(): void {
    this.startTextAnimation();
  }

  ngOnDestroy(): void {
    if (this.interval) {
      clearInterval(this.interval);
    }
  }

  private startTextAnimation(): void {
    this.interval = setInterval(() => {
      this.currentTextIndex = (this.currentTextIndex + 1) % this.heroTexts.length;
    }, 4000);
  }

  onGifLoad(): void {
    this.isGifLoaded = true;
    const gif = this.gifElement?.nativeElement;
    if (gif) {
      gif.style.filter = 'contrast(1.2) brightness(1.1)';
    }
  }

  onTypewritingComplete(): void {
    if (this.currentTextIndex === 0) {
      this.currentTextIndex = 1;
    }
    this.currentTextIndex = 0;
  }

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
