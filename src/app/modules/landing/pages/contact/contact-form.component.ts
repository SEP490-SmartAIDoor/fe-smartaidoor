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
  formUrl?: SafeResourceUrl;
  currentTextIndex = 0;
  private interval: any;

  // Form URLs
  formUrls = {
    primary:
      'https://docs.google.com/forms/d/e/1FAIpQLSfq6GH-feahL_hB2afiHMu7ozJqcIIZRTbudADa7IQkRVNxUQ/viewform?usp=header',
    secondary:
      'https://docs.google.com/forms/d/e/1FAIpQLSfq6GH-feahL_hB2afiHMu7ozJqcIIZRTbudADa7IQkRVNxUQ/viewform?usp=header',
  };

  // Hero texts for the typewriter effect
  heroTexts = ['Liên hệ với chúng tôi để được tư vấn'];

  constructor(private sanitizer: DomSanitizer) {
    // Default to the new form
    this.setFormUrl('secondary');
  }

  setFormUrl(formKey: 'primary' | 'secondary'): void {
    this.formUrl = this.sanitizer.bypassSecurityTrustResourceUrl(this.formUrls[formKey]);
  }
}
