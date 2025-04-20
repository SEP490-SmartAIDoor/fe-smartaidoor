import { ComponentFixture, TestBed } from '@angular/core/testing';

import { OvertimeApprovalComponent } from './overtime-approval.component';

describe('OvertimeApprovalComponent', () => {
  let component: OvertimeApprovalComponent;
  let fixture: ComponentFixture<OvertimeApprovalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OvertimeApprovalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(OvertimeApprovalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
