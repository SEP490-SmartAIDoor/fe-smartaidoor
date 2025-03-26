import { AfterViewInit, Directive, ElementRef, HostBinding, Input, Renderer2 } from '@angular/core';

@Directive({
  selector: 'img[app-image-loader]',
  standalone: true,
})
export class ImageLoaderDirective implements AfterViewInit {
  @Input() loadingClass = 'opacity-0';
  @Input() loadedClass = 'opacity-100';
  @Input() transitionDuration = '0.5s';

  @HostBinding('class') initialClass = this.loadingClass;

  constructor(private el: ElementRef, private renderer: Renderer2) {}

  ngAfterViewInit(): void {
    // Thêm lớp mặc định cho hình ảnh
    this.renderer.addClass(this.el.nativeElement, this.loadingClass);
    this.renderer.setStyle(this.el.nativeElement, 'transition', `opacity ${this.transitionDuration} ease-in-out`);

    // Thiết lập sự kiện load
    this.renderer.listen(this.el.nativeElement, 'load', () => {
      // Khi hình ảnh đã tải xong, thay đổi class
      this.renderer.removeClass(this.el.nativeElement, this.loadingClass);
      this.renderer.addClass(this.el.nativeElement, this.loadedClass);
      this.renderer.addClass(this.el.nativeElement, 'loaded');
    });

    // Cũng xử lý trường hợp hình ảnh đã trong cache
    if (this.el.nativeElement.complete) {
      this.renderer.removeClass(this.el.nativeElement, this.loadingClass);
      this.renderer.addClass(this.el.nativeElement, this.loadedClass);
      this.renderer.addClass(this.el.nativeElement, 'loaded');
    }
  }
}
