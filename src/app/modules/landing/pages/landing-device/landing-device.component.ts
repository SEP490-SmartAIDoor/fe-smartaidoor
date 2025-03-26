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
      image: 'assets/images/raspberryPi5.png',
      title: 'Paspberry Pi 5',
      role: 'Thiết bị chính',
      description: 'Creative and innovative web solutions',
    },
    {
      image:
        'https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=800&w=450',
      title: 'Digital Marketing',
      role: 'Marketing Expert',
      description: 'Strategies for online growth',
    },
    {
      image:
        'https://images.pexels.com/photos/3184306/pexels-photo-3184306.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=800&w=450',
      title: 'Cloud Solutions',
      role: 'System Architect',
      description: 'Scalable and secure infrastructure',
    },
    {
      image:
        'https://images.pexels.com/photos/3184292/pexels-photo-3184292.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=800&w=450',
      title: 'Mobile Development',
      role: 'App Developer',
      description: 'Cross-platform mobile applications',
    },
    {
      image:
        'https://images.pexels.com/photos/3182750/pexels-photo-3182750.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=800&w=450',
      title: 'Data Analytics',
      role: 'Data Scientist',
      description: 'Insights from your business data',
    },
    {
      image:
        'https://images.pexels.com/photos/3184328/pexels-photo-3184328.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=800&w=450',
      title: 'UI/UX Design',
      role: 'Experience Designer',
      description: 'User-centered interface design',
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
      initialSlide: 2,
      speed: 800, // Slightly slower for smoother transitions
      spaceBetween: 30, // Added space between slides
      autoplay: {
        delay: 4000, // Longer delay for better viewing
        disableOnInteraction: false,
      },
      coverflowEffect: {
        rotate: 15, // Slightly more rotation for better 3D effect
        stretch: 0, // Reduced stretch for better center focus
        depth: 200, // Moderate depth for 3D effect
        modifier: 1, // Standard modifier
        slideShadows: false, // No shadows for cleaner look
      },
      navigation: {
        nextEl: '.swiper-button-next',
        prevEl: '.swiper-button-prev',
      },
      pagination: {
        el: '.swiper-pagination',
        clickable: true,
      },
      breakpoints: {
        480: {
          slidesPerView: 1.5,
          spaceBetween: 20,
        },
        768: {
          slidesPerView: 2.5,
          spaceBetween: 30,
        },
        1024: {
          slidesPerView: 3.5, // Show more slides for wider screens
          spaceBetween: 40,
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
}
