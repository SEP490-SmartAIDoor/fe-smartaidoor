// landing-device.component.ts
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

  // Thêm biến để kiểm soát hiển thị carousel
  carouselReady = false;

  // Hero texts for the typewriter effect
  heroTexts = ['Tích hợp IoT: Xây dựng hệ sinh thái cửa quét mặt AI cho văn phòng.'];

  slides = [
    {
      image: 'assets/images/IoT/raspberryPi5.png',
      title: 'Raspberry Pi 5',
      role: 'Thiết bị chính',
      description: 'Creative and innovative web solutions',
    },
    {
      image: 'assets/images/IoT/camera.jpg',
      title: 'Camera 5MP Raspberry Pi',
      role: 'Thiết bị chính',
      description: 'Strategies for online growth',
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
    // Delay dài hơn để đảm bảo mọi thứ đã sẵn sàng
    setTimeout(() => {
      this.initSwiper();
      window.addEventListener('resize', this.handleResize.bind(this));

      // Đặt carouselReady = true sau khi đã khởi tạo
      setTimeout(() => {
        this.setCarouselReady();
      }, 300); // Đợi thêm một chút nữa để đảm bảo Swiper đã sẵn sàng hoàn toàn
    }, 800); // Delay dài hơn 300ms -> 800ms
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
      spaceBetween: 10, // Giảm khoảng cách để các slide gần nhau hơn
      autoplay: {
        delay: 4000,
        disableOnInteraction: false,
        pauseOnMouseEnter: true, // Tạm dừng khi hover
      },
      coverflowEffect: {
        rotate: 8, // Giảm góc xoay để nhìn rõ hơn
        stretch: 0,
        depth: 250, // Tăng độ sâu
        modifier: 1.8, // Tăng hiệu ứng phối cảnh
        slideShadows: false, // Tắt shadow mặc định của Swiper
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
        enabled: true, // Cho phép điều khiển bằng bàn phím
      },
      a11y: {
        enabled: true, // Hỗ trợ accessibility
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
          slidesPerView: 2.5, // Hiển thị 2.5 slide thay vì 3.5 để slide giữa nổi bật hơn
          spaceBetween: 30,
        },
      },
      on: {
        slideChange: (): void => {
          // Custom transition cho slide active
          setTimeout(() => {
            const activeSlide = this.el.nativeElement.querySelector('.swiper-slide-active');
            if (activeSlide) {
              // Thêm class đặc biệt cho slide active
              this.renderer.addClass(activeSlide, 'slide-active-highlighted');
            }
          }, 50);
        },
        slideChangeTransitionEnd: (): void => {
          // Xóa class highlight từ tất cả non-active slides
          const allSlides = this.el.nativeElement.querySelectorAll('.swiper-slide:not(.swiper-slide-active)');
          allSlides.forEach((slide: HTMLElement) => {
            this.renderer.removeClass(slide, 'slide-active-highlighted');
          });
        },
        init: (): void => {
          // Khi Swiper khởi tạo, highlight slide active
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

    // Thêm class carousel-ready vào host element để kích hoạt các hiệu ứng CSS
    this.renderer.addClass(this.el.nativeElement, 'carousel-ready');

    // Đánh dấu từng hình ảnh đã tải xong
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

    // Cập nhật Swiper sau khi đã thiết lập các hiệu ứng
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
  scrollToDetails(title: string): void {
    // Tạo id dựa trên tiêu đề
    const id = this.createIdFromTitle(title);

    // Tìm phần tử có id tương ứng
    const element = document.getElementById(id);

    if (element) {
      // Cuộn đến phần tử với hiệu ứng mượt mà
      element.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }
  }
  private createIdFromTitle(title: string): string {
    // Chuyển đổi tiêu đề thành ID hợp lệ
    // Loại bỏ dấu, khoảng trắng và chuyển thành chữ thường
    return (
      'device-' +
      title
        .toLowerCase()
        .replace(/[^\w\s-]/g, '') // Loại bỏ ký tự đặc biệt
        .replace(/[\s_-]+/g, '-') // Thay thế khoảng trắng bằng dấu gạch ngang
        .replace(/^-+|-+$/g, '')
    ); // Loại bỏ dấu gạch ngang ở đầu và cuối
  }
}
