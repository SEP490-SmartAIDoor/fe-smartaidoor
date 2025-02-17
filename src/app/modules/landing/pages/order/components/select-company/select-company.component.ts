import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { CompanyService } from 'src/app/core/services/company.service';
import { Company } from 'src/app/core/models/company.model';

@Component({
  selector: 'app-select-company',
  templateUrl: './select-company.component.html',
  styleUrls: ['./select-company.component.scss'],
})
export class SelectCompanyComponent implements OnInit {
  @Input() organization: any; // Nhận organization từ bước trước
  @Output() companySelected = new EventEmitter<Company>();

  companies: Company[] = [];
  selectedCompany: Company | null = null;
  isLoading = false;
  error: string | null = null;
  showDetailsDialog = false;
  organizationName: string = '';
  companyTypeName: string = '';

  constructor(private companyService: CompanyService) {}

  ngOnInit(): void {
    if (this.organization) {
      this.organizationName = this.organization.organizationName;
      this.loadCompanies();
    }
  }

  loadCompanies(): void {
    this.isLoading = true;
    this.error = null;

    this.companyService.getCompanyByOrganizationId(this.organization.id).subscribe({
      next: (response) => {
        this.companies = response.data;
        this.isLoading = false;
      },
      error: (err) => {
        this.error = 'Lỗi tải danh sách công ty.';
        console.error(err);
        this.isLoading = false;
      },
    });
  }

  selectCompany(company: Company): void {
    this.selectedCompany = company;
    this.companySelected.emit(company);
  }

  viewDetails(company: Company, event: Event): void {
    event.stopPropagation(); // Ngăn chặn sự kiện click chọn công ty
    this.selectedCompany = company;
    // this.companyTypeName = company.companyType || 'Không có thông tin';
    this.showDetailsDialog = true;
  }

  handleDetailsDialogClosed(): void {
    this.showDetailsDialog = false;
    this.selectedCompany = null;
  }
}
