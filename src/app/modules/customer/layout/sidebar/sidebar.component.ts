// customer-sidebar.component.ts
import { Component } from '@angular/core';
import { MenuService } from '../services/menu.service';
import { SubMenuItem } from 'src/app/core/models/menu.model';

@Component({
  selector: 'app-customer-sidebar',
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.scss']
})
export class CustomerSidebarComponent {
  constructor(public menuService: MenuService) {}

  toggleSidebar(): void {
    this.menuService.toggleSidebar();
  }

  toggleMenu(item: SubMenuItem): void {
    if (item.children) {
      item.expanded = !item.expanded;
    }
  }
}