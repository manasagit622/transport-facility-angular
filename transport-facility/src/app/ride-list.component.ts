import { Component, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { RideService } from './ride.service';
import { Ride } from './ride.model';

@Component({
  selector: 'app-ride-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="ride-list">
      <h3 class="bracket">[ Available Rides ]</h3>

      <div class="controls">
        <label>Vehicle Filter (Bike / Car)</label>
        <select [(ngModel)]="filter" (change)="load()">
          <option value="All">All</option>
          <option value="Bike">Bike</option>
          <option value="Car">Car</option>
        </select>
        <label class="toggle-label">
          <input type="checkbox" [(ngModel)]="showAll" (change)="toggleShowAll()" />
          Show all rides for today
        </label>
      </div>

      <!-- Available Rides Section -->
      <div *ngIf="rides.length === 0 && fullRides.length === 0" class="no-rides">No matching rides right now.</div>

      <div *ngIf="rides.length > 0">
        <h4 class="section-title">Available (with vacant seats)</h4>
        <div class="cards">
          <div class="card" *ngFor="let ride of rides">
            <div class="card-header">
              <div class="title"><strong>{{ ride.vehicleType }}</strong> - {{ ride.vehicleNo }}</div>
              <div class="seats">Seats: {{ ride.vacantSeats }}</div>
            </div>

            <div class="card-body">Time: {{ ride.time }} | Pickup: {{ ride.pickup }} → {{ ride.destination }}</div>
            <div class="owner">Owner: {{ ride.employeeId }}</div>

            <div class="book">
              <label>Employee ID (for booking)</label>
              <div class="book-row">
                <input placeholder="Your Employee ID" [(ngModel)]="bookingFor[ride.id]" />
                <button (click)="book(ride)">[ Book ]</button>
              </div>
              <span class="msg">{{ messages[ride.id] }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Full Rides Section -->
      <div *ngIf="fullRides.length > 0">
        <h4 class="section-title full">Booked (0 seats remaining)</h4>
        <div class="cards">
          <div class="card full-card" *ngFor="let ride of fullRides">
            <div class="card-header">
              <div class="title"><strong>{{ ride.vehicleType }}</strong> - {{ ride.vehicleNo }}</div>
              <div class="seats booked">Booked ✅</div>
            </div>

            <div class="card-body">Time: {{ ride.time }} | Pickup: {{ ride.pickup }} → {{ ride.destination }}</div>
            <div class="owner">Owner: {{ ride.employeeId }} | Booked by: {{ ride.bookedEmployees.join(', ') }}</div>
          </div>
        </div>
      </div>
    </section>
  `,
  styles: [`
    .controls { display:flex; gap:0.75rem; align-items:center; margin-bottom:0.75rem; flex-wrap:wrap }
    .controls label { font-weight:600 }
    .controls select { padding:0.35rem; border-radius:4px }
    .toggle-label { display:flex; gap:0.5rem; align-items:center; font-weight:normal; cursor:pointer }
    .toggle-label input { cursor:pointer }

    .section-title { font-size:0.95rem; font-weight:700; margin:0.75rem 0 0.5rem 0; color:#333 }
    .section-title.full { color:#555 }

    .no-rides { color:#666; margin-bottom:0.5rem }

    .cards { display:grid; grid-template-columns: repeat(2, 1fr); gap:0.75rem }
    .card { border:1px solid #e0e0e0; padding:0.75rem; border-radius:6px; box-shadow: 0 1px 2px rgba(0,0,0,0.03) }
    .card.full-card { opacity:0.8; border-color:#ccc; background-color:#f9f9f9 }
    
    .card-header { display:flex; justify-content:space-between; align-items:center; margin-bottom:0.5rem }
    .card-body { margin-bottom:0.5rem; color:#444 }
    .owner { font-size:0.9rem; color:#555; margin-bottom:0.5rem }
    .seats { font-weight:600; color:#0d6efd }
    .seats.booked { color:#198754 }

    .book label { display:block; font-weight:600; margin-bottom:0.25rem }
    .book-row { display:flex; gap:0.5rem; }
    .book-row input { flex:1; padding:0.45rem; border:1px solid #ccc; border-radius:4px }
    .book-row button { padding:0.45rem 0.65rem; border-radius:4px; border:none; background:#198754; color:#fff }

    .msg { margin-left:0.5rem; color:green }

    @media (max-width: 800px) {
      .cards { grid-template-columns: 1fr }
      .controls { flex-direction:column; align-items:flex-start }
    }
  `]
})
export class RideListComponent implements OnDestroy {
  rides: Ride[] = [];
  fullRides: Ride[] = [];
  filter: 'All' | 'Bike' | 'Car' = 'All';
  showAll: boolean = false;

  bookingFor: Record<number, string> = {};
  messages: Record<number, string> = {};

  private sub?: Subscription;

  constructor(private rideService: RideService) {
    this.load();
    setInterval(() => this.load(), 10000);
    this.sub = this.rideService.getRides$().subscribe(() => this.load());
  }

  load() {
    if (this.showAll) {
      const allRides = this.rideService.getAllRidesToday(this.filter as any);
      this.rides = allRides.filter(r => r.vacantSeats > 0);
      this.fullRides = allRides.filter(r => r.vacantSeats === 0);
    } else {
      this.rides = this.rideService.getAvailableRides(this.filter as any);
      // Always show full rides in the "Booked" section (within ±60 min window)
      const allTodayRides = this.rideService.getAllRidesToday(this.filter as any);
      this.fullRides = allTodayRides.filter(r => r.vacantSeats === 0);
    }
  }

  toggleShowAll() {
    this.showAll = !this.showAll;
    this.load();
  }

  book(ride: Ride) {
    const emp = (this.bookingFor[ride.id] || '').trim();
    if (!emp) {
      this.messages[ride.id] = 'Enter employee ID.';
      setTimeout(() => (this.messages[ride.id] = ''), 2500);
      return;
    }

    const res = this.rideService.bookRide(ride.id, emp);
    this.messages[ride.id] = res.success ? 'Booked ✅' : (res.message || 'Failed to book');

    if (res.success) {
      this.bookingFor[ride.id] = '';
      this.load();
    }

    setTimeout(() => (this.messages[ride.id] = ''), 3000);
  }

  ngOnDestroy() {
    this.sub?.unsubscribe();
  }
}
