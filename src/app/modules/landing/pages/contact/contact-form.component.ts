import { Component, OnInit } from '@angular/core';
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
        height: 1200px;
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
export class ContactFormComponent implements OnInit {
  formUrl: SafeResourceUrl;
  activeForm: 'primary' | 'secondary' = 'primary'; // Track the active form

  // Form URLs
  formUrls = {
    primary:
      'https://docs.google.com/forms/d/e/1FAIpQLSebkxfV-cM9RHhz3bdtgE2B5TACkjXgfQTuUjA6KrFQyZNAoQ/viewform?embedded=true',
    secondary: 'https://docs.google.com/forms/d/1k8JKnxvJbRTNlhtCe5lCrTTgn7zFkNWbMS7QmxNQW4k/viewform?embedded=true',
  };

  constructor(private sanitizer: DomSanitizer) {
    // Initialize with a default form
    this.formUrl = this.sanitizer.bypassSecurityTrustResourceUrl(this.formUrls.primary);
  }

  ngOnInit(): void {
    // Set default form on initialization
    this.setFormUrl('primary');
  }

  setFormUrl(formKey: 'primary' | 'secondary'): void {
    this.activeForm = formKey; // Update the active form
    this.formUrl = this.sanitizer.bypassSecurityTrustResourceUrl(this.formUrls[formKey]);
  }
}
