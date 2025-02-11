import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { OrderService } from 'src/app/core/services/order.service';
import { Order } from 'src/app/core/models/order.model';
import { Guid } from 'guid-typescript';

@Component({
  selector: 'app-order',
  templateUrl: './order.component.html',
})
export class OrderComponent implements OnInit {
  orderForm: FormGroup;
  isLoading = false;
  errorMessage = '';
  successMessage = '';

  constructor(private fb: FormBuilder, private orderService: OrderService) {
    this.orderForm = this.fb.group({
      subscriptionIDs: [[], Validators.required],
      companyId: ['', Validators.required],
      organizationId: [''],
      code: [''],
    });
  }

  ngOnInit(): void {
    // Initialization logic here
    this.orderForm.reset();
  }

  onSubmit(): void {
    if (this.orderForm.valid) {
      this.isLoading = true;
      this.errorMessage = '';
      this.successMessage = '';

      const order: Order = {
        ...this.orderForm.value,
        id: Guid.create(),
        userID: Guid.create(), // This should come from your auth service
        orderStatus: 'Pending',
      };

      this.orderService.createOrder(order).subscribe({
        next: () => {
          this.successMessage = 'Order created successfully!';
          this.orderForm.reset();
          this.isLoading = false;
        },
        error: (error) => {
          this.errorMessage = error.message || 'Failed to create order';
          this.isLoading = false;
        },
      });
    }
  }
}
