import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AccessLogCompanyComponent } from './access-log-company.component';

describe('AccessLogCompanyComponent', () => {
  let component: AccessLogCompanyComponent;
  let fixture: ComponentFixture<AccessLogCompanyComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AccessLogCompanyComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AccessLogCompanyComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
