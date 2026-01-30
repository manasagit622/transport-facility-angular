import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { AddRideComponent } from './add-ride.component';
import { RideListComponent } from './ride-list.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, AddRideComponent, RideListComponent, RouterOutlet],
  templateUrl: './app.html',
  styleUrls: ['./app.css']
})
export class AppComponent {
  title() {
    return 'Transport Facility';
  }
}
