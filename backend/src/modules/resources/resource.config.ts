import { z } from "zod";
import {
  bodySchema, stringField, nullableText, positiveIntField, nonNegativeIntField,
  nonNegativeNumberField, dateField, timeField, timestampField, booleanField
} from "./resource.schemas";

const S = stringField;
const P = positiveIntField;
const N = nonNegativeIntField;
const D = dateField;
const T = timeField;
const TS = timestampField;
const NN = nonNegativeNumberField;
const B = booleanField;

export type ResourceConfig = {
  table: string; id: string; fields: Record<string, z.ZodTypeAny>; required: string[];
  search: string[]; owner?: string; managerWrite: boolean; managerReadOnly?: boolean;
};
export const resources: Record<string, ResourceConfig> = {
  "routes": { table:"routes", id:"routeid", fields:{routename:S(100),startloc:S(100),endloc:S(100),distance:NN.nullable().optional()}, required:["routename","startloc","endloc"], search:["routename","startloc","endloc"], managerWrite:true },
  "stops": { table:"stops", id:"stopid", fields:{routeid:P,stopname:S(100),stoporder:P,location:S(100)}, required:["routeid","stopname","stoporder","location"], search:["stopname","location"], managerWrite:true },
  "vehicles": { table:"vehicles", id:"vehicleid", fields:{regno:S(30),vehicletype:S(50),capacity:P,status:S(20)}, required:["regno","vehicletype","capacity","status"], search:["regno","vehicletype","status"], managerWrite:true },
  "drivers": { table:"driver", id:"driverid", fields:{name:S(100),liscenceno:S(50),phone:S(30),experienceyears:N.nullable()}, required:["name","liscenceno","phone"], search:["name","liscenceno","phone"], managerWrite:true },
  "trips": { table:"trips", id:"tripsid", fields:{routeid:P,vehicleid:P,driverid:P,departuretime:TS}, required:["routeid","vehicleid","driverid","departuretime"], search:[], managerWrite:true },
  "schedules": { table:"schedules", id:"scheduleid", fields:{tripsid:P,scheduledate:D,departuretime:T,arrivaltime:T}, required:["tripsid","scheduledate","departuretime","arrivaltime"], search:[], managerWrite:true },
  "students": { table:"students", id:"studentid", fields:{name:S(100),department:S(50),batch:S(20),phone:S(20)}, required:["name","department","batch","phone"], search:["name","department","batch","phone"], managerWrite:true },
  "passengers": { table:"passengers", id:"passengerid", fields:{studentid:P,name:S(100),contact:S(20),email:z.string().email().max(100).nullable().optional()}, required:["studentid","name","contact"], search:["name","contact","email"], managerWrite:true },
  "bookings": {
  table: "bookings",
  id: "bookingid",
  fields: {
    seatsbooked: P,
    tripsid: P,
    passengerid: P,
    status: S(20),
    traveldate: D.optional()
  },
  required: ["seatsbooked", "tripsid", "passengerid", "status"],
  search: [],
  owner: "userid",
  managerWrite: true
},
  "trip-passengers": { table:"trip_passenger", id:"trip_passid", fields:{bookingid:P,passengerid:P,status:S(20),checkedin:B.optional()}, required:["bookingid","passengerid","status"], search:["status"], managerWrite:true },
  "payments": { table:"payments", id:"paymentid", fields:{bookingid:P,amount:NN,paymentmethod:S(30)}, required:["bookingid","amount","paymentmethod"], search:["paymentmethod"], managerWrite:true },
  "complaints": { table:"complaints", id:"complaintid", fields:{tripsid:P,complainttype:S(50),description:z.string().trim().min(1).max(5000),status:S(30)}, required:["tripsid","complainttype","description","status"], search:["complainttype","description","status"], owner:"userid", managerWrite:true },
  "feedback": { table:"feedback", id:"feedbackid", fields:{tripsid:P,rating:z.coerce.number().int().min(1).max(5),comments:nullableText(3000).optional(),studentid:P}, required:["tripsid","rating","studentid"], search:["comments"], owner:"userid", managerWrite:true },
  "driver-assignments": { table:"driver_assignments", id:"assignmentid", fields:{driverid:P,tripsid:P,assigneddate:D,status:S(30)}, required:["driverid","tripsid","assigneddate","status"], search:["status"], managerWrite:true },
  "vehicle-maintenance": { table:"vehicle_maintainance", id:"maintainanceid", fields:{vehicleid:P,servicedate:D,description:nullableText(5000).optional(),nextservicedate:D.nullable().optional()}, required:["vehicleid","servicedate"], search:["description"], managerWrite:true },
  "transport-reports": { table:"transport_report", id:"reportid", fields:{reporttype:S(50),reportdate:D,generatedby:S(100),details:nullableText(5000).optional()}, required:["reporttype","reportdate","generatedby"], search:["reporttype","generatedby","details"], owner:"userid", managerWrite:true }
};
export const schemas = Object.fromEntries(
  Object.entries(resources).map(([key, config]) => [key, bodySchema(config.fields, config.required)])
);
