import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FaceApprovalComponent } from './face-approval.component';

describe('FaceApprovalComponent', () => {
  let component: FaceApprovalComponent;
  let fixture: ComponentFixture<FaceApprovalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FaceApprovalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FaceApprovalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
