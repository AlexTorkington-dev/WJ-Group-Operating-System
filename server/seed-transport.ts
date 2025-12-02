import { db } from "./db";
import { transportVehicles, transportDrivers, transportJourneys } from "@shared/schema";

async function seedTransportData() {
  console.log("Seeding WJ Group transport data...");

  // Clear existing test data first
  console.log("Clearing existing test data...");
  await db.delete(transportJourneys);
  await db.delete(transportVehicles);
  await db.delete(transportDrivers);
  console.log("Existing data cleared.");

  // 5 Drivers based on Excel data
  const drivers = [
    {
      id: crypto.randomUUID(),
      firstName: "Tomas",
      lastName: "Kowalski",
      phone: "07700 900123",
      email: "tomas.kowalski@wjgroup.co.uk",
      licenseNumber: "KOWAL708156TK9AB",
      licenseType: "C+E",
      licenseExpiry: new Date("2027-03-15"),
      cpcExpiry: new Date("2026-09-20"),
      tachoCardNumber: "UK1234567890001",
      tachoCardExpiry: new Date("2027-06-30"),
      status: "available",
      notes: "Primary driver for articulated vehicles",
    },
    {
      id: crypto.randomUUID(),
      firstName: "Julian",
      lastName: "Smith",
      phone: "07700 900456",
      email: "julian.smith@wjgroup.co.uk",
      licenseNumber: "SMITH709156JS1CD",
      licenseType: "C+E",
      licenseExpiry: new Date("2028-01-10"),
      cpcExpiry: new Date("2026-11-15"),
      tachoCardNumber: "UK1234567890002",
      tachoCardExpiry: new Date("2028-02-28"),
      status: "available",
      notes: "Experienced with long-haul deliveries",
    },
    {
      id: crypto.randomUUID(),
      firstName: "Paul",
      lastName: "Thompson",
      phone: "07700 900789",
      email: "paul.thompson@wjgroup.co.uk",
      licenseNumber: "THOMP805127PT2EF",
      licenseType: "C+E",
      licenseExpiry: new Date("2026-08-22"),
      cpcExpiry: new Date("2025-12-10"),
      tachoCardNumber: "UK1234567890003",
      tachoCardExpiry: new Date("2026-10-15"),
      status: "available",
      notes: "Specializes in flatbed trailer operations",
    },
    {
      id: crypto.randomUUID(),
      firstName: "Michael",
      lastName: "Davies",
      phone: "07700 900321",
      email: "michael.davies@wjgroup.co.uk",
      licenseNumber: "DAVIE701089MD3GH",
      licenseType: "C",
      licenseExpiry: new Date("2027-05-18"),
      cpcExpiry: new Date("2026-07-25"),
      tachoCardNumber: "UK1234567890004",
      tachoCardExpiry: new Date("2027-09-12"),
      status: "available",
      notes: "18t truck specialist",
    },
    {
      id: crypto.randomUUID(),
      firstName: "Andrew",
      lastName: "Wilson",
      phone: "07700 900654",
      email: "andrew.wilson@wjgroup.co.uk",
      licenseNumber: "WILSO703156AW4IJ",
      licenseType: "C1",
      licenseExpiry: new Date("2028-02-28"),
      cpcExpiry: new Date("2027-01-05"),
      tachoCardNumber: "UK1234567890005",
      tachoCardExpiry: new Date("2028-04-20"),
      status: "available",
      notes: "Van and light vehicle driver",
    },
  ];

  // 9 Vehicles: 3 articulated, 3 flatbed trailers, 1 curtain sider, 1 18t truck, 1 flatbed van
  const vehicles = [
    // 3 Articulated vehicles (from Excel data)
    {
      id: crypto.randomUUID(),
      registration: "EO15 RXT",
      vehicleType: "articulated",
      make: "Volvo",
      model: "FH 460",
      year: 2015,
      capacity: 44,
      currentMileage: 485000,
      fuelType: "Diesel",
      status: "available",
      notes: "Primary articulated unit - Hull routes",
      motExpiry: new Date("2025-03-15"),
      insuranceExpiry: new Date("2025-06-30"),
      taxExpiry: new Date("2025-09-01"),
    },
    {
      id: crypto.randomUUID(),
      registration: "SN69 XMY",
      vehicleType: "articulated",
      make: "DAF",
      model: "XF 480",
      year: 2019,
      capacity: 44,
      currentMileage: 312000,
      fuelType: "Diesel",
      status: "available",
      notes: "Long-haul articulated unit",
      motExpiry: new Date("2025-09-20"),
      insuranceExpiry: new Date("2025-06-30"),
      taxExpiry: new Date("2025-09-01"),
    },
    {
      id: crypto.randomUUID(),
      registration: "MF68 XYD",
      vehicleType: "articulated",
      make: "Scania",
      model: "R 450",
      year: 2018,
      capacity: 44,
      currentMileage: 378000,
      fuelType: "Diesel",
      status: "available",
      notes: "Reliable articulated for regional deliveries",
      motExpiry: new Date("2025-08-12"),
      insuranceExpiry: new Date("2025-06-30"),
      taxExpiry: new Date("2025-09-01"),
    },
    // 3 Flatbed Trailers
    {
      id: crypto.randomUUID(),
      registration: "YR21 TFB",
      vehicleType: "flatbed_trailer",
      make: "SDC",
      model: "Flatbed 45ft",
      year: 2021,
      capacity: 27,
      currentMileage: null,
      fuelType: null,
      status: "available",
      notes: "45ft flatbed for timber loads",
      motExpiry: new Date("2025-11-30"),
      insuranceExpiry: new Date("2025-06-30"),
      taxExpiry: null,
    },
    {
      id: crypto.randomUUID(),
      registration: "YC19 FBT",
      vehicleType: "flatbed_trailer",
      make: "Montracon",
      model: "Tri-Axle Flatbed",
      year: 2019,
      capacity: 28,
      currentMileage: null,
      fuelType: null,
      status: "available",
      notes: "Heavy-duty flatbed trailer",
      motExpiry: new Date("2025-07-15"),
      insuranceExpiry: new Date("2025-06-30"),
      taxExpiry: null,
    },
    {
      id: crypto.randomUUID(),
      registration: "YH17 TRL",
      vehicleType: "flatbed_trailer",
      make: "Lawrence David",
      model: "Extendable Flatbed",
      year: 2017,
      capacity: 30,
      currentMileage: null,
      fuelType: null,
      status: "available",
      notes: "Extendable flatbed for oversized loads",
      motExpiry: new Date("2025-04-22"),
      insuranceExpiry: new Date("2025-06-30"),
      taxExpiry: null,
    },
    // 1 Curtain Sider
    {
      id: crypto.randomUUID(),
      registration: "WJ20 CRT",
      vehicleType: "curtain_sider",
      make: "Krone",
      model: "Profi Liner",
      year: 2020,
      capacity: 26,
      currentMileage: null,
      fuelType: null,
      status: "available",
      notes: "Curtain sider for protected loads",
      motExpiry: new Date("2025-10-08"),
      insuranceExpiry: new Date("2025-06-30"),
      taxExpiry: null,
    },
    // 1 18T Truck
    {
      id: crypto.randomUUID(),
      registration: "FH22 18T",
      vehicleType: "18t_truck",
      make: "DAF",
      model: "CF 260",
      year: 2022,
      capacity: 10,
      currentMileage: 89000,
      fuelType: "Diesel",
      status: "available",
      notes: "18 tonne rigid for local deliveries",
      motExpiry: new Date("2025-12-05"),
      insuranceExpiry: new Date("2025-06-30"),
      taxExpiry: new Date("2025-09-01"),
    },
    // 1 Flatbed Van
    {
      id: crypto.randomUUID(),
      registration: "WJ23 VAN",
      vehicleType: "flatbed_van",
      make: "Ford",
      model: "Transit 350 L4",
      year: 2023,
      capacity: 1.8,
      currentMileage: 24000,
      fuelType: "Diesel",
      status: "available",
      notes: "Flatbed van for small deliveries and samples",
      motExpiry: new Date("2026-01-20"),
      insuranceExpiry: new Date("2025-06-30"),
      taxExpiry: new Date("2025-09-01"),
    },
  ];

  // Insert drivers
  console.log("Inserting 5 drivers...");
  for (const driver of drivers) {
    await db.insert(transportDrivers).values(driver);
  }
  console.log("Drivers inserted successfully");

  // Insert vehicles
  console.log("Inserting 9 vehicles...");
  for (const vehicle of vehicles) {
    await db.insert(transportVehicles).values(vehicle);
  }
  console.log("Vehicles inserted successfully");

  console.log("Transport data seeding complete!");
}

seedTransportData()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Error seeding transport data:", error);
    process.exit(1);
  });
