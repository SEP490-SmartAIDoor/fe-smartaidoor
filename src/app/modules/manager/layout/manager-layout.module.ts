import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';
import { TuiRepeatTimes } from '@taiga-ui/cdk';
import { TuiButton, TuiDialog, TuiLabel, TuiPopup, TuiRoot, TuiTextfield, TuiTitle } from '@taiga-ui/core';
import { TuiDrawer } from '@taiga-ui/kit';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { ManagerLayoutRoutingModule } from './manager-layout-routing.module';
import { ManagerSidebarComponent } from '../sidebar/sidebar.component';
import { ManagerNavbarComponent } from '../navbar/navbar.component';
import { ManagerLayoutComponent } from './manager-layout.component';
import { ManagerSidebarSubmenuComponent } from '../sidebar-submenu/sidebar-submenu.component';

@NgModule({
  declarations: [ManagerLayoutComponent, ManagerSidebarComponent, ManagerNavbarComponent, ManagerSidebarComponent, ManagerSidebarSubmenuComponent],
  imports: [
    CommonModule,
    ManagerLayoutRoutingModule,
    RouterModule,
    TuiDrawer,
    TuiPopup,
    TuiButton,
    TuiLabel,
    TuiTitle,
    TuiTextfield as any,
    ReactiveFormsModule,
    TuiPopup,
    TuiRoot,
    TuiDialog,
    TuiRepeatTimes,
    AngularSvgIconModule.forRoot(),
  ],
})
export class ManagerLayoutModule {}
