import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { MenuManager } from 'src/app/core/constants/menu-manager';

@Component({
  selector: 'app-manager-layout',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="flex min-h-screen bg-gray-100">
      <!-- Sidebar -->
      <aside class="w-64 bg-slate-800 text-white p-4 flex flex-col">
        <div class="mb-6">
          <h2 class="text-2xl font-bold">Manager Panel</h2>
        </div>

        <!-- Menu lặp -->
        <nav class="space-y-2">
          <ng-container *ngFor="let group of managerMenu">
            <div *ngIf="group.separator" class="border-t border-slate-700 my-2"></div>
            <p class="text-sm text-gray-400 uppercase mb-2" *ngIf="group.group">
              {{ group.group }}
            </p>
            <ng-container *ngFor="let item of group.items">
              <div>
                <a
                  [routerLink]="item.route"
                  routerLinkActive="bg-slate-700"
                  class="block px-3 py-2 rounded-md hover:bg-slate-700 transition"
                >
                  <img
                    *ngIf="item.icon"
                    [src]="item.icon"
                    alt="icon"
                    class="inline-block h-5 w-5 mr-2 align-text-bottom"
                  />
                  {{ item.label }}
                </a>

                <!-- Nếu có children -->
                <div class="ml-6 mt-1" *ngIf="item.children?.length">
                  <a
                    *ngFor="let child of item.children"
                    [routerLink]="child.route"
                    routerLinkActive="text-blue-400"
                    class="block py-1 px-2 text-sm text-gray-200 hover:text-white"
                  >
                    {{ child.label }}
                  </a>
                </div>
              </div>
            </ng-container>
          </ng-container>
        </nav>
      </aside>

      <!-- Main Content -->
      <main class="flex-1 p-6 overflow-auto">
        <router-outlet></router-outlet>
      </main>
    </div>
  `
})
export class ManagerLayoutComponent {
  managerMenu = MenuManager.pages; // <-- import từ manager-menu.ts

  constructor() {}
}
