import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';
import { finalize } from 'rxjs/operators';
import { AuthenticationService } from 'src/app/core/services/authentication.service';
import { UserService } from 'src/app/core/services/user.service';
import { ChangePasswordRequest } from 'src/app/core/models/change-password-request';
import { UpdateUserRequest } from 'src/app/modules/uikit/pages/table/model/requests/update-user-request';
import { Users } from 'src/app/modules/uikit/pages/table/model/users.model';
import { BaseResponse } from 'src/app/core/models/base-response.model';
import { UserDetailResponse } from 'src/app/modules/uikit/pages/table/model/responses/user-response';
import { toast } from 'ngx-sonner';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss'],
})
export class ProfileComponent implements OnInit, OnDestroy {
  user: Users | null = null;
  userId: string = '';
  isCurrentUser: boolean = true;
  isAdmin: boolean = false;
  activeTab: string = 'personal';
  editMode: boolean = false;
  loading: boolean = false;
  pwdLoading: boolean = false;
  errorMessage: string = '';
  successMessage: string = '';

  profileForm!: FormGroup;
  passwordForm!: FormGroup;

  private subscriptions: Subscription[] = [];

  tabs = [
    { id: 'personal', label: 'Thông tin cá nhân' },
    { id: 'security', label: 'Bảo mật' },
  ];

  constructor(private fb: FormBuilder, private authService: AuthenticationService, private userService: UserService) {}

  ngOnInit(): void {
    // Lấy thông tin người dùng hiện tại từ dịch vụ xác thực
    this.user = this.authService.currentUserValue;
    if (this.user && this.user.userId) {
      this.userId = this.user.userId;
      this.loadUserData();
    } else {
      console.error('Không tìm thấy ID người dùng');
      toast.error('Thông tin người dùng không tìm thấy');
    }

    // Kiểm tra nếu người dùng có vai trò admin
    const role = this.authService.getRoleFromToken();
    this.isAdmin = role === 'ADMIN';

    this.initForms();
  }

  ngOnDestroy(): void {
    // Hủy đăng ký các subscription để tránh rò rỉ bộ nhớ
    this.subscriptions.forEach((sub) => sub.unsubscribe());
  }

  loadUserData(): void {
    this.loading = true;
    const sub = this.userService.getUserById(this.userId).subscribe({
      next: (response: BaseResponse<UserDetailResponse>) => {
        if (response.success && response.data) {
          // Map dữ liệu API sang mô hình người dùng
          const userData = response.data;

          if (this.user) {
            this.user = {
              ...this.user,
              personName: userData.personName,
              email: userData.email,
              phoneNumber: userData.phoneNumber,
              dob: userData.dateOfBirth ? new Date(userData.dateOfBirth) : null,
              gender: userData.gender,
              role: userData.userRoles?.length ? userData.userRoles[0].roleName : '',
              address: userData.address,
              isActived: userData.isActive,
            };
          }

          // Cập nhật biểu mẫu với dữ liệu mới
          this.initForms();
        } else {
          this.errorMessage = response.message || 'Không tải được thông tin người dùng';
          toast.error(this.errorMessage);
        }
        this.loading = false;
      },
      error: (err) => {
        console.error('Không tải được thông tin người dùng', err);
        this.errorMessage = err.message || 'Không tải được thông tin người dùng';
        toast.error(this.errorMessage);
        this.loading = false;
      },
    });

    this.subscriptions.push(sub);
  }

  initForms(): void {
    this.profileForm = this.fb.group({
      personName: [this.user?.personName, Validators.required],
      email: [{ value: this.user?.email, disabled: true }, [Validators.required, Validators.email]],
      phoneNumber: [this.user?.phoneNumber, [Validators.required, Validators.pattern(/^(0[3|4|5|7|8|9])[0-9]{8}$/)]],
      dob: [this.user?.dob ? new Date(this.user.dob).toISOString().split('T')[0] : null],
      gender: [this.user?.gender],
      role: [{ value: this.user?.role, disabled: true }],
      address: [this.user?.address],
    });

    this.passwordForm = this.fb.group(
      {
        oldPassword: ['', Validators.required],
        newPassword: ['', [Validators.required, Validators.minLength(8)]],
        confirmNewPassword: ['', Validators.required],
      },
      { validators: this.passwordMatchValidator },
    );
  }

