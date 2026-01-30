import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RideService } from './ride.service';

@Component({
  selector: 'app-add-ride',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <section class="add-ride">
      <h3 class="bracket">[ Add Ride Form ]</h3>
      <form [formGroup]="form" (ngSubmit)="submit()">
        <div class="grid">
          <div class="field">
            <label>Employee ID *</label>
            <input formControlName="employeeId" />
            <div *ngIf="form.controls.employeeId.invalid && form.controls.employeeId.touched" class="error">Employee ID is required.</div>
          </div>

          <div class="field">
            <label>Vehicle Type</label>
            <select formControlName="vehicleType">
              <option value="Bike">Bike</option>
              <option value="Car">Car</option>
            </select>
          </div>

          <div class="field">
            <label>Vehicle No *</label>
            <input formControlName="vehicleNo" />
            <div *ngIf="form.controls.vehicleNo.invalid && form.controls.vehicleNo.touched" class="error">Vehicle No is required.</div>
          </div>

          <div class="field">
            <label>Vacant Seats *</label>
            <input type="number" min="1" formControlName="vacantSeats" />
            <div *ngIf="form.controls.vacantSeats.invalid && form.controls.vacantSeats.touched" class="error">Vacant seats is required and must be at least 1.</div>
          </div>

          <div class="field">
            <label>Time (today) *</label>
            <input type="time" formControlName="time" />
            <div *ngIf="form.controls.time.invalid && form.controls.time.touched" class="error">Time is required and must be for today.</div>
          </div>

          <div class="field">
            <label>Pick-up Point *</label>
            <input formControlName="pickup" />
            <div *ngIf="form.controls.pickup.invalid && form.controls.pickup.touched" class="error">Pick-up point is required.</div>
          </div>

          <div class="field">
            <label>Destination *</label>
            <input formControlName="destination" />
            <div *ngIf="form.controls.destination.invalid && form.controls.destination.touched" class="error">Destination is required.</div>
          </div>
        </div>

        <div class="actions">
          <button type="submit" [disabled]="form.invalid">[ Add Ride ]</button>
          <div class="message" *ngIf="message">{{ message }}</div>
        </div>
      </form>
    </section>
  `,
  styles: [`
    .add-ride { margin-bottom: 1.25rem; }
    .add-ride .bracket { font-weight: 700; margin-bottom: 0.5rem; font-size: 1rem }
    .add-ride form .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; }
    .add-ride .field { display: flex; flex-direction: column }
    .add-ride label { font-weight: 600; margin-bottom: 0.25rem }
    .add-ride input, .add-ride select { padding: 0.45rem; border: 1px solid #ccc; border-radius: 4px }
    .add-ride .actions { margin-top: 0.75rem; display: flex; gap: 0.5rem; align-items: center }
    .add-ride button { padding: 0.5rem 0.75rem; border-radius: 4px; border: none; background: #0d6efd; color: #fff }
    .add-ride .error { color: #b00020; font-size: .9rem }
    .add-ride .message { margin-top: .5rem; color: green }

    @media (max-width: 600px) {
      .add-ride form .grid { grid-template-columns: 1fr }
    }
  `]
})
export class AddRideComponent {
  form: any;

  message = '';

  constructor(private fb: FormBuilder, private rideService: RideService) {
    this.form = this.fb.group({
      employeeId: ['', Validators.required],
      vehicleType: ['Bike', Validators.required],
      vehicleNo: ['', Validators.required],
      vacantSeats: [1, [Validators.required, Validators.min(1)]],
      time: ['', Validators.required],
      pickup: ['', Validators.required],
      destination: ['', Validators.required]
    });
  }

  submit() {
    if (this.form.invalid) return;

    const payload = this.form.value;

    const res = this.rideService.addRide(payload as any);
    if (!res.success) {
      this.message = res.message || 'Failed to add ride';
      setTimeout(() => (this.message = ''), 4000);
      return;
    }

    // check whether the ride's scheduled time is within ±60 minutes of now
    const [hh, mm] = (payload.time || '').split(':').map((v: string) => Number(v));
    const now = new Date();
    const rideDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm);
    const diffMins = Math.abs((rideDate.getTime() - now.getTime()) / (1000 * 60));

    this.form.reset({ vehicleType: 'Bike', vacantSeats: 1 });

    if (!isNaN(diffMins) && diffMins <= 60) {
      this.message = 'Ride added and visible in Available Rides ✅';
    } else {
      this.message = `Ride added successfully ✅ (won't appear in Available Rides until within ±60 minutes of ${payload.time})`;
    }

    setTimeout(() => (this.message = ''), 5000);
  }
}
