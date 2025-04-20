import { Component, HostListener, OnInit } from '@angular/core';

@Component({
  selector: 'app-manager-dashboard',
  templateUrl: './manager.component.html',
})
export class ManagerComponent implements OnInit {
  isMobile = false;
  totalUsers: number = 1250;
  activeStaff: number = 15;
  systemHealth: number = 98;
  pendingTasks: number = 7;

  staffPerformance = [
    {
      name: 'John Doe',
      tasksCompleted: 45,
      successRate: 98,
      status: 'Online',
    },
    {
      name: 'Jane Smith',
      tasksCompleted: 38,
      successRate: 95,
      status: 'Busy',
    },
    {
      name: 'Mike Johnson',
      tasksCompleted: 42,
      successRate: 97,
      status: 'Offline',
    },
  ];

  recentReports = [
    {
      title: 'Monthly Performance Review',
      description: 'Overall system performance has improved by 12% this month',
      date: new Date('2024-01-21'),
    },
    {
      title: 'Security Audit Results',
      description: 'All security protocols are up to date and functioning correctly',
      date: new Date('2024-01-20'),
    },
    {
      title: 'Staff Training Report',
      description: '15 staff members completed advanced security training',
      date: new Date('2024-01-19'),
    },
  ];

  constructor() {}

  ngOnInit(): void {
    this.checkViewport();
  }

  @HostListener('window:resize')
  onResize(): void {
    this.checkViewport();
  }

  private checkViewport(): void {
    this.isMobile = window.innerWidth < 768;
  }
}