  passwordMatchValidator(group: FormGroup): { [key: string]: boolean } | null {
    const newPassword = group.get('newPassword')?.value;
    const confirmNewPassword = group.get('confirmNewPassword')?.value;

    return newPassword === confirmNewPassword ? null : { passwordMismatch: true };
  }

  getUserInitials(): string {
    if (!this.user?.personName) return 'U';

    const names = this.user.personName.split(' ');
    if (names.length === 1) return names[0].charAt(0).toUpperCase();

    return (names[0].charAt(0) + names[names.length - 1].charAt(0)).toUpperCase();
  }

  saveProfile(): void {
    if (this.profileForm.invalid) {
      toast.error('Vui lòng kiểm tra biểu mẫu để phát hiện lỗi');
      return;
    }

    this.loading = true;
    this.errorMessage = '';
    this.successMessage = '';

    const updateRequest: UpdateUserRequest = {
      personName: this.profileForm.value.personName,
      email: this.user?.email || '',
      phoneNumber: this.profileForm.value.phoneNumber,
      dateOfBirth: this.profileForm.value.dob,
      gender: this.profileForm.value.gender,
      address: this.profileForm.value.address,
    };

    const sub = this.userService
      .updateUser(this.userId, updateRequest)
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (response: BaseResponse<boolean>) => {
          if (response.success) {
            // Cập nhật dữ liệu người dùng cục bộ
            if (this.user) {
              this.user = {
                ...this.user,
                personName: this.profileForm.value.personName,
                phoneNumber: this.profileForm.value.phoneNumber,
                dob: this.profileForm.value.dob,
                gender: this.profileForm.value.gender,
                address: this.profileForm.value.address,
              };
            }

            this.editMode = false;
            this.successMessage = 'Cập nhật hồ sơ thành công';
            toast.success(this.successMessage);
          } else {
            this.errorMessage = response.message || 'Không cập nhật được hồ sơ';
            toast.error(this.errorMessage);
          }
        },
        error: (err) => {
          console.error('Không cập nhật được hồ sơ', err);
          this.errorMessage = err.message || 'Không cập nhật được hồ sơ';
          toast.error(this.errorMessage);
        },
      });

    this.subscriptions.push(sub);
  }

  cancelEdit(): void {
    this.editMode = false;
    this.initForms(); // Đặt lại biểu mẫu về giá trị ban đầu
    this.errorMessage = '';
    toast.info('Chỉnh sửa đã bị hủy');
  }

  changePassword(): void {
    if (this.passwordForm.invalid) {
      if (this.passwordForm.errors?.['passwordMismatch']) {
        toast.error('Mật khẩu không khớp');
      } else {
        toast.error('Vui lòng kiểm tra biểu mẫu mật khẩu để phát hiện lỗi');
      }
      return;
    }

    this.pwdLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    const passwordRequest: ChangePasswordRequest = {
      oldPassword: this.passwordForm.value.oldPassword,
      newPassword: this.passwordForm.value.newPassword,
      confirmNewPassword: this.passwordForm.value.confirmNewPassword,
    };

    const sub = this.userService
      .changePassword(passwordRequest)
      .pipe(finalize(() => (this.pwdLoading = false)))
      .subscribe({
        next: (response: BaseResponse<boolean>) => {
          if (response.success) {
            this.passwordForm.reset();
            this.successMessage = 'Đổi mật khẩu thành công';
            toast.success(this.successMessage);
          } else {
            this.errorMessage = response.message || 'Không thể đổi mật khẩu';
            toast.error(this.errorMessage);
          }
        },
        error: (err) => {
          console.error('Không thể đổi mật khẩu', err);
          this.errorMessage = err.message || 'Không thể đổi mật khẩu';
          toast.error(this.errorMessage);
        },
      });

    this.subscriptions.push(sub);
  }
}
