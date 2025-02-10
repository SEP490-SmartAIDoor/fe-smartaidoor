import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { MenuManager } from 'src/app/core/constants/menu-manager';

@Component({
  selector: 'app-manager-layout',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="flex min-h-screen bg-white dark:bg-black">
      <!-- Sidebar -->
      <aside class="w-64 bg-white dark:bg-black text-black dark:text-white p-4 flex flex-col">
        <div class="mb-6">
          <h2 class="text-2xl font-bold">Menu</h2>
        </div>
        <!-- Menu Items -->
        <nav class="space-y-2">
          <ng-container *ngFor="let group of managerMenu">
            <!-- Nếu có separator -->
            <div *ngIf="group.separator" class="border-t border-gray-300 dark:border-gray-700 my-2"></div>
            <!-- Nếu có tiêu đề nhóm -->
            <p class="text-sm text-gray-500 dark:text-gray-400 uppercase mb-2" *ngIf="group.group">
              {{ group.group }}
            </p>
            <ng-container *ngFor="let item of group.items">
              <div>
                <a
                  [routerLink]="item.route"
                  routerLinkActive="bg-gray-200 dark:bg-gray-700"
                  class="block px-3 py-2 rounded-md transition hover:bg-gray-200 dark:hover:bg-gray-700 text-black dark:text-white"
                >
                  <img
                    *ngIf="item.icon"
                    [src]="item.icon"
                    alt="icon"
                    class="inline-block h-5 w-5 mr-2 align-text-bottom dark:invert"
                  />
                  {{ item.label }}
                </a>
                <!-- Nếu có children -->
                <div class="ml-6 mt-1" *ngIf="item.children?.length">
                  <a
                    *ngFor="let child of item.children"
                    [routerLink]="child.route"
                    routerLinkActive="text-blue-500 dark:text-blue-300"
                    class="block py-1 px-2 text-sm text-gray-600 dark:text-gray-300 hover:text-black dark:hover:text-white"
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
      <main class="flex-1 p-6 overflow-auto bg-white dark:bg-my-dark-gray text-black dark:text-white">
        <router-outlet></router-outlet>
      </main>
    </div>
  `
})
export class ManagerLayoutComponent {
  managerMenu = MenuManager.pages;

  constructor() {}
}
