/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum Gender {
  Male = "M",
  Female = "F"
}

export enum PaymentStatus {
  Paid = "Paid",
  Partial = "Partial",
  Unpaid = "Unpaid"
}

export enum PaymentMethod {
  Cash = "Cash",
  ABA = "ABA Bank",
  Wing = "Wing",
  Acleda = "Acleda ToanChet",
  Other = "Other"
}

export interface InvoiceItem {
  id: string;
  description: string;
  price: number;
  quantity: number;
  discountPercent: number; // 0 to 100
  total: number;
}

export interface Invoice {
  id: string; // Invoice Invoice Number, e.g. "INV-20260001"
  studentId: string;
  studentName: string;
  gender: Gender;
  phone: string;
  classId: string;
  className: string;
  date: string; // "YYYY-MM-DD"
  items: InvoiceItem[];
  subtotal: number;
  discountAmount: number;
  total: number;
  paidAmount: number;
  balanceDue: number;
  paymentMethod: PaymentMethod;
  cashierName: string;
  note: string;
  status: PaymentStatus;
}

export interface Student {
  id: string;
  name: string;
  gender: Gender;
  phone: string;
  classId: string;
  className: string;
  registeredDate: string;
}

export interface Class {
  id: string;
  name: string; // e.g. "Grade 12A", "English Level 5"
  teacher: string;
  schedule: string; // e.g. "Mon-Fri 8:00 - 9:00 AM"
  defaultFee: number;
  description?: string;
}

export interface OrgProfile {
  orgNameKh: string;
  orgNameEn: string;
  logoUrl: string; // base64 or SVG data URL
  address: string;
  phone: string;
  email: string;
  website?: string;
}

export interface UserAccount {
  username: string;
  fullName: string;
  email: string;
  joinedDate: string;
  role: string;
}

