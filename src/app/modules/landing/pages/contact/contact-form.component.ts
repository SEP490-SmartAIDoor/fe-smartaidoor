import { Component } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

@Component({
  selector: 'app-contact-form',
  templateUrl: './contact-form.component.html',
  styles: [
    `
      :host {
        display: block;
      }

      .iframe-container {
        position: relative;
        overflow: hidden;
        height: 1500px; /* Chiều cao cố định lớn hơn */
        width: 100%;
      }

      iframe {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        border: 0;
      }
    `,
  ],
})
export class ContactFormComponent {
  formUrl: SafeResourceUrl;
  currentTextIndex = 0;
  private interval: any;

  // Hero texts for the typewriter effect
  heroTexts = ['Liên hệ với chúng tôi để được tư vấn'];

  constructor(private sanitizer: DomSanitizer) {
    // Đơn giản hóa URL, loại bỏ các tham số không cần thiết
    const googleFormUrl =
      'https://docs.google.com/forms/d/1hsIu2W2pBMDT6d-RrHFEiaj0aAwS5PyYc0tH3KkILRw/viewform?embedded=true';

    this.formUrl = this.sanitizer.bypassSecurityTrustResourceUrl(googleFormUrl);
  }
}
