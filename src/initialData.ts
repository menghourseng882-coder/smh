/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Class, Student, Invoice, Gender, PaymentMethod, PaymentStatus } from "./types";

export const initialClasses: Class[] = [
  {
    id: "cls-1",
    name: "ថ្នាក់ទី១២ កម្រិតខ្ពស់ (Grade 12 STEM Class)",
    teacher: "លោកគ្រូ សុខ ជា (Sok Chea)",
    schedule: "ចន្ទ - សុក្រ (8:00 - 9:30 AM)",
    defaultFee: 50.00,
    description: "ត្រៀមប្រលងបាក់ឌុប មុខវិជ្ជាគណិត រូបវិទ្យា គីមីវិទ្យា"
  },
  {
    id: "cls-2",
    name: "ថ្នាក់ភាសាអង់គ្លេសទូទៅ (General English - Level 5)",
    teacher: "អ្នកគ្រូ ចាន់ ណារី (Chan Nary)",
    schedule: "ចន្ទ - សុក្រ (2:00 - 3:30 PM)",
    defaultFee: 35.00,
    description: "American English Course - Upper Intermediate Level"
  },
  {
    id: "cls-3",
    name: "ថ្នាក់កុំព្យូទ័ររដ្ឋបាល (Computer Administration)",
    teacher: "លោកគ្រូ គឹម ហួរ (Kim Hour)",
    schedule: "សៅរ៍ - អាទិត្យ (9:00 - 11:00 AM)",
    defaultFee: 30.00,
    description: "MS Word, MS Excel, PowerPoint & Internet"
  }
];

export const initialStudents: Student[] = [
  {
    id: "std-1",
    name: "គឹម ស៊ាងហៃ",
    gender: Gender.Male,
    phone: "012 345 678",
    classId: "cls-1",
    className: "ថ្នាក់ទី១២ កម្រិតខ្ពស់ (Grade 12 STEM Class)",
    registeredDate: "2026-05-01"
  },
  {
    id: "std-2",
    name: "លី ម៉ាឡែន",
    gender: Gender.Female,
    phone: "099 888 777",
    classId: "cls-1",
    className: "ថ្នាក់ទី១២ កម្រិតខ្ពស់ (Grade 12 STEM Class)",
    registeredDate: "2026-05-02"
  },
  {
    id: "std-3",
    name: "សៀង វិសាល",
    gender: Gender.Male,
    phone: "088 123 456",
    classId: "cls-2",
    className: "ថ្នាក់ភាសាអង់គ្លេសទូទៅ (General English - Level 5)",
    registeredDate: "2026-05-05"
  },
  {
    id: "std-4",
    name: "សួង ស្រីពេជ្រ",
    gender: Gender.Female,
    phone: "093 555 444",
    classId: "cls-2",
    className: "ថ្នាក់ភាសាអង់គ្លេសទូទៅ (General English - Level 5)",
    registeredDate: "2026-05-08"
  },
  {
    id: "std-5",
    name: "រ័ត្ន ដារ៉ូ",
    gender: Gender.Male,
    phone: "010 443 221",
    classId: "cls-3",
    className: "ថ្នាក់កុំព្យូទ័ររដ្ឋបាល (Computer Administration)",
    registeredDate: "2026-05-15"
  }
];

export const initialInvoices: Invoice[] = [
  {
    id: "INV-2026001",
    studentId: "std-1",
    studentName: "គឹម ស៊ាងហៃ",
    gender: Gender.Male,
    phone: "012 345 678",
    classId: "cls-1",
    className: "ថ្នាក់ទី១២ កម្រិតខ្ពស់ (Grade 12 STEM Class)",
    date: "2026-05-01",
    items: [
      {
        id: "itm-1",
        description: "ថ្លៃសិក្សាប្រចាំខែឧសភា (May Tuition Fee)",
        price: 50.00,
        quantity: 1,
        discountPercent: 10,
        total: 45.00
      }
    ],
    subtotal: 50.00,
    discountAmount: 5.00,
    total: 45.00,
    paidAmount: 45.00,
    balanceDue: 0.00,
    paymentMethod: PaymentMethod.ABA,
    cashierName: "អ្នកគ្រូ ចាន់ ណារី",
    note: "បង់មុនថ្ងៃចូលរៀន",
    status: PaymentStatus.Paid
  },
  {
    id: "INV-2026002",
    studentId: "std-2",
    studentName: "លី ម៉ាឡែន",
    gender: Gender.Female,
    phone: "099 888 777",
    classId: "cls-1",
    className: "ថ្នាក់ទី១២ កម្រិតខ្ពស់ (Grade 12 STEM Class)",
    date: "2026-05-02",
    items: [
      {
        id: "itm-2",
        description: "ថ្លៃសិក្សាប្រចាំខែឧសភា (May Tuition Fee)",
        price: 50.00,
        quantity: 1,
        discountPercent: 0,
        total: 50.00
      },
      {
        id: "itm-3",
        description: "សៀវភៅលំហាត់ត្រៀមប្រលង (Exercise Book)",
        price: 5.00,
        quantity: 1,
        discountPercent: 0,
        total: 5.00
      }
    ],
    subtotal: 55.00,
    discountAmount: 0.00,
    total: 55.00,
    paidAmount: 30.00,
    balanceDue: 25.00,
    paymentMethod: PaymentMethod.Cash,
    cashierName: "លោកគ្រូ សុខ ជា",
    note: "សន្យាបង់ពាក់កណ្តាលទៀតនៅសប្តាហ៍ក្រោយ",
    status: PaymentStatus.Partial
  },
  {
    id: "INV-2026003",
    studentId: "std-3",
    studentName: "សៀង វិសាល",
    gender: Gender.Male,
    phone: "088 123 456",
    classId: "cls-2",
    className: "ថ្នាក់ភាសាអង់គ្លេសទូទៅ (General English - Level 5)",
    date: "2026-05-05",
    items: [
      {
        id: "itm-4",
        description: "ថ្លៃសិក្សាប្រចាំខែឧសភា (May Tuition Fee)",
        price: 35.00,
        quantity: 1,
        discountPercent: 0,
        total: 35.00
      }
    ],
    subtotal: 35.00,
    discountAmount: 0.00,
    total: 35.00,
    paidAmount: 35.00,
    balanceDue: 0.00,
    paymentMethod: PaymentMethod.ABA,
    cashierName: "អ្នកគ្រូ ចាន់ ណារី",
    note: "បង់តាម ABA App",
    status: PaymentStatus.Paid
  }
];
