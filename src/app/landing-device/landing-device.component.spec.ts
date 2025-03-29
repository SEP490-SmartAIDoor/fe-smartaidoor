import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LandingDeviceComponent } from './landing-device.component';

describe('LandingDeviceComponent', () => {
  let component: LandingDeviceComponent;
  let fixture: ComponentFixture<LandingDeviceComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LandingDeviceComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LandingDeviceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
