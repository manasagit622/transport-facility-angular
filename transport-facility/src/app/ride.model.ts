export interface Ride {
  id: number;
  employeeId: string;
  vehicleType: 'Bike' | 'Car';
  vehicleNo: string;
  vacantSeats: number;
  time: string; 
  pickup: string;
  destination: string;
  bookedEmployees: string[];
  date: string; 
}