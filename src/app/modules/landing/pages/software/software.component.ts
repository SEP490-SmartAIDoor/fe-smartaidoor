import { AfterViewInit, Component, ElementRef, OnDestroy, OnInit, ViewChild, inject } from '@angular/core';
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
export class SoftwareComponent implements OnInit, OnDestroy, AfterViewInit {
  @ViewChild('gifElement') gifElement?: ElementRef;
  @ViewChild('detailSection') detailSection?: ElementRef;

  private themeService = inject(ThemeService);
  isGifLoaded = false;
  currentTextIndex = 0;
  private interval: any;
  private scrollObserver: IntersectionObserver | null = null;
  gifUrl = 'assets/videos/mobile.gif';
  lottieUrl = 'assets/animations/smart-door.lottie';
  isDetailSectionLoaded = false;
  isDetailVisible = false;

  heroTexts = ['Tải ngay ứng dụng của chúng tôi để trải nghiệm tiện ích vượt trội'];

  activeTab = 'login';

  tabKeys = ['login', 'face', 'accesslog', 'schedule'];
  // Theme-aware getters
  get isDarkTheme(): boolean {
    return this.themeService.isDark;
  }

  tabs: { [key: string]: TabContent & { image: string } } = {
    login: {
      title: 'Đăng nhập ',
      content:
        'Truy cập ứng dụng của bạn một cách nhanh chóng và bảo mật: chỉ cần nhập email của bạn, hệ thống sẽ gửi mã xác thực về email để bạn đăng nhập mà không cần mật khẩu. An toàn, tiện lợi và luôn bảo vệ thông tin cá nhân.',
      image: 'assets/images/login.png',
    },
    face: {
      title: 'Đăng ký khuôn mặt',
      content:
        'Đăng ký khuôn mặt của bạn để được cấp quyền sử dụng cửa quét mặt bằng AI trên văn phòng. Quá trình đăng ký nhanh chóng, an toàn và chính xác, giúp bảo mật văn phòng và đảm bảo chỉ những người được ủy quyền mới có thể truy cập.',
      image: 'assets/images/face.png',
    },
    accesslog: {
      title: 'Xem thời gian vào cửa',
      content:
        'Tính năng này cho phép nhân viên theo dõi lịch sử vào của chính mình một cách bảo mật và chi tiết. Bạn có thể xem thời gian vào, đăng ký làm thêm giờ, cũng như tổng thời gian làm việc hàng ngày qua giao diện trực quan. Dữ liệu được cập nhật tự động và chỉ hiển thị riêng cho từng nhân viên, đảm bảo quyền riêng tư và hỗ trợ quản lý thời gian hiệu quả.',
      image: 'assets/images/accesslog.png',
    },
    schedule: {
      title: 'Xem lịch làm việc',
      content:
        'Quản lý lịch làm việc của bạn một cách chi tiết và trực quan với hệ thống lịch thông minh. Tính năng này cho phép bạn xem lịch trình công việc hàng ngày, theo dõi các cuộc họp, sự kiện quan trọng, và thậm chí đăng ký làm thêm giờ.',
      image: 'assets/images/schedule.png',
    },
  };

  isDownloadModalOpen = false;

  // Hàm tải APK
  downloadApk(): void {
    const apkUrl =
      'https://expo.dev/accounts/zienminh/projects/smartdoorai/builds/cc70c96d-64d5-4f8a-8962-60c1fdcb3d11';
    // Tạo một thẻ a tạm thời
    const link = document.createElement('a');
    link.href = apkUrl;
    link.download = 'ADSFO-App.apk';

    // Gắn thẻ vào document, nhấp vào nó, và sau đó xóa nó
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Có thể thêm analytics tracking nếu cần
    // this.analyticsService.trackEvent('download_apk');
  }

  ngOnInit(): void {
    this.startTextAnimation();
  }

  ngAfterViewInit(): void {
    // Set up intersection observer to detect when detail section is visible
    if (this.detailSection) {
      this.setupScrollObserver();
    }
  }

  ngOnDestroy(): void {
    if (this.interval) {
      clearInterval(this.interval);
    }

    // Clean up the observer
    if (this.scrollObserver) {
      this.scrollObserver.disconnect();
    }
  }

  private setupScrollObserver(): void {
    this.scrollObserver = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          // When section becomes visible in viewport
          this.isDetailVisible = true;

          // After the initial fade-in of the title,
          // load the detailed content with a delay
          setTimeout(() => {
            this.isDetailSectionLoaded = true;
          }, 500);

          // Once loaded, we can disconnect the observer
          if (this.scrollObserver) {
            this.scrollObserver.disconnect();
          }
        }
      },
      { threshold: 0.3 }, // Trigger when 30% of the element is visible
    );

    if (this.detailSection) {
      this.scrollObserver.observe(this.detailSection.nativeElement);
    }
  }

  scrollToDetail(): void {
    // First ensure the section is ready to be displayed
    this.isDetailVisible = true;

    // Load the content if not already loaded
    setTimeout(() => {
      this.isDetailSectionLoaded = true;

      // Now scroll to the section
      if (this.detailSection) {
        this.detailSection.nativeElement.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      }
    }, 100);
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
