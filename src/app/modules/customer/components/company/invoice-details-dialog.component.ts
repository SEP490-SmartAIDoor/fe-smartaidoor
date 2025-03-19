import { Component, EventEmitter, Input, Output } from '@angular/core';
import { InvoiceResponse } from 'src/app/core/models/invoice-response';

@Component({
  selector: 'app-invoice-details-dialog',
  templateUrl: './invoice-details-dialog.component.html',
})
export class InvoiceDetailsDialogComponent {
  @Input() data!: InvoiceResponse;
  @Output() dialogClosed = new EventEmitter<void>();

  closeDialog(): void {
    this.dialogClosed.emit();
  }
}
