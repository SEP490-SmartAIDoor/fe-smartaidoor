import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EnterpriseManagerComponent } from './enterprise-manager.component';

describe('EnterpriseManagerComponent', () => {
  let component: EnterpriseManagerComponent;
  let fixture: ComponentFixture<EnterpriseManagerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EnterpriseManagerComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EnterpriseManagerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
