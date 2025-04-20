import { Component, OnDestroy, OnInit, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ThemeService } from 'src/app/core/services/theme.service';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { TuiAxes, TuiLineChart, TuiLineChartHint } from '@taiga-ui/addon-charts';
import { TuiAppearance, TuiOption, TuiPoint } from '@taiga-ui/core';
import { TuiContext } from '@taiga-ui/cdk/types';

type TimePeriod = '1d' | '5d' | '1m' | '6m' | '1y';

@Component({
  selector: '[nft-chart-card]',
  templateUrl: './nft-chart-card.component.html',
  standalone: true,
  imports: [CommonModule, AngularSvgIconModule, TuiLineChart, TuiAxes, TuiLineChartHint, TuiAppearance],
  styleUrls: ['./nft-chart-card.component.scss'],
})
export class NftChartCardComponent implements OnInit, OnDestroy {
  selectedPeriod: TimePeriod = '1d';
  primaryColor = '';

  protected readonly value: readonly TuiPoint[] = [
    [50, 50],
    [100, 75],
    [150, 50],
    [200, 150],
    [250, 155],
    [300, 190],
    [350, 90],
  ];

  protected readonly stringify = String;

  protected readonly hintContent = ({ $implicit }: TuiContext<readonly TuiPoint[]>): number => $implicit[0]?.[1] ?? 0;

  readonly periods: TimePeriod[] = ['1d', '5d', '1m', '6m', '1y'];

  readonly yValues = [2100, 3200, 3200, 2400, 2400, 1800, 1800, 2400, 2400, 3200, 3200, 3000, 3000, 3250, 3250];

  readonly tableData = [
    { time: '2:30 PM', price: 2756.26, change: -139.34 },
    { time: '3:10 PM', price: 3207.03, change: 576.24 },
    { time: '3:55 PM', price: 3274.94, change: 124.03 },
  ];

  constructor(private themeService: ThemeService) {
    this.initializeChartData();

    effect(() => {
      this.primaryColor = getComputedStyle(document.documentElement).getPropertyValue('--primary');
      this.primaryColor = this.HSLToHex(this.primaryColor);
    });
  }

  private initializeChartData(): void {
    // Normalize the values for better visualization
    const minValue = Math.min(...this.yValues);
    const maxValue = Math.max(...this.yValues);
  }

  selectPeriod(period: TimePeriod): void {
    this.selectedPeriod = period;
    // Here you would fetch new data based on the period
    this.initializeChartData();
  }

  get isDarkTheme(): boolean {
    return this.themeService.isDark;
  }

  private HSLToHex(color: string): string {
    const colorArray = color.split('%').join('').split(' ');
    const colorHSL = colorArray.map(Number);
    const hsl = {
      h: colorHSL[0],
      s: colorHSL[1],
      l: colorHSL[2],
    };

    const { h, s, l } = hsl;

    const hDecimal = l / 100;
    const a = (s * Math.min(hDecimal, 1 - hDecimal)) / 100;
    const f = (n: number): string => {
      const k = (n + h / 30) % 12;
      const colorValue = hDecimal - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
      return Math.round(255 * colorValue)
        .toString(16)
        .padStart(2, '0');
    };
    return `#${f(0)}${f(8)}${f(4)}`;
  }

  formatCurrency(value: number): string {
    return value.toLocaleString('en-US', {
      style: 'currency',
      currency: 'USD',
    });
  }

  ngOnInit(): void {}

  ngOnDestroy(): void {}
}
