// Thêm vào landing-device.component.ts

import { AfterViewInit, Component, ElementRef, OnDestroy, OnInit, Renderer2 } from '@angular/core';
// Import required Swiper modules
import Swiper, { Autoplay, EffectCoverflow, Navigation, Pagination } from 'swiper';

@Component({
  selector: 'app-landing-device',
  templateUrl: './landing-device.component.html',
  styleUrls: ['./landing-device.component.scss'],
})
export class LandingDeviceComponent implements AfterViewInit, OnDestroy, OnInit {
  carousel3Dswiper: Swiper | undefined;
  currentTextIndex = 0;
  private interval: any;
  private scrollObserver: IntersectionObserver | null = null;

  // Thêm biến để kiểm soát hiển thị carousel
  carouselReady = false;

  // Hero texts for the typewriter effect
  heroTexts = ['Tích hợp IoT: Xây dựng hệ sinh thái cửa quét mặt AI cho văn phòng.'];

  slides = [
    {
      id: 'device-raspberry-pi-5',
      image: 'assets/images/IoT/raspberryPi5.png',
      title: 'Raspberry Pi 5',
      role: 'Thiết bị chính',
    },
    {
      id: 'device-camera-5mp-raspberry-pi',
      image: 'assets/images/IoT/camera.jpg',
      title: 'Camera 5MP Raspberry Pi',
      role: 'Thiết bị chính',
    },
    {
      id: 'device-nguon-raspberry',
      image: 'assets/images/IoT/nguonRaspberry.jpg',
      title: 'Nguồn chính hãng Raspberry Pi 5 USB-C PD (Power Delivery) 27W',
      role: 'Thiết bị chính',
    },
    {
      id: 'device-mang-hinh-lcd',
      image: 'assets/images/IoT/manghinhLCD.jpg',
      title: 'LCD (B) 5inch 800x480 HDMI Cảm Ứng Điện Trở',
      role: 'Thiết bị chính',
    },
    {
      id: 'device-the-nho-32gb',
      image: 'assets/images/IoT/thenho.jpg',
      title: 'Thẻ nhớ Micro SDHC Sandisk 32GB Class10 Ultra',
      role: 'Thiết bị chính',
    },
    {
      id: 'device-hop-raspberry-pi',
      image: 'assets/images/IoT/hopRaspberry.jpg',
      title: 'Hộp Raspberry Pi 5 Vỏ Nhôm Có Quạt Tản Nhiệt',
      role: 'Thiết bị chính',
    },
  ];
  constructor(private el: ElementRef, private renderer: Renderer2) {}

  ngOnInit(): void {
    this.startTextAnimation();
    this.preloadImages();
  }

  ngAfterViewInit(): void {
    // Ensure modules are registered
    Swiper.use([Navigation, Pagination, Autoplay, EffectCoverflow]);

    // Khởi tạo Swiper sau khi DOM & hình ảnh đã sẵn sàng
    this.initSwiperWhenReady();

    // Thiết lập Intersection Observer để theo dõi khi cuộn
    this.setupScrollAnimations();
  }

  ngOnDestroy(): void {
    if (this.carousel3Dswiper) {
      this.carousel3Dswiper.destroy(true, true);
    }
    window.removeEventListener('resize', this.handleResize.bind(this));

    // Clear the text animation interval
    if (this.interval) {
      clearInterval(this.interval);
    }

    // Ngắt kết nối Intersection Observer
    if (this.scrollObserver) {
      this.scrollObserver.disconnect();
    }
  }

