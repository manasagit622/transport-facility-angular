import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { Ride } from './ride.model';

const STORAGE_KEY = 'transport.rides';

@Injectable({ providedIn: 'root' })
export class RideService {
  private rides$ = new BehaviorSubject<Ride[]>(this.load());

  getRides$(): Observable<Ride[]> {
    return this.rides$.asObservable();
  }

  private save(rides: Ride[]) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(rides));
    this.rides$.next(rides);
  }

  private load(): Ride[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) as Ride[] : [];
    } catch (e) {
      console.error('Failed to load rides', e);
      return [];
    }
  }

  addRide(payload: Omit<Ride, 'id' | 'bookedEmployees' | 'date'>): { success: boolean; message?: string } {
    const rides = this.load();

    // Employee ID should be unique for the day
    const today = new Date().toISOString().slice(0, 10);
    const duplicate = rides.find(r => r.employeeId === payload.employeeId && r.date === today);
    if (duplicate) {
      return { success: false, message: 'Employee already has a ride for today (employeeId must be unique per day).' };
    }

    const id = rides.length ? Math.max(...rides.map(r => r.id)) + 1 : 1;
    const newRide: Ride = {
      id,
      ...payload,
      bookedEmployees: [],
      date: today
    };

    rides.push(newRide);
    this.save(rides);
    return { success: true };
  }

  bookRide(rideId: number, employeeId: string): { success: boolean; message?: string } {
    const rides = this.load();
    const ride = rides.find(r => r.id === rideId);
    if (!ride) return { success: false, message: 'Ride not found' };

   
    if (ride.employeeId === employeeId) {
      return { success: false, message: 'Owner cannot book their own ride.' };
    }

    
    if (ride.bookedEmployees.includes(employeeId)) {
      return { success: false, message: 'Employee already booked this ride.' };
    }

    if (ride.vacantSeats <= 0) {
      return { success: false, message: 'No vacant seats available.' };
    }

    ride.bookedEmployees.push(employeeId);
    ride.vacantSeats = Math.max(0, ride.vacantSeats - 1);

    this.save(rides);
    return { success: true };
  }

  getAvailableRides(vehicleType?: 'Bike' | 'Car' | 'All') {
    const rides = this.load();
    const now = new Date();

    // only rides for today and time matching (+/- 60 minutes)
    const today = now.toISOString().slice(0, 10);

    return rides.filter(r => {
      if (r.date !== today) return false;

      const [hh, mm] = r.time.split(':').map(Number);
      const rideDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm);
      const diffMins = Math.abs((rideDate.getTime() - now.getTime()) / (1000 * 60));
      if (diffMins > 60) return false;

      if (vehicleType && vehicleType !== 'All' && r.vehicleType !== vehicleType) return false;

      return r.vacantSeats > 0;
    });
  }

  // Get all rides for today (within ±60 min), including full ones
  getAllRidesToday(vehicleType?: 'Bike' | 'Car' | 'All') {
    const rides = this.load();
    const now = new Date();

    // only rides for today and time matching (+/- 60 minutes)
    const today = now.toISOString().slice(0, 10);

    return rides.filter(r => {
      if (r.date !== today) return false;

      const [hh, mm] = r.time.split(':').map(Number);
      const rideDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm);
      const diffMins = Math.abs((rideDate.getTime() - now.getTime()) / (1000 * 60));
      if (diffMins > 60) return false;

      if (vehicleType && vehicleType !== 'All' && r.vehicleType !== vehicleType) return false;

      return true; // include all, even with 0 seats
    });
  }
}
