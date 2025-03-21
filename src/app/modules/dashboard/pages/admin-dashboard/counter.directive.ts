import { Directive, ElementRef, Input, OnChanges, OnInit, SimpleChanges } from '@angular/core';

@Directive({
  selector: '[app-counter]',
  standalone: true,
})
export class CounterDirective implements OnInit, OnChanges {
  @Input('app-counter') appCounter: number = 0;
  @Input() duration: number = 1000; // Thời gian animation, mặc định 1s
  @Input() formatCurrency: boolean = false; // Có định dạng tiền tệ không

  private startValue: number = 0;
  private animationRequest: number | null = null;
  private startTime: number | null = null;

  constructor(private el: ElementRef) {}

  ngOnInit(): void {
    this.startAnimation();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['appCounter']) {
      this.startAnimation();
    }
  }

  private startAnimation(): void {
    this.startValue = 0;

    // Hủy animation trước đó nếu có
    if (this.animationRequest !== null) {
      cancelAnimationFrame(this.animationRequest);
    }

    this.startTime = null;
    this.updateValue();
  }

  private updateValue(timestamp?: number): void {
    if (!this.startTime) {
      this.startTime = timestamp || performance.now();
    }

    const runtime = (timestamp || performance.now()) - this.startTime;
    const progress = Math.min(runtime / this.duration, 1);

    // Sử dụng hàm easeOutQuad để hiệu ứng mượt hơn
    const easeProgress = this.easeOutQuad(progress);

    // Tính toán giá trị hiện tại dựa trên tiến trình
    const currentValue = Math.round(easeProgress * this.appCounter);

    // Hiển thị giá trị
    if (this.formatCurrency) {
      this.el.nativeElement.textContent = this.formatAsCurrency(currentValue);
    } else {
      this.el.nativeElement.textContent = currentValue.toString();
    }

    if (runtime < this.duration) {
      // Tiếp tục animation cho đến khi hết thời gian
      this.animationRequest = requestAnimationFrame((time) => this.updateValue(time));
    } else {
      // Đảm bảo giá trị cuối cùng chính xác
      if (this.formatCurrency) {
        this.el.nativeElement.textContent = this.formatAsCurrency(this.appCounter);
      } else {
        this.el.nativeElement.textContent = this.appCounter.toString();
      }
    }
  }

  // Hàm easing để animation mượt hơn
  private easeOutQuad(t: number): number {
    return t * (2 - t);
  }

  // Định dạng số thành tiền VNĐ
  private formatAsCurrency(value: number): string {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      maximumFractionDigits: 0,
    }).format(value);
  }
}