  // Thiết lập animation khi cuộn
  setupScrollAnimations(): void {
    // Kiểm tra xem trình duyệt có hỗ trợ IntersectionObserver không
    if ('IntersectionObserver' in window) {
      this.scrollObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            // Nếu phần tử trong tầm nhìn
            if (entry.isIntersecting) {
              // Thêm class 'visible' vào phần tử
              this.renderer.addClass(entry.target, 'visible');

              // Nếu phần tử là thiết bị, kích hoạt animation cho các phần tử con
              if (entry.target.id.startsWith('device-')) {
                // Tìm tất cả phần tử con có class animation
                const animatedElements = entry.target.querySelectorAll(
                  '.fade-in, .fade-in-up, .fade-in-right, .fade-in-left',
                );

                // Thêm delay cho mỗi phần tử để tạo hiệu ứng lần lượt
                animatedElements.forEach((el, index) => {
                  setTimeout(() => {
                    this.renderer.addClass(el, 'animate');
                  }, index * 100); // 100ms delay giữa mỗi phần tử
                });

                // Thêm đoạn này để kích hoạt animation cho các phần tử <li> trong danh sách
                const listItems = entry.target.querySelectorAll('ul li');
                listItems.forEach((item, index) => {
                  setTimeout(() => {
                    this.renderer.addClass(item, 'visible');
                  }, 500 + index * 100); // Thêm delay cho phần tử danh sách sau khi phần tử chính đã hiển thị
                });
              }

              // Ngừng theo dõi phần tử này sau khi đã hiện animation
              this.scrollObserver?.unobserve(entry.target);
            }
          });
        },
        {
          root: null, // Viewport
          threshold: 0.2, // Hiệu ứng kích hoạt khi 20% phần tử hiển thị
          rootMargin: '0px 0px -10% 0px', // Kích hoạt sớm hơn một chút
        },
      );

      // Đăng ký tất cả các phần tử cần animation
      setTimeout(() => {
        // Quan sát tất cả các phần tử thiết bị
        const deviceElements = document.querySelectorAll(
          '#device-raspberry-pi-5, #device-camera-5mp-raspberry-pi, #device-nguon-raspberry, #device-mang-hinh-lcd, #device-the-nho-32gb, #device-hop-raspberry-pi',
        );
        deviceElements.forEach((el) => {
          this.scrollObserver?.observe(el);
        });

        // Thêm các phần tử khác cần animation
        const otherElements = document.querySelectorAll(
          '.fade-in:not([class*="device-"]), .fade-in-up:not([class*="device-"])',
        );
        otherElements.forEach((el) => {
          this.renderer.addClass(el, 'animate');
        });
      }, 500);
    } else {
      // Fallback cho trình duyệt không hỗ trợ IntersectionObserver
      // Thêm class 'animate' vào tất cả các phần tử
      const animatedElements = document.querySelectorAll('.fade-in, .fade-in-up, .fade-in-right, .fade-in-left');
      animatedElements.forEach((el) => {
        this.renderer.addClass(el, 'animate');
      });
    }
  }

  // Preload images to avoid flicker on carousel initialization
  private preloadImages(): void {
    // Preload all carousel images
    this.slides.forEach((slide) => {
      const img = new Image();
      img.onload = (): void => {
        // Không cần đếm, chỉ muốn tải trước
      };
      img.src = slide.image;
    });
  }

  private initSwiperWhenReady(): void {
    // Delay initialization để DOM được render hoàn chỉnh
    setTimeout(() => {
      this.initSwiper();
      window.addEventListener('resize', this.handleResize.bind(this));

      // Đặt carouselReady = true sau khi đã khởi tạo
      setTimeout(() => {
        this.setCarouselReady();
      }, 300);
    }, 800);
  }

  private startTextAnimation(): void {
    this.interval = setInterval(() => {
      this.currentTextIndex = (this.currentTextIndex + 1) % this.heroTexts.length;
    }, 4000);
  }

  onTypewritingComplete(): void {
    if (this.currentTextIndex === 0) {
      this.currentTextIndex = 1;
    }
    this.currentTextIndex = 0;
  }

  initSwiper(): void {
    this.carousel3Dswiper = new Swiper('.carousel-3D-swiper', {
      loop: true,
      effect: 'coverflow',
      grabCursor: true,
      centeredSlides: true,
      slidesPerView: 'auto',
      initialSlide: 0,
      speed: 700,
      spaceBetween: 10,
      autoplay: {
        delay: 4000,
        disableOnInteraction: false,
        pauseOnMouseEnter: true,
      },
      coverflowEffect: {
        rotate: 8,
        stretch: 0,
        depth: 250,
        modifier: 1.8,
        slideShadows: false,
      },
      navigation: {
        nextEl: '.swiper-button-next',
        prevEl: '.swiper-button-prev',
      },
      pagination: {
        el: '.swiper-pagination',
        clickable: true,
        dynamicBullets: true,
        dynamicMainBullets: 3,
      },
      keyboard: {
        enabled: true,
      },
      a11y: {
        enabled: true,
        prevSlideMessage: 'Thiết bị trước',
        nextSlideMessage: 'Thiết bị tiếp theo',
      },
      breakpoints: {
        320: {
          slidesPerView: 1.2,
          coverflowEffect: {
            depth: 100,
            modifier: 1.2,
          },
        },
        480: {
          slidesPerView: 1.8,
          spaceBetween: 15,
        },
        768: {
          slidesPerView: 2.2,
          spaceBetween: 20,
        },
        1024: {
          slidesPerView: 2.5,
          spaceBetween: 30,
        },
      },
      on: {
        slideChange: (): void => {
          setTimeout(() => {
            const activeSlide = this.el.nativeElement.querySelector('.swiper-slide-active');
            if (activeSlide) {
              this.renderer.addClass(activeSlide, 'slide-active-highlighted');
            }
          }, 50);
        },
        slideChangeTransitionEnd: (): void => {
          const allSlides = this.el.nativeElement.querySelectorAll('.swiper-slide:not(.swiper-slide-active)');
          allSlides.forEach((slide: HTMLElement) => {
            this.renderer.removeClass(slide, 'slide-active-highlighted');
          });
        },
        init: (): void => {
          setTimeout(() => {
            const activeSlide = this.el.nativeElement.querySelector('.swiper-slide-active');
            if (activeSlide) {
              this.renderer.addClass(activeSlide, 'slide-active-highlighted');
            }
          }, 100);
        },
      },
    });
  }

  private setCarouselReady(): void {
    this.carouselReady = true;
    this.renderer.addClass(this.el.nativeElement, 'carousel-ready');

    const slideImages = this.el.nativeElement.querySelectorAll('.swiper-slide img');
    slideImages.forEach((img: HTMLImageElement) => {
      if (img.complete) {
        this.renderer.addClass(img, 'loaded');
      } else {
        this.renderer.listen(img, 'load', () => {
          this.renderer.addClass(img, 'loaded');
        });
      }
    });

    setTimeout(() => {
      if (this.carousel3Dswiper) {
        this.carousel3Dswiper.update();
      }
    }, 100);
  }

  handleResize(): void {
    if (this.carousel3Dswiper) {
      this.carousel3Dswiper.update();
    }
  }

  // Phương thức này được gọi khi người dùng nhấp vào liên kết "Chi tiết"
  scrollToDetails(id: string): void {
    const element = document.getElementById(id);

    if (element) {
      // Cuộn đến phần tử
      element.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });

      // Thêm hiệu ứng nhấp nháy để thu hút sự chú ý
      this.renderer.addClass(element, 'highlight-attention');

      // Xóa hiệu ứng sau 1.5 giây
      setTimeout(() => {
        this.renderer.removeClass(element, 'highlight-attention');
      }, 1500);
    }
  }
}
