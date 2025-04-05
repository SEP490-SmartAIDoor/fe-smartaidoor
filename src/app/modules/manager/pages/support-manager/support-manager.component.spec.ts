import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SupportManagerComponent } from './support-manager.component';

describe('SupportManagerComponent', () => {
  let component: SupportManagerComponent;
  let fixture: ComponentFixture<SupportManagerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SupportManagerComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SupportManagerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
