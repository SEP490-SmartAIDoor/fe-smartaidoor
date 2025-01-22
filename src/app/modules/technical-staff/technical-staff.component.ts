import { Component } from '@angular/core';

@Component({
  selector: 'app-technical-dashboard',
  standalone: true,
  imports: [],
  templateUrl: './technical-staff.component.html'
})
export class TechnicalDashboardComponent  {
  activeDevices: number = 48;
  pendingMaintenance: number = 5;
  alerts: number = 2;

  recentActivities = [
    {
      description: 'Device AI-CAM-001 maintenance completed',
      timestamp: new Date('2024-01-22T10:30:00')
    },
    {
      description: 'New device AI-CAM-005 installed',
      timestamp: new Date('2024-01-22T09:15:00')
    },
    {
      description: 'Alert: Device AI-CAM-003 requires attention',
      timestamp: new Date('2024-01-22T08:45:00')
    }
  ];

  constructor() { }
}
