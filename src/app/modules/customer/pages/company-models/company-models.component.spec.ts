import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CompanyModelsComponent } from './company-models.component';

describe('CompanyModelsComponent', () => {
  let component: CompanyModelsComponent;
  let fixture: ComponentFixture<CompanyModelsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CompanyModelsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CompanyModelsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
