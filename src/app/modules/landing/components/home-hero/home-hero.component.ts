import { Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { animate, style, transition, trigger } from '@angular/animations';

@Component({
  selector: 'app-home-hero',
  templateUrl: './home-hero.component.html',
  animations: [
    trigger('fadeInUp', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(20px)' }),
        animate('0.5s ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ])
    ]),
    trigger('fadeIn', [
      transition(':enter', [
        style({ opacity: 0 }),
        animate('0.5s ease-out', style({ opacity: 1 }))
      ])
    ])
  ]
})
export class HomeHeroComponent implements OnInit, OnDestroy {
  @ViewChild('gifElement') gifElement?: ElementRef;
  isGifLoaded = false;
  currentTextIndex = 0;
  private interval: any;

  gifUrl = 'assets/videos/animation.gif';

  heroTexts = [
    'Building the Future',
    'Artifacial Intelligence Service',
    'Modernize Your Offices'
  ];

  constructor() {}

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
    }, 3000);
  }

  onGifLoad(): void {
    this.isGifLoaded = true;
    const gif = this.gifElement?.nativeElement;
    if (gif) {
      // Optional: Add any additional styling or filters here
      gif.style.filter = 'contrast(1.1) brightness(1.05)';
    }
  }
}