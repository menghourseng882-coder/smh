/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Class, Student, Invoice, Gender, PaymentStatus, OrgProfile } from "../types";
import { Users, BookOpen, Calendar, HelpCircle, DollarSign, UserCheck, Trash2, ArrowRightLeft, Eye, Plus, Check, Search, FileText, Pencil, Download, FileSpreadsheet } from "lucide-react";
import * as XLSX from "xlsx";
import ExcelJS from "exceljs";
import { translations, monthsList } from "../translations";

interface ClassTablesProps {
  language?: "kh" | "en";
  classes: Class[];
  students: Student[];
  invoices: Invoice[];
  onDeleteStudent: (id: string) => void;
  onUpdateStudentClass: (studentId: string, newClassId: string) => void;
  onAddStudentToClass: (studentData: Omit<Student, "id" | "className" | "registeredDate">) => void;
  onSelectInvoiceForPreview: (invoice: Invoice) => void;
  onUpdateClass?: (classId: string, updatedFields: Omit<Class, "id">) => void;
  onUpdateStudent?: (studentId: string, updatedFields: { name: string; gender: Gender; phone: string }) => void;
  orgProfile?: OrgProfile;
  onDeleteClass?: (classId: string) => boolean | void;
}

export default function ClassTables({
  language = "kh",
  classes,
  students,
  invoices,
  onDeleteStudent,
  onUpdateStudentClass,
  onAddStudentToClass,
  onSelectInvoiceForPreview,
  onUpdateClass,
  onUpdateStudent,
  orgProfile,
  onDeleteClass,
}: ClassTablesProps) {
  const t = translations[language];
  // Track selected class. Defaults to first class
  const [selectedClassId, setSelectedClassId] = useState<string>(classes[0]?.id || "");
  const [searchTerm, setSearchTerm] = useState("");
  const [showRosterAddModal, setShowRosterAddModal] = useState(false);

  // Roster Month-by-Month View State
  const [rosterYear, setRosterYear] = useState<string>(() => new Date().getFullYear().toString());
  const [rosterMonth, setRosterMonth] = useState<string>(() => String(new Date().getMonth() + 1).padStart(2, "0"));

  // Class Deletion States in ClassTables
  const [deletingClassLocal, setDeletingClassLocal] = useState<Class | null>(null);
  const [classDeleteErrorLocal, setClassDeleteErrorLocal] = useState<string | null>(null);

  // Excel Export Center States
  const [exportYear, setExportYear] = useState<string>(() => new Date().getFullYear().toString());
  const [exportMonth, setExportMonth] = useState<string>(() => String(new Date().getMonth() + 1).padStart(2, "0"));
  const [exportScope, setExportScope] = useState<"active" | "all">("active");
  const [exportFilter, setExportFilter] = useState<"all-students" | "paid-only">("all-students");
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccessMessage, setExportSuccessMessage] = useState<string | null>(null);

  const handleExportToExcel = () => {
    setIsExporting(true);
    setExportSuccessMessage(null);

    setTimeout(() => {
      try {
        const classesToExport = exportScope === "active" 
          ? classes.filter(c => c.id === selectedClassId)
          : classes;

        if (classesToExport.length === 0) {
          alert("គ្មានថ្នាក់រៀនសម្រាប់ទាញយកទេ!");
          setIsExporting(false);
          return;
        }

        const workbook = new ExcelJS.Workbook();
        const schoolNameKh = orgProfile?.orgNameKh || "វិទ្យាស្ថានបច្ចេកវិទ្យា និងភាសា សោភ័ណ";
        const schoolNameEn = orgProfile?.orgNameEn || "SOPHON TECHNOLOGY & LANGUAGE INSTITUTE";
        const monthObj = monthsList.find(m => m.value === exportMonth);
        const monthName = exportMonth === "All" ? "គ្រប់ខែទាំងអស់ (All Months)" : (monthObj ? monthObj.nameKh : exportMonth);
        const periodText = `ពេលវេលា៖ ${monthName} ឆ្នាំ ${exportYear}`;

        classesToExport.forEach((cls) => {
          const classDetailsText = `ថ្នាក់រៀន៖ ${cls.name} | គ្រូបង្រៀន៖ ${cls.teacher} | ម៉ោងសិក្សា៖ ${cls.schedule}`;
          const classStudentsList = students.filter(s => s.classId === cls.id);
          const sheetTabName = cls.name.replace(/[*\\?\/\[\]]/g, "").slice(0, 30) || `Class ${cls.id}`;

          const ws = workbook.addWorksheet(sheetTabName);

          // Page Layout configuration
          ws.views = [{ state: 'pageLayout', showGridLines: true } as any];

          ws.pageSetup = {
            paperSize: 9, // A4
            orientation: 'landscape',
            margins: {
              left: 0.25, right: 0.25,
              top: 0.75, bottom: 0.75,
              header: 0.3, footer: 0.3
            }
          };

          // Title formatting
          const row1 = ws.addRow([schoolNameKh]);
          const row2 = ws.addRow([schoolNameEn]);
          const row3 = ws.addRow(["របាយការណ៍បង់ប្រាក់សិក្សារបស់សិស្ស (STUDENT PAYMENTS REPORT)"]);
          const row4 = ws.addRow([periodText]);
          const row5 = ws.addRow([classDetailsText]);
          ws.addRow([]); // Blank spacer

          row1.getCell(1).font = { name: "Khmer OS Battambang", size: 13, bold: true };
          row2.getCell(1).font = { name: "Khmer OS Battambang", size: 10, bold: true };
          row3.getCell(1).font = { name: "Khmer OS Battambang", size: 11, bold: true };
          row4.getCell(1).font = { name: "Khmer OS Battambang", size: 10, bold: true };
          row5.getCell(1).font = { name: "Khmer OS Battambang", size: 10, italic: true };

          // Columns settings
          ws.columns = [
            { key: 'no', width: 7 },         // ល.រ (No.)
            { key: 'studentId', width: 12 },  // អត្តលេខសិស្ស
            { key: 'name', width: 23 },       // ឈ្មោះសិស្ស
            { key: 'gender', width: 9 },      // ភេទ
            { key: 'phone', width: 17 },      // លេខទូរស័ព្ទ
            { key: 'status', width: 20 },     // ស្ថានភាពបង់ប្រាក់
            { key: 'invoiceNo', width: 12 },  // លេខវិកយបត្រ
            { key: 'date', width: 14 },       // ថ្ងៃបង់ប្រាក់
            { key: 'fee', width: 14 },        // ថ្លៃសិក្សា
            { key: 'paid', width: 15 },       // ប្រាក់បានបង់
            { key: 'method', width: 16 },     // វិធីសាស្ត្របង់
            { key: 'note', width: 18 }        // សម្គាល់
          ];

          // Table Header setup
          const headerRow = ws.addRow([
            "ល.រ",
            "អត្តលេខសិស្ស",
            "ឈ្មោះសិស្ស",
            "ភេទ",
            "លេខទូរស័ព្ទ",
            "ស្ថានភាពបង់ប្រាក់",
            "លេខវិកយបត្រ",
            "ថ្ងៃបង់ប្រាក់",
            "ថ្លៃសិក្សា",
            "ប្រាក់បានបង់",
            "វិធីសាស្ត្របង់",
            "សម្គាល់"
          ]);
          headerRow.height = 25;

          for (let i = 1; i <= 12; i++) {
            const cell = headerRow.getCell(i);
            cell.font = { name: "Khmer OS Battambang", size: 11, bold: true };
            cell.fill = {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'FFCBD5E1' } // slate 300
            };
            cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
            cell.border = {
              top: { style: 'thin', color: { argb: 'FF000000' } },
              left: { style: 'thin', color: { argb: 'FF000000' } },
              bottom: { style: 'thin', color: { argb: 'FF000000' } },
              right: { style: 'thin', color: { argb: 'FF000000' } },
            };
          }

          let counter = 1;
          let sumTotalFees = 0;
          let sumTotalPaid = 0;

          classStudentsList.forEach((stud) => {
            const matchingPeriodInvoices = invoices.filter((inv) => {
              if (inv.studentId !== stud.id || inv.classId !== cls.id) return false;
              const invYear = inv.date.substring(0, 4);
              const invMonth = inv.date.substring(5, 7);
              const yearMatch = invYear === exportYear;
              const monthMatch = exportMonth === "All" || invMonth === exportMonth;
              return yearMatch && monthMatch;
            });

            const sorted = [...matchingPeriodInvoices].sort((a, b) => b.date.localeCompare(a.date));
            const latestInv = sorted[0];

            let rowStatus = "មិនទាន់បង់ប្រាក់";
            let rowInvoiceId = "-";
            let rowPaidDate = "-";
            let rowFeeValue = cls.defaultFee;
            let rowPaidValue = 0;
            let rowMethod = "-";
            let rowNote = "";

            if (latestInv) {
              if (latestInv.status === PaymentStatus.Paid) {
                rowStatus = "បង់រួចរាល់";
              } else if (latestInv.status === PaymentStatus.Partial) {
                rowStatus = "បង់បានខ្លះ";
              } else {
                rowStatus = "ជំពាក់";
              }
              rowInvoiceId = latestInv.id.substring(0, 8);
              rowPaidDate = latestInv.date;
              rowPaidValue = latestInv.paidAmount;
              rowMethod = latestInv.paymentMethod;
              rowNote = latestInv.note || "";

              const targetItem = latestInv.items.find(item => 
                item.description.includes(cls.name) || 
                item.description.toLowerCase().includes("tuition") || 
                item.description.toLowerCase().includes("រៀន")
              );
              rowFeeValue = targetItem ? targetItem.price * targetItem.quantity : latestInv.total;
            }

            const clientPaid = latestInv && (latestInv.status === PaymentStatus.Paid || latestInv.status === PaymentStatus.Partial || latestInv.paidAmount > 0);

            if (exportFilter === "paid-only" && !clientPaid) {
              return;
            }

            sumTotalPaid += rowPaidValue;
            sumTotalFees += rowFeeValue;

            const dataRow = ws.addRow([
              counter++,
              stud.id.substring(0, 6),
              stud.name,
              stud.gender === Gender.Female ? "ស្រី" : "ប្រុស",
              stud.phone,
              rowStatus,
              rowInvoiceId,
              rowPaidDate,
              rowFeeValue,
              rowPaidValue,
              rowMethod,
              rowNote
            ]);
            dataRow.height = 20;

            for (let i = 1; i <= 12; i++) {
              const cell = dataRow.getCell(i);
              cell.font = { name: "Khmer OS Battambang", size: 11 };
              cell.border = {
                top: { style: 'thin', color: { argb: 'FF000000' } },
                left: { style: 'thin', color: { argb: 'FF000000' } },
                bottom: { style: 'thin', color: { argb: 'FF000000' } },
                right: { style: 'thin', color: { argb: 'FF000000' } },
              };

              if (i === 1 || i === 2 || i === 4 || i === 5 || i === 6 || i === 7 || i === 8 || i === 11) {
                cell.alignment = { vertical: 'middle', horizontal: 'center' };
              } else if (i === 9 || i === 10) {
                cell.alignment = { vertical: 'middle', horizontal: 'right' };
                cell.numFmt = '$#,##0.00';
              } else {
                cell.alignment = { vertical: 'middle', horizontal: 'left' };
              }
            }
          });

          // Spacer row
          ws.addRow([]);

          // Summary footer row
          const totalRow = ws.addRow([
            "សរុបរួម (Grand Total)",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            sumTotalFees,
            sumTotalPaid,
            "",
            ""
          ]);
          totalRow.height = 22;

          for (let i = 1; i <= 12; i++) {
            const cell = totalRow.getCell(i);
            cell.font = { name: "Khmer OS Battambang", size: 11, bold: true };
            cell.fill = {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'FFF1F5F9' } // slate 100
            };
            cell.border = {
              top: { style: 'thin', color: { argb: 'FF000000' } },
              left: { style: 'thin', color: { argb: 'FF000000' } },
              bottom: { style: 'thin', color: { argb: 'FF000000' } },
              right: { style: 'thin', color: { argb: 'FF000000' } },
            };

            if (i === 1) {
              cell.alignment = { vertical: 'middle', horizontal: 'left' };
            } else if (i === 9 || i === 10) {
              cell.alignment = { vertical: 'middle', horizontal: 'right' };
              cell.numFmt = '$#,##0.00';
            } else {
              cell.alignment = { vertical: 'middle', horizontal: 'center' };
            }
          }
        });

        const finalMonthText = exportMonth === "All" ? "AllMonths" : exportMonth;
        const fileSuffixText = exportScope === "active" ? `Class_${selectedClassId}` : "All_Classes";
        const finalFilename = `Sophon_Billing_Report_${exportYear}_${finalMonthText}_${fileSuffixText}.xlsx`;

        workbook.xlsx.writeBuffer().then((buffer) => {
          const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
          const url = window.URL.createObjectURL(blob);
          const anchor = document.createElement('a');
          anchor.href = url;
          anchor.download = finalFilename;
          document.body.appendChild(anchor);
          anchor.click();
          document.body.removeChild(anchor);
          window.URL.revokeObjectURL(url);

          setExportSuccessMessage(`ទាញយកជោគជ័យ! ឯកសារ "${finalFilename}" ត្រូវបានបញ្ជូនទៅកុំព្យូទ័ររបស់អ្នក។`);
          setTimeout(() => setExportSuccessMessage(null), 8000);
        });

      } catch (err: any) {
        console.error(err);
        alert(`ការទាញយក Excel បានបរាជ័យ៖ ${err.message || err}`);
      } finally {
        setIsExporting(false);
      }
    }, 400);
  };

  const handleExportActiveClassToExcel = () => {
    setIsExporting(true);
    setExportSuccessMessage(null);

    setTimeout(() => {
      try {
        const cls = classes.find(c => c.id === selectedClassId);

        if (!cls) {
          alert("គ្មានថ្នាក់រៀនសម្រាប់ទាញយកទេ!");
          setIsExporting(false);
          return;
        }

        const workbook = new ExcelJS.Workbook();
        const schoolNameKh = orgProfile?.orgNameKh || "វិទ្យាស្ថានបច្ចេកវិទ្យា និងភាសា សោភ័ណ";
        const monthObj = monthsList.find(m => m.value === rosterMonth);
        const monthName = rosterMonth === "All" ? "គ្រប់ខែទាំងអស់" : (monthObj ? monthObj.nameKh : rosterMonth);
        const periodText = `ពេលវេលា៖ ខែ ${monthName} ឆ្នាំ ${rosterYear}`;
        const classDetailsText = `ថ្នាក់រៀន៖ ${cls.name} | គ្រូបង្រៀន៖ ${cls.teacher} | ម៉ោងសិក្សា៖ ${cls.schedule}`;

        const classStudentsList = students.filter(s => s.classId === cls.id);
        const sheetTabName = cls.name.replace(/[*\\?\/\[\]]/g, "").slice(0, 30) || `Class ${cls.id}`;
        
        const ws = workbook.addWorksheet(sheetTabName);

        // Turn on Page Layout view with visible gridlines
        ws.views = [{ state: 'pageLayout', showGridLines: true } as any];

        ws.pageSetup = {
          paperSize: 9, // A4
          orientation: 'landscape',
          margins: {
            left: 0.25, right: 0.25,
            top: 0.75, bottom: 0.75,
            header: 0.3, footer: 0.3
          }
        };

        // Title info rows
        const schoolRow = ws.addRow([schoolNameKh]);
        const reportTitleRow = ws.addRow(["របាយការណ៍បង់ប្រាក់សិក្សារបស់សិស្ស"]);
        const timeRow = ws.addRow([periodText]);
        const detailsRow = ws.addRow([classDetailsText]);
        ws.addRow([]); // spacer row

        // Set column configurations
        ws.columns = [
          { key: 'no', width: 7 },         // ល.រ
          { key: 'name', width: 23 },       // ឈ្មោះសិស្ស
          { key: 'gender', width: 9 },      // ភេទ
          { key: 'phone', width: 17 },      // លេខទូរស័ព្ទ
          { key: 'status', width: 20 },     // ស្ថានភាពបង់ប្រាក់
          { key: 'date', width: 14 },       // ថ្ងៃបង់ប្រាក់
          { key: 'fee', width: 14 },        // ថ្លៃសិក្សា
          { key: 'paid', width: 15 },       // ប្រាក់បានបង់
          { key: 'method', width: 16 },     // វិធីសាស្ត្របង់
          { key: 'note', width: 18 }        // សម្គាល់
        ];

        // Header and metadata formatting
        schoolRow.getCell(1).font = { name: "Khmer OS Battambang", size: 13, bold: true };
        reportTitleRow.getCell(1).font = { name: "Khmer OS Battambang", size: 11, bold: true };
        timeRow.getCell(1).font = { name: "Khmer OS Battambang", size: 10, bold: true };
        detailsRow.getCell(1).font = { name: "Khmer OS Battambang", size: 10, italic: true };

        // Table Header
        const headerRow = ws.addRow([
          "ល.រ",
          "ឈ្មោះសិស្ស",
          "ភេទ",
          "លេខទូរស័ព្ទ",
          "ស្ថានភាពបង់ប្រាក់",
          "ថ្ងៃបង់ប្រាក់",
          "ថ្លៃសិក្សា",
          "ប្រាក់បានបង់",
          "វិធីសាស្ត្របង់",
          "សម្គាល់"
        ]);
        headerRow.height = 25;

        for (let i = 1; i <= 10; i++) {
          const cell = headerRow.getCell(i);
          cell.font = { name: "Khmer OS Battambang", size: 11, bold: true };
          cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFCBD5E1' } // slate 300
          };
          cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
          cell.border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } },
          };
        }

        const translateMethodToKh = (method: string): string => {
          if (!method || method === "-") return "-";
          const m = method.toLowerCase();
          if (m.includes("cash") || m.includes("លុយ") || m.includes("សាច់")) return "សាច់ប្រាក់";
          if (m.includes("aba") || m.includes("bank") || m.includes("transfer") || m.includes("ផ្ទេរ")) return "ផ្ទេរតាមធនាគារ (ABA)";
          if (m.includes("wing")) return "វីង";
          if (m.includes("true")) return "ទ្រូម៉ាន់នី";
          return method;
        };

        let counter = 1;
        let sumTotalFees = 0;
        let sumTotalPaid = 0;

        classStudentsList.forEach((stud) => {
          const matchingPeriodInvoices = invoices.filter((inv) => {
            if (inv.studentId !== stud.id || inv.classId !== cls.id) return false;
            
            const invYear = inv.date.substring(0, 4);
            const invMonth = inv.date.substring(5, 7);
            
            const yearMatch = invYear === rosterYear;
            const monthMatch = rosterMonth === "All" || invMonth === rosterMonth;
            
            return yearMatch && monthMatch;
          });

          const sorted = [...matchingPeriodInvoices].sort((a, b) => b.date.localeCompare(a.date));
          const latestInv = sorted[0];

          let rowStatus = "មិនទាន់បង់ប្រាក់";
          let rowPaidDate = "-";
          let rowFeeValue = cls.defaultFee;
          let rowPaidValue = 0;
          let rowMethod = "-";
          let rowNote = "";

          if (latestInv) {
            if (latestInv.status === PaymentStatus.Paid) {
              rowStatus = "បង់រួចរាល់";
            } else if (latestInv.status === PaymentStatus.Partial) {
              rowStatus = "បង់បានខ្លះ";
            } else {
              rowStatus = "ជំពាក់";
            }
            rowPaidDate = latestInv.date;
            rowPaidValue = latestInv.paidAmount;
            rowMethod = translateMethodToKh(latestInv.paymentMethod);
            rowNote = latestInv.note || "";

            const targetItem = latestInv.items.find(item => 
              item.description.includes(cls.name) || 
              item.description.toLowerCase().includes("tuition") || 
              item.description.toLowerCase().includes("រៀន")
            );
            rowFeeValue = targetItem ? targetItem.price * targetItem.quantity : latestInv.total;
          }

          sumTotalPaid += rowPaidValue;
          sumTotalFees += rowFeeValue;

          const dataRow = ws.addRow([
            counter++,
            stud.name,
            stud.gender === Gender.Female ? "ស្រី" : "ប្រុស",
            stud.phone,
            rowStatus,
            rowPaidDate,
            rowFeeValue,
            rowPaidValue,
            rowMethod,
            rowNote
          ]);
          dataRow.height = 20;

          for (let i = 1; i <= 10; i++) {
            const cell = dataRow.getCell(i);
            cell.font = { name: "Khmer OS Battambang", size: 11 };
            cell.border = {
              top: { style: 'thin', color: { argb: 'FF000000' } },
              left: { style: 'thin', color: { argb: 'FF000000' } },
              bottom: { style: 'thin', color: { argb: 'FF000000' } },
              right: { style: 'thin', color: { argb: 'FF000000' } },
            };

            if (i === 1 || i === 3 || i === 4 || i === 5 || i === 6 || i === 9) {
              cell.alignment = { vertical: 'middle', horizontal: 'center' };
            } else if (i === 7 || i === 8) {
              cell.alignment = { vertical: 'middle', horizontal: 'right' };
              cell.numFmt = '$#,##0.00';
            } else {
              cell.alignment = { vertical: 'middle', horizontal: 'left' };
            }
          }
        });

        // Blank spacer row
        ws.addRow([]);

        // Sum Row
        const totalRow = ws.addRow([
          "សរុបរួម",
          "",
          "",
          "",
          "",
          "",
          sumTotalFees,
          sumTotalPaid,
          "",
          ""
        ]);
        totalRow.height = 22;

        for (let i = 1; i <= 10; i++) {
          const cell = totalRow.getCell(i);
          cell.font = { name: "Khmer OS Battambang", size: 11, bold: true };
          cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFF1F5F9' } // slate 100
          };
          cell.border = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } },
          };

          if (i === 1) {
            cell.alignment = { vertical: 'middle', horizontal: 'left' };
          } else if (i === 7 || i === 8) {
            cell.alignment = { vertical: 'middle', horizontal: 'right' };
            cell.numFmt = '$#,##0.00';
          } else {
            cell.alignment = { vertical: 'middle', horizontal: 'center' };
          }
        }

        const finalMonthText = rosterMonth === "All" ? "AllMonths" : rosterMonth;
        const finalFilename = `Sophon_Class_Report_${cls.name}_${rosterYear}_${finalMonthText}.xlsx`;

        workbook.xlsx.writeBuffer().then((buffer) => {
          const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
          const url = window.URL.createObjectURL(blob);
          const anchor = document.createElement('a');
          anchor.href = url;
          anchor.download = finalFilename;
          document.body.appendChild(anchor);
          anchor.click();
          document.body.removeChild(anchor);
          window.URL.revokeObjectURL(url);

          setExportSuccessMessage(`ទាញយកជោគជ័យ! ឯកសារ "${finalFilename}" ត្រូវបានបញ្ជូនទៅកុំព្យូទ័ររបស់អ្នក។`);
          setTimeout(() => setExportSuccessMessage(null), 8000);
        });

      } catch (err: any) {
        console.error(err);
        alert(`ការទាញយក Excel បានបរាជ័យ៖ ${err.message || err}`);
      } finally {
        setIsExporting(false);
      }
    }, 400);
  };

  const handleExportAllClassesToExcel = () => {
    setIsExporting(true);
    setExportSuccessMessage(null);

    setTimeout(() => {
      try {
        if (classes.length === 0) {
          alert("គ្មានថ្នាក់រៀនសម្រាប់ទាញយកទេ!");
          setIsExporting(false);
          return;
        }

        const workbook = new ExcelJS.Workbook();
        const schoolNameKh = orgProfile?.orgNameKh || "វិទ្យាស្ថានបច្ចេកវិទ្យា និងភាសា សោភ័ណ";
        const monthObj = monthsList.find(m => m.value === rosterMonth);
        const monthName = rosterMonth === "All" ? "គ្រប់ខែទាំងអស់" : (monthObj ? monthObj.nameKh : rosterMonth);
        const periodText = `ពេលវេលា៖ ខែ ${monthName} ឆ្នាំ ${rosterYear}`;

        const translateMethodToKh = (method: string): string => {
          if (!method || method === "-") return "-";
          const m = method.toLowerCase();
          if (m.includes("cash") || m.includes("លុយ") || m.includes("សាច់")) return "សាច់ប្រាក់";
          if (m.includes("aba") || m.includes("bank") || m.includes("transfer") || m.includes("ផ្ទេរ")) return "ផ្ទេរតាមធនាគារ (ABA)";
          if (m.includes("wing")) return "វីង";
          if (m.includes("true")) return "ទ្រូម៉ាន់នី";
          return method;
        };

        classes.forEach((cls) => {
          const classDetailsText = `ថ្នាក់រៀន៖ ${cls.name} | គ្រូបង្រៀន៖ ${cls.teacher} | ម៉ោងសិក្សា៖ ${cls.schedule}`;
          const classStudentsList = students.filter(s => s.classId === cls.id);
          const sheetTabName = cls.name.replace(/[*\\?\/\[\]]/g, "").slice(0, 30) || `Class ${cls.id}`;

          const ws = workbook.addWorksheet(sheetTabName);

          // Turn on Page Layout view with visible gridlines
          ws.views = [{ state: 'pageLayout', showGridLines: true } as any];

          ws.pageSetup = {
            paperSize: 9, // A4
            orientation: 'landscape',
            margins: {
              left: 0.25, right: 0.25,
              top: 0.75, bottom: 0.75,
              header: 0.3, footer: 0.3
            }
          };

          // Title info rows
          const schoolRow = ws.addRow([schoolNameKh]);
          const reportTitleRow = ws.addRow(["របាយការណ៍បង់ប្រាក់សិក្សារបស់សិស្ស"]);
          const timeRow = ws.addRow([periodText]);
          const detailsRow = ws.addRow([classDetailsText]);
          ws.addRow([]); // spacer

          // Set column configuration widths
          ws.columns = [
            { key: 'no', width: 7 },         // ល.រ
            { key: 'name', width: 23 },       // ឈ្មោះសិស្ស
            { key: 'gender', width: 9 },      // ភេទ
            { key: 'phone', width: 17 },      // លេខទូរស័ព្ទ
            { key: 'status', width: 20 },     // ស្ថានភាពបង់ប្រាក់
            { key: 'date', width: 14 },       // ថ្ងៃបង់ប្រាក់
            { key: 'fee', width: 14 },        // ថ្លៃសិក្សា
            { key: 'paid', width: 15 },       // ប្រាក់បានបង់
            { key: 'method', width: 16 },     // វិធីសាស្ត្របង់
            { key: 'note', width: 18 }        // សម្គាល់
          ];

          // Format titles
          schoolRow.getCell(1).font = { name: "Khmer OS Battambang", size: 13, bold: true };
          reportTitleRow.getCell(1).font = { name: "Khmer OS Battambang", size: 11, bold: true };
          timeRow.getCell(1).font = { name: "Khmer OS Battambang", size: 10, bold: true };
          detailsRow.getCell(1).font = { name: "Khmer OS Battambang", size: 10, italic: true };

          // Column Header Row
          const headerRow = ws.addRow([
            "ល.រ",
            "ឈ្មោះសិស្ស",
            "ភេទ",
            "លេខទូរស័ព្ទ",
            "ស្ថានភាពបង់ប្រាក់",
            "ថ្ងៃបង់ប្រាក់",
            "ថ្លៃសិក្សា",
            "ប្រាក់បានបង់",
            "វិធីសាស្ត្របង់",
            "សម្គាល់"
          ]);
          headerRow.height = 25;

          for (let i = 1; i <= 10; i++) {
            const cell = headerRow.getCell(i);
            cell.font = { name: "Khmer OS Battambang", size: 11, bold: true };
            cell.fill = {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'FFCBD5E1' } // slate 300
            };
            cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
            cell.border = {
              top: { style: 'thin', color: { argb: 'FF000000' } },
              left: { style: 'thin', color: { argb: 'FF000000' } },
              bottom: { style: 'thin', color: { argb: 'FF000000' } },
              right: { style: 'thin', color: { argb: 'FF000000' } },
            };
          }

          let counter = 1;
          let sumTotalFees = 0;
          let sumTotalPaid = 0;

          classStudentsList.forEach((stud) => {
            const matchingPeriodInvoices = invoices.filter((inv) => {
              if (inv.studentId !== stud.id || inv.classId !== cls.id) return false;
              const invYear = inv.date.substring(0, 4);
              const invMonth = inv.date.substring(5, 7);
              const yearMatch = invYear === rosterYear;
              const monthMatch = rosterMonth === "All" || invMonth === rosterMonth;
              return yearMatch && monthMatch;
            });

            const sorted = [...matchingPeriodInvoices].sort((a, b) => b.date.localeCompare(a.date));
            const latestInv = sorted[0];

            let rowStatus = "មិនទាន់បង់ប្រាក់";
            let rowPaidDate = "-";
            let rowFeeValue = cls.defaultFee;
            let rowPaidValue = 0;
            let rowMethod = "-";
            let rowNote = "";

            if (latestInv) {
              if (latestInv.status === PaymentStatus.Paid) {
                rowStatus = "បង់រួចរាល់";
              } else if (latestInv.status === PaymentStatus.Partial) {
                rowStatus = "បង់បានខ្លះ";
              } else {
                rowStatus = "ជំពាក់";
              }
              rowPaidDate = latestInv.date;
              rowPaidValue = latestInv.paidAmount;
              rowMethod = translateMethodToKh(latestInv.paymentMethod);
              rowNote = latestInv.note || "";

              const targetItem = latestInv.items.find(item => 
                item.description.includes(cls.name) || 
                item.description.toLowerCase().includes("tuition") || 
                item.description.toLowerCase().includes("រៀន")
              );
              rowFeeValue = targetItem ? targetItem.price * targetItem.quantity : latestInv.total;
            }

            sumTotalPaid += rowPaidValue;
            sumTotalFees += rowFeeValue;

            const dataRow = ws.addRow([
              counter++,
              stud.name,
              stud.gender === Gender.Female ? "ស្រី" : "ប្រុស",
              stud.phone,
              rowStatus,
              rowPaidDate,
              rowFeeValue,
              rowPaidValue,
              rowMethod,
              rowNote
            ]);
            dataRow.height = 20;

            for (let i = 1; i <= 10; i++) {
              const cell = dataRow.getCell(i);
              cell.font = { name: "Khmer OS Battambang", size: 11 };
              cell.border = {
                top: { style: 'thin', color: { argb: 'FF000000' } },
                left: { style: 'thin', color: { argb: 'FF000000' } },
                bottom: { style: 'thin', color: { argb: 'FF000000' } },
                right: { style: 'thin', color: { argb: 'FF000000' } },
              };

              if (i === 1 || i === 3 || i === 4 || i === 5 || i === 6 || i === 9) {
                cell.alignment = { vertical: 'middle', horizontal: 'center' };
              } else if (i === 7 || i === 8) {
                cell.alignment = { vertical: 'middle', horizontal: 'right' };
                cell.numFmt = '$#,##0.00';
              } else {
                cell.alignment = { vertical: 'middle', horizontal: 'left' };
              }
            }
          });

          // Empty row
          ws.addRow([]);

          // Sum row
          const totalRow = ws.addRow([
            "សរុបរួម",
            "",
            "",
            "",
            "",
            "",
            sumTotalFees,
            sumTotalPaid,
            "",
            ""
          ]);
          totalRow.height = 22;

          for (let i = 1; i <= 10; i++) {
            const cell = totalRow.getCell(i);
            cell.font = { name: "Khmer OS Battambang", size: 11, bold: true };
            cell.fill = {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'FFF1F5F9' } // slate 100
            };
            cell.border = {
              top: { style: 'thin', color: { argb: 'FF000000' } },
              left: { style: 'thin', color: { argb: 'FF000000' } },
              bottom: { style: 'thin', color: { argb: 'FF000000' } },
              right: { style: 'thin', color: { argb: 'FF000000' } },
            };

            if (i === 1) {
              cell.alignment = { vertical: 'middle', horizontal: 'left' };
            } else if (i === 7 || i === 8) {
              cell.alignment = { vertical: 'middle', horizontal: 'right' };
              cell.numFmt = '$#,##0.00';
            } else {
              cell.alignment = { vertical: 'middle', horizontal: 'center' };
            }
          }
        });

        const finalMonthText = rosterMonth === "All" ? "AllMonths" : rosterMonth;
        const finalFilename = `Sophon_All_Classes_Report_${rosterYear}_${finalMonthText}.xlsx`;

        workbook.xlsx.writeBuffer().then((buffer) => {
          const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
          const url = window.URL.createObjectURL(blob);
          const anchor = document.createElement('a');
          anchor.href = url;
          anchor.download = finalFilename;
          document.body.appendChild(anchor);
          anchor.click();
          document.body.removeChild(anchor);
          window.URL.revokeObjectURL(url);

          setExportSuccessMessage(`ទាញយកជោគជ័យ! បញ្ជីគ្រប់ថ្នាក់ទាំងអស់ត្រូវបានចងក្រងក្នុងសន្លឹកបៀ Excel ផ្សេងៗគ្នាក្នុង File តែមួយ។`);
          setTimeout(() => setExportSuccessMessage(null), 8000);
        });

      } catch (err: any) {
        console.error(err);
        alert(`ការទាញយក Excel បានបរាជ័យ៖ ${err.message || err}`);
      } finally {
        setIsExporting(false);
      }
    }, 400);
  };

  // New Student Roster State
  const [newStudName, setNewStudName] = useState("");
  const [newStudGender, setNewStudGender] = useState<Gender>(Gender.Male);
  const [newStudPhone, setNewStudPhone] = useState("");

  // Transfer Student State
  const [transferringStudent, setTransferringStudent] = useState<Student | null>(null);
  const [transferTargetClassId, setTransferTargetClassId] = useState<string>("");

  // Delete Student State
  const [deletingStudent, setDeletingStudent] = useState<Student | null>(null);

  // Edit Student State
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [editStudName, setEditStudName] = useState("");
  const [editStudGender, setEditStudGender] = useState<Gender>(Gender.Male);
  const [editStudPhone, setEditStudPhone] = useState("");

  const startEditStudent = (stud: Student) => {
    setEditingStudent(stud);
    setEditStudName(stud.name);
    setEditStudGender(stud.gender);
    setEditStudPhone(stud.phone);
  };

  const handleEditStudentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent || !editStudName.trim() || !onUpdateStudent) return;

    onUpdateStudent(editingStudent.id, {
      name: editStudName.trim(),
      gender: editStudGender,
      phone: editStudPhone.trim() || "គ្មានលេខសហការ"
    });

    setEditingStudent(null);
  };

  // Edit Class State
  const [editingClass, setEditingClass] = useState<Class | null>(null);
  const [editClassName, setEditClassName] = useState("");
  const [editClassTeacher, setEditClassTeacher] = useState("");
  const [editClassSchedule, setEditClassSchedule] = useState("");
  const [editClassFee, setEditClassFee] = useState<number>(30);

  const startEditClass = (cls: Class) => {
    setEditingClass(cls);
    setEditClassName(cls.name);
    setEditClassTeacher(cls.teacher);
    setEditClassSchedule(cls.schedule);
    setEditClassFee(cls.defaultFee);
  };

  const handleEditClassSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClass || !editClassName.trim() || !onUpdateClass) return;

    onUpdateClass(editingClass.id, {
      name: editClassName.trim(),
      teacher: editClassTeacher.trim() || "មិនទាន់កំណត់ (TBD)",
      schedule: editClassSchedule.trim() || "ចន្ទ - សុក្រ",
      defaultFee: Number(editClassFee) || 0,
    });

    setEditingClass(null);
  };

  const activeClass = classes.find((c) => c.id === selectedClassId);

  // Filter students belonging to the active class
  const classStudents = students.filter((s) => s.classId === selectedClassId);

  // Sub-filter by search query (name or phone)
  const filteredClassStudents = classStudents.filter(
    (s) =>
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.phone.includes(searchTerm)
  );

  // Stats for the active class students
  const getClassStudentPaidStatus = (studId: string) => {
    // Find latest invoice for this student in this class for the selected period
    const studentInvoices = invoices.filter((inv) => {
      const classMatch = inv.classId === selectedClassId;
      const studentMatch = inv.studentId === studId;
      if (!classMatch || !studentMatch) return false;
      
      if (rosterMonth === "All") return true;
      const invYear = inv.date.substring(0, 4);
      const invMonth = inv.date.substring(5, 7);
      return invYear === rosterYear && invMonth === rosterMonth;
    });

    if (studentInvoices.length === 0) {
      if (rosterMonth === "All") {
        return { label: t.noInvoice, color: "bg-slate-100 text-slate-500 border-slate-205" };
      } else {
        const mObj = monthsList.find(m => m.value === rosterMonth);
        const mKh = mObj ? (language === "kh" ? mObj.nameKh : mObj.nameEn) : rosterMonth;
        return { 
          label: language === "kh" ? `មិនទាន់បង់ទេ (ខែ ${mKh})` : `Unpaid (${mKh})`, 
          color: "bg-rose-50 text-rose-600 border-rose-200 font-bold" 
        };
      }
    }

    // Sort by date newest first
    const sorted = [...studentInvoices].sort((a, b) => b.date.localeCompare(a.date));
    const latest = sorted[0];

    if (latest.status === PaymentStatus.Paid) {
      return { label: t.paid, color: "bg-emerald-50 text-emerald-700 border-emerald-200" };
    } else if (latest.status === PaymentStatus.Partial) {
      return { label: t.partial, color: "bg-amber-50 text-amber-700 border-amber-200 font-medium" };
    } else {
      return { label: t.unpaid, color: "bg-rose-50 text-rose-700 border-rose-250 font-bold" };
    }
  };

  const getStudentTotalPaid = (studId: string) => {
    const studentInvoices = invoices.filter((inv) => {
      const classMatch = inv.classId === selectedClassId;
      const studentMatch = inv.studentId === studId;
      if (!classMatch || !studentMatch) return false;
      
      if (rosterMonth === "All") return true;
      const invYear = inv.date.substring(0, 4);
      const invMonth = inv.date.substring(5, 7);
      return invYear === rosterYear && invMonth === rosterMonth;
    });
    const sum = studentInvoices.reduce((acc, inv) => acc + inv.paidAmount, 0);
    return sum;
  };

  const getStudentInvoices = (studId: string) => {
    return invoices.filter((inv) => {
      const classMatch = inv.classId === selectedClassId;
      const studentMatch = inv.studentId === studId;
      if (!classMatch || !studentMatch) return false;
      
      if (rosterMonth === "All") return true;
      const invYear = inv.date.substring(0, 4);
      const invMonth = inv.date.substring(5, 7);
      return invYear === rosterYear && invMonth === rosterMonth;
    });
  };

  const handleAddStudentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStudName.trim() || !selectedClassId) return;

    onAddStudentToClass({
      name: newStudName.trim(),
      gender: newStudGender,
      phone: newStudPhone.trim() || "គ្មានលេខសហការ",
      classId: selectedClassId
    });

    setNewStudName("");
    setNewStudGender(Gender.Male);
    setNewStudPhone("");
    setShowRosterAddModal(false);
  };

  return (
    <div className="space-y-6">
      {/* SECTION 1: CLASS SELECTION CARDS */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-bold text-slate-800">ថ្នាក់រៀនសកម្មទាំងអស់ (Designated Classes)</h3>
            <p className="text-xs text-slate-400">សូមជ្រើសរើសថ្នាក់រៀនណាមួយ ដើម្បីពិនិត្យ ឬគ្រប់គ្រងបញ្ជីឈ្មោះសិស្ស</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {classes.map((cls) => {
            const hasStudentsCount = students.filter((s) => s.classId === cls.id).length;
            const isSelected = cls.id === selectedClassId;

            return (
              <div
                key={cls.id}
                onClick={() => setSelectedClassId(cls.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    setSelectedClassId(cls.id);
                  }
                }}
                role="button"
                tabIndex={0}
                className={`text-left p-5 rounded-2xl border transition-all relative cursor-pointer outline-hidden ${
                  isSelected
                    ? "bg-gradient-to-br from-teal-50 to-white border-teal-500 shadow-sm ring-2 ring-teal-500/5 font-sans"
                    : "bg-white border-slate-100 hover:border-slate-300 hover:shadow-xs hover:bg-slate-50/40"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="p-2 rounded-xl bg-slate-100 text-slate-600">
                    <BookOpen size={18} className={isSelected ? "text-teal-600" : ""} />
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        startEditClass(cls);
                      }}
                      className="p-1 px-2 bg-amber-50 hover:bg-amber-100 border border-amber-200/50 text-amber-700 text-[10px] font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1 shrink-0"
                      title="កែសម្រួលគំរូថ្នាក់"
                    >
                      <Pencil size={11} /> កែប្រែ
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (hasStudentsCount > 0) {
                          setClassDeleteErrorLocal(`មិនអាចលុបថ្នាក់ "${cls.name}" នេះបានទេ ព្រោះមានសិស្សកំពុងសិក្សាក្នុងថ្នាក់នេះនៅឡើយ! (Cannot delete class with active students)`);
                        } else {
                          setDeletingClassLocal(cls);
                        }
                      }}
                      className="p-1 px-2.5 bg-rose-50 hover:bg-rose-100 border border-rose-200/50 text-rose-700 text-[10px] font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1 shrink-0"
                      title="លុបថ្នាក់សិក្សា"
                    >
                      <Trash2 size={11} /> លុប
                    </button>
                    
                    <span className="text-xs font-semibold px-2.5 py-1 bg-slate-100 rounded-full text-slate-500 flex items-center gap-1 font-mono shrink-0">
                      <Users size={12} /> {hasStudentsCount} {t.studentUnits}
                    </span>

                    {isSelected && (
                      <span className="bg-teal-500 text-white rounded-full p-0.5 shrink-0 flex items-center justify-center">
                        <Check size={11} strokeWidth={3} />
                      </span>
                    )}
                  </div>
                </div>

                <h4 className="font-bold text-slate-800 mt-4 line-clamp-1 text-sm">
                  {cls.name}
                </h4>

                <div className="space-y-1.5 mt-3 text-xs text-slate-500">
                  <p className="flex items-center gap-1.5 line-clamp-1">
                    👩‍🏫 {language === "kh" ? "គ្រូ៖" : "Tch:"} <span className="font-medium text-slate-700">{cls.teacher}</span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Calendar size={13} /> {language === "kh" ? "ម៉ោង៖" : "Sched:"} <span className="font-medium text-slate-705">{cls.schedule}</span>
                  </p>
                  <p className="flex items-center gap-1.5 font-semibold text-slate-700">
                    💵 {language === "kh" ? "តម្លៃសិក្សា៖" : "Fee:"} <span className="font-bold font-mono text-teal-600">${cls.defaultFee}</span> / {language === "kh" ? "ខែ" : "mo"}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>



      {/* SECTION 2: STUDENT ROSTER LIST TABLE */}
      {activeClass && (
        <div className="bg-white rounded-3xl border border-slate-100 shadow-xs overflow-hidden font-sans">
          {/* Card Header for Active Class with Title & Actions */}
          <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <span className="text-[10px] font-bold text-teal-600 tracking-wider uppercase bg-teal-50 px-2 py-0.5 rounded-md">
                {language === "kh" ? "ថ្នាក់កំពុងមើល" : "Active Class Table"}
              </span>
              <h3 className="text-lg font-bold text-slate-800 mt-1">
                {activeClass.name}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {language === "kh" ? "គ្រូបង្រៀន៖" : "Teacher:"} <span className="font-semibold text-slate-700">{activeClass.teacher}</span> | {language === "kh" ? "ម៉ោងសិក្សា៖" : "Schedule:"} {activeClass.schedule}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Search input */}
              <div className="relative">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={t.searchRosters}
                  className="pl-8 pr-4 py-1.5 bg-white border border-slate-250 rounded-xl text-xs focus:ring-1 focus:ring-teal-500 outline-hidden w-48 transition-all"
                />
              </div>

              {/* Edit Class Info */}
              <button
                type="button"
                onClick={() => startEditClass(activeClass)}
                className="bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-700 rounded-xl py-1.5 px-3.5 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
                title={language === "kh" ? "កែសម្រួលព័ត៌មានថ្នាក់រៀននេះ" : "Edit classroom profile"}
              >
                <Pencil size={13} /> {t.editClassBtn}
              </button>

              {/* Download Excel */}
              <button
                type="button"
                onClick={handleExportActiveClassToExcel}
                className="bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 rounded-xl py-1.5 px-3.5 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer font-sans"
                title={language === "kh" ? "ទាញយកបញ្ជីឈ្មោះថ្នាក់នេះជា Excel" : "Export this class to Excel"}
              >
                <FileSpreadsheet size={13} className="text-emerald-600" />
                {t.downloadExcel}
              </button>

              {/* Download All Excel */}
              <button
                type="button"
                onClick={handleExportAllClassesToExcel}
                className="bg-emerald-600 hover:bg-emerald-700 border border-emerald-500 text-white rounded-xl py-1.5 px-3.5 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer font-sans shadow-2xs"
                title={language === "kh" ? "ទាញយកគ្រប់ថ្នាក់ទាំងអស់ក្នុង File តែមួយជា Excel" : "Export all classes in a single file to Excel"}
              >
                <FileSpreadsheet size={13} className="text-white" />
                {language === "kh" ? "ទាញយកទាំងអស់ជា Excel" : "Download All Excel"}
              </button>

              {/* Add directly to roster */}
              <button
                onClick={() => setShowRosterAddModal(true)}
                className="bg-teal-600 hover:bg-teal-700 text-white rounded-xl py-1.5 px-3.5 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Plus size={14} /> {t.addStudentBtn}
              </button>
            </div>
          </div>

          {/* Monthly Payment Filter Toolbar */}
          <div className="bg-slate-50/70 p-4 border-b border-slate-100 flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
              <span className="text-xs font-semibold text-slate-600 shrink-0 flex items-center gap-1.5">
                📅 {t.selectMonthLabel}
              </span>
              <div className="flex items-center gap-2">
                {/* Roster Month Select */}
                <select
                  value={rosterMonth}
                  onChange={(e) => setRosterMonth(e.target.value)}
                  className="bg-white px-3 py-1.5 border border-slate-205 hover:bg-slate-50 cursor-pointer rounded-xl text-xs font-bold text-slate-800 focus:ring-2 focus:ring-teal-500/10 focus:border-teal-500 outline-hidden transition-all"
                >
                  <option value="All">{t.allMonths}</option>
                  {monthsList.map((m) => (
                    <option key={m.value} value={m.value}>
                      {language === "kh" ? `ខែ ${m.nameKh}` : m.nameEn}
                    </option>
                  ))}
                </select>

                {/* Roster Year Select */}
                <select
                  value={rosterYear}
                  onChange={(e) => setRosterYear(e.target.value)}
                  className="bg-white px-3 py-1.5 border border-slate-205 hover:bg-slate-50 cursor-pointer rounded-xl text-xs font-bold text-slate-800 focus:ring-2 focus:ring-teal-500/10 focus:border-teal-500 outline-hidden transition-all font-sans"
                >
                  {[2024, 2025, 2026, 2027, 2028, 2029, 2030].map((yr) => (
                    <option key={yr} value={yr.toString()}>
                      {language === "kh" ? `ឆ្នាំ ${yr}` : yr}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Live Stats Row */}
            <div className="flex flex-wrap items-center gap-2 font-sans">
              <span className="text-[10px] uppercase font-bold text-slate-400 bg-slate-100 px-2.5 py-1 rounded">
                {language === "kh" ? "សង្ខេបការបង់ប្រាក់" : "Payment Overview"} ({rosterMonth === "All" ? (language === "kh" ? "គ្រប់ខែសិក្សា" : "All Months") : `${language === "kh" ? "ខែ" : ""} ${monthsList.find(m => m.value === rosterMonth)?.[language === "kh" ? "nameKh" : "nameEn"]}`}) :
              </span>
              <span className="text-xs font-semibold bg-white border border-slate-200 px-3 py-1 rounded-full text-slate-700 flex items-center shadow-3xs">
                {language === "kh" ? "សិស្សសរុប:" : "Total Students:"} <strong className="text-slate-800 ml-1.5 font-bold font-mono">{filteredClassStudents.length}</strong>
              </span>
              <span className="text-xs font-semibold bg-emerald-50 border border-emerald-100 px-3 py-1 rounded-full text-emerald-800 flex items-center shadow-3xs">
                {language === "kh" ? "បង់រួច:" : "Paid:"} <strong className="text-emerald-700 ml-1.5 font-bold font-mono">
                  {filteredClassStudents.reduce((acc, stud) => {
                    const st = getClassStudentPaidStatus(stud.id);
                    return acc + (st.label === t.paid ? 1 : 0);
                  }, 0)}
                </strong>
              </span>
              <span className="text-xs font-semibold bg-rose-50 border border-rose-100 px-3 py-1 rounded-full text-rose-800 flex items-center shadow-3xs">
                {language === "kh" ? "មិនទាន់បង់:" : "Unpaid:"} <strong className="text-rose-600 ml-1.5 font-bold font-mono">
                  {filteredClassStudents.reduce((acc, stud) => {
                    const st = getClassStudentPaidStatus(stud.id);
                    const isPaid = st.label === t.paid;
                    const isPartial = st.label === t.partial;
                    return acc + (!isPaid && !isPartial ? 1 : 0);
                  }, 0)}
                </strong>
              </span>
              {filteredClassStudents.reduce((acc, stud) => {
                const st = getClassStudentPaidStatus(stud.id);
                return acc + (st.label === t.partial ? 1 : 0);
              }, 0) > 0 && (
                <span className="text-xs font-semibold bg-amber-50 border border-amber-100 px-3 py-1 rounded-full text-amber-850 flex items-center shadow-3xs">
                  {language === "kh" ? "បង់បានខ្លះ:" : "Partial:"} <strong className="text-amber-700 ml-1.5 font-bold font-mono">
                    {filteredClassStudents.reduce((acc, stud) => {
                      const st = getClassStudentPaidStatus(stud.id);
                      return acc + (st.label === t.partial ? 1 : 0);
                    }, 0)}
                  </strong>
                </span>
              )}
            </div>
          </div>

          {/* Student Table */}
          <div className="overflow-x-auto">
            {filteredClassStudents.length > 0 ? (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/20 border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="py-3 px-4 text-center w-12">{t.no}</th>
                    <th className="py-3 px-4">{t.studentId}</th>
                    <th className="py-3 px-4">{t.studentName}</th>
                    <th className="py-3 px-4">{t.gender}</th>
                    <th className="py-3 px-4">{t.phone}</th>
                    <th className="py-3 px-4 text-center">
                      {language === "kh" ? "ស្ថានភាពបង់" : "Payment Status"} ({rosterMonth === "All" ? (language === "kh" ? "គ្រប់ខែ" : "All Months") : monthsList.find(m => m.value === rosterMonth)?.[language === "kh" ? "nameKh" : "nameEn"]})
                    </th>
                    <th className="py-3 px-4 text-right">
                      {language === "kh" ? "ប្រាក់បង់" : "Paid Amount"} ({rosterMonth === "All" ? (language === "kh" ? "សរុប" : "Total") : monthsList.find(m => m.value === rosterMonth)?.[language === "kh" ? "nameKh" : "nameEn"]})
                    </th>
                    <th className="py-3 px-4 text-center">{t.activeInvoice}</th>
                    <th className="py-3 px-4 text-center w-28">{t.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredClassStudents.map((stud, idx) => {
                    const payStatus = getClassStudentPaidStatus(stud.id);
                    const totalPaid = getStudentTotalPaid(stud.id);
                    const studInvoices = getStudentInvoices(stud.id);

                    return (
                      <tr key={stud.id} className="hover:bg-slate-50/40 text-xs">
                        {/* No */}
                        <td className="py-3.5 px-4 text-center font-mono text-slate-500">
                          {idx + 1}
                        </td>

                        {/* ID */}
                        <td className="py-3.5 px-4 font-mono text-slate-400">
                          {stud.id}
                        </td>

                        {/* Name */}
                        <td className="py-3.5 px-4 font-semibold text-slate-800">
                          {stud.name}
                        </td>

                        {/* Gender */}
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-sm font-semibold text-[10px] ${
                              stud.gender === Gender.Female
                                ? "bg-pink-50 text-pink-600 border border-pink-100"
                                : "bg-blue-50 text-blue-600 border border-blue-100"
                            }`}
                          >
                            {stud.gender === Gender.Female ? (language === "kh" ? "ស្រី" : "Female") : (language === "kh" ? "ប្រុស" : "Male")}
                          </span>
                        </td>

                        {/* Phone */}
                        <td className="py-3.5 px-4 font-mono text-slate-650">
                          {stud.phone}
                        </td>

                        {/* Payment Status Bar */}
                        <td className="py-3.5 px-4 text-center">
                          <span className={`px-2 py-1 rounded-full text-[10px] font-bold border ${payStatus.color}`}>
                            {payStatus.label}
                          </span>
                        </td>

                        {/* Total Paid */}
                        <td className="py-3.5 px-4 text-right font-bold text-slate-800 font-mono">
                          ${totalPaid.toFixed(2)}
                        </td>

                        {/* Invoices List */}
                        <td className="py-3.5 px-4 text-center">
                          {studInvoices.length > 0 ? (
                            <div className="flex justify-center flex-wrap gap-1">
                              {studInvoices.map((inv) => (
                                <button
                                  key={inv.id}
                                  onClick={() => onSelectInvoiceForPreview(inv)}
                                  className="px-1.5 py-0.5 bg-slate-100 hover:bg-teal-50 hover:text-teal-700 text-slate-600 rounded-md font-mono text-[9px] border border-slate-200 cursor-pointer flex items-center gap-0.5"
                                  title={`${inv.id} - ${inv.date}`}
                                >
                                  <FileText size={9} /> {inv.id.replace("INV-", "")}
                                </button>
                              ))}
                            </div>
                          ) : (
                            <span className="text-[10px] text-slate-300 italic">{language === "kh" ? "គ្មាន" : "None"}</span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-center gap-1.5">
                            {/* Edit Student Info Button */}
                            <button
                              onClick={() => {
                                startEditStudent(stud);
                              }}
                              className="p-1 px-2 bg-amber-50 text-amber-700 hover:bg-amber-500 hover:text-white rounded-lg flex items-center justify-center gap-1 transition-all text-[10px] font-bold cursor-pointer border border-amber-200"
                              title={language === "kh" ? "កែសម្រួលព័ត៌មានលម្អិតសិស្ស" : "Edit student details"}
                            >
                              <Pencil size={11} /> {t.editBtn}
                            </button>

                            {/* Transfer Class Button */}
                            <button
                              onClick={() => {
                                setTransferringStudent(stud);
                                const otherClasses = classes.filter((c) => c.id !== selectedClassId);
                                setTransferTargetClassId(otherClasses[0]?.id || selectedClassId);
                              }}
                              className="p-1 px-2 bg-blue-50 text-blue-600 hover:bg-blue-650 hover:text-white rounded-lg flex items-center justify-center gap-1 transition-all text-[10px] font-bold cursor-pointer border border-blue-100"
                              title={language === "kh" ? "ផ្ទេរថ្នាក់សិក្សា" : "Transfer student"}
                            >
                              <ArrowRightLeft size={11} /> {language === "kh" ? "ផ្ទេរថ្នាក់" : "Transfer"}
                            </button>

                            {/* Unregister Option */}
                            <button
                              onClick={() => {
                                setDeletingStudent(stud);
                              }}
                              className="p-1 px-2 bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white rounded-lg flex items-center justify-center gap-1 transition-all text-[10px] font-bold cursor-pointer border border-rose-100"
                              title={language === "kh" ? "លុបឈ្មោះសិស្ស" : "Delete student"}
                            >
                              <Trash2 size={11} /> {t.deleteBtn}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <div className="p-8 text-center bg-slate-50/20">
                <Users size={40} className="mx-auto text-slate-300 stroke-1" />
                <h4 className="font-semibold text-slate-600 mt-3 text-sm">{language === "kh" ? "មិនទាន់មានឈ្មោះសិស្សក្នុងថ្នាក់នេះនៅឡើយទេ" : "No students in this class yet"}</h4>
                <p className="text-slate-400 text-xs mt-1">
                  {language === "kh" 
                    ? "សូមជ្រើសរើស \"បញ្ចូលឈ្មោះផ្ទាល់\" ឬបង្កើតវិកយបត្របង់ប្រាក់ថ្មីជាមួយថ្នាក់នេះ។" 
                    : "Please write an enrollment directly or issue a new tuition invoice for this class."}
                </p>
                <button
                  onClick={() => setShowRosterAddModal(true)}
                  className="mt-4 inline-flex items-center gap-1 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold px-4 py-2 rounded-xl transition-all cursor-pointer"
                >
                  <Plus size={13} /> បន្ថែមឈ្មោះសិស្សឥឡូវនេះ
                </button>
              </div>
            )}
          </div>

          {/* Footer stats count */}
          <div className="p-4 border-t border-slate-100 bg-slate-50 text-xs text-slate-500 font-medium flex justify-between">
            <p>សិស្សនៅក្នុងបញ្ជីថ្នាក់សរុប៖ {filteredClassStudents.length} នាក់</p>
            <p>ថ្នាក់៖ {activeClass.name}</p>
          </div>
        </div>
      )}

      {/* QUICK ADD STUDENT ROSTER MODAL */}
      {showRosterAddModal && activeClass && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-slate-100 overflow-hidden transform transition-all animate-in zoom-in-95">
            <div className="bg-teal-600 p-5 text-white flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold">បញ្ចូលឈ្មោះសិស្សថ្មីផ្ទាល់</h3>
                <p className="text-teal-100 text-xs mt-0.5">ថ្នាក់៖ {activeClass.name}</p>
              </div>
              <button onClick={() => setShowRosterAddModal(false)} className="text-white/80 hover:text-white font-bold text-xs">
                បិទ (Close)
              </button>
            </div>
            
            <form onSubmit={handleAddStudentSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  ឈ្មោះសិស្ស (Student Name) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newStudName}
                  onChange={(e) => setNewStudName(e.target.value)}
                  placeholder="ឧ. ឈន ស្រីរ័ត្ន"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-505 outline-hidden font-medium text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                  ភេទ (Gender)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewStudGender(Gender.Male)}
                    className={`py-2 px-3 rounded-lg border text-xs font-medium transition-all ${
                      newStudGender === Gender.Male
                        ? "bg-teal-50 border-teal-500 text-teal-700 font-bold"
                        : "bg-slate-105 border-slate-200 text-slate-600"
                    }`}
                  >
                    ប្រុស (Male)
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewStudGender(Gender.Female)}
                    className={`py-2 px-3 rounded-lg border text-xs font-medium transition-all ${
                      newStudGender === Gender.Female
                        ? "bg-teal-50 border-teal-500 text-teal-700 font-bold"
                        : "bg-slate-105 border-slate-200 text-slate-605"
                    }`}
                  >
                    ស្រី (Female)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-505 mb-11">
                  លេខទូរស័ព្ទ (Phone Number)
                </label>
                <input
                  type="text"
                  value={newStudPhone}
                  onChange={(e) => setNewStudPhone(e.target.value)}
                  placeholder="ឧ. 010 443 221"
                  className="w-full p-2.5 bg-slate-50 border border-slate-250 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-hidden font-mono text-slate-800"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowRosterAddModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold rounded-lg transition-all"
                >
                  បោះបង់ (Cancel)
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg transition-all"
                >
                  បញ្ជូនលទ្ធផល (Save student)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT CLASS MODAL */}
      {editingClass && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-slate-100 overflow-hidden transform transition-all animate-in zoom-in-95">
            <div className="bg-amber-600 p-5 text-white flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold">កែសម្រួលគំរូថ្នាក់សិក្សា</h3>
                <p className="text-amber-100 text-xs mt-0.5">កែប្រែព័ត៌មានទូទៅរបស់ថ្នាក់៖ {editingClass.name}</p>
              </div>
              <button onClick={() => setEditingClass(null)} className="text-white/80 hover:text-white font-bold text-xs cursor-pointer">
                បិទ (Close)
              </button>
            </div>
            
            <form onSubmit={handleEditClassSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  ឈ្មោះថ្នាក់ (Class Name) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editClassName}
                  onChange={(e) => setEditClassName(e.target.value)}
                  placeholder="e.g. TOEFL Batch 2"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-hidden font-medium text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  គ្រូបង្រៀន (Teacher Name) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editClassTeacher}
                  onChange={(e) => setEditClassTeacher(e.target.value)}
                  placeholder="e.g. លោកគ្រូ អ៊ុំ សុវណ្ណ"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-hidden font-medium text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  ម៉ោងសិក្សា & ថ្ងៃ (Schedule) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editClassSchedule}
                  onChange={(e) => setEditClassSchedule(e.target.value)}
                  placeholder="e.g. ចន្ទ - សុក្រ (1:00 - 2:00 PM)"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-hidden font-medium text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  ថ្លៃសិក្សាប្រចាំខែ ($ Tuition Fee) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  required
                  value={editClassFee}
                  onChange={(e) => setEditClassFee(Math.max(0, Number(e.target.value)))}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-hidden font-mono text-slate-800"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingClass(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold rounded-lg transition-all cursor-pointer"
                >
                  បោះបង់ (Cancel)
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-lg transition-all cursor-pointer"
                >
                  រក្សាទុកការកែប្រែ (Save Changes)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TRANSFER STUDENT MODAL */}
      {transferringStudent && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-slate-100 overflow-hidden transform transition-all animate-in zoom-in-95">
            <div className="bg-gradient-to-r from-blue-600 to-indigo-700 p-5 text-white flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold font-sans">ផ្ទេរថ្នាក់សិក្សារបស់សិស្ស (Transfer Student)</h3>
                <p className="text-blue-100 text-xs mt-0.5 font-sans">ឈ្មោះសិស្ស៖ {transferringStudent.name}</p>
              </div>
              <button 
                type="button"
                onClick={() => setTransferringStudent(null)} 
                className="text-white hover:text-rose-200 font-bold text-xs cursor-pointer p-1"
              >
                បិទ (Close)
              </button>
            </div>
            
            <div className="p-5 space-y-4 font-sans">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  ថ្នាក់រៀនបច្ចុប្បន្ន (Current Class)
                </label>
                <div className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700">
                  {activeClass.name} (គ្រូ៖ {activeClass.teacher} | ម៉ោង៖ {activeClass.schedule})
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  ជ្រើសរើសថ្នាក់រៀនថ្មី (Select Target Class) <span className="text-rose-500">*</span>
                </label>
                <select
                  value={transferTargetClassId}
                  onChange={(e) => setTransferTargetClassId(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-hidden font-medium text-slate-800 cursor-pointer"
                >
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id} disabled={cls.id === selectedClassId}>
                      {cls.name} (គ្រូ៖ {cls.teacher} | ថ្លៃរៀន៖ ${cls.defaultFee}/ខែ) {cls.id === selectedClassId ? "(ថ្នាក់បច្ចុប្បន្ន)" : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="p-3 bg-amber-50 rounded-xl border border-amber-100 text-[11px] text-amber-800 leading-relaxed">
                ⚠️ <strong>បញ្ជាក់៖</strong> ការផ្ទេរថ្នាក់សិក្សានឹងប្តូរឈ្មោះសិស្សទៅកាន់ថ្នាក់ថ្មីភ្លាមៗ។ រីឯប្រវត្តិវិកយបត្រសិក្សាចាស់ៗនឹងនៅតែត្រូវបានរក្សាទុកដើម្បីជាឯកសារយោងសម្រាប់ការបង់ប្រាក់ពីមុន។
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setTransferringStudent(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold rounded-lg transition-all cursor-pointer"
                >
                  បោះបង់ (Cancel)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!transferTargetClassId) return;
                    onUpdateStudentClass(transferringStudent.id, transferTargetClassId);
                    setTransferringStudent(null);
                  }}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <ArrowRightLeft size={13} /> យល់ព្រមផ្ទេរថ្នាក់ (Transfer)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DELETE STUDENT CONFIRMATION MODAL */}
      {deletingStudent && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-slate-100 overflow-hidden transform transition-all animate-in zoom-in-95">
            <div className="bg-gradient-to-r from-rose-600 to-red-700 p-5 text-white flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold font-sans">លុបឈ្មោះសិស្សចេញ (Delete Student)</h3>
                <p className="text-rose-100 text-xs mt-0.5 font-sans">សិស្សលុប៖ {deletingStudent.name}</p>
              </div>
              <button 
                type="button"
                onClick={() => setDeletingStudent(null)} 
                className="text-white hover:text-slate-200 font-bold text-xs cursor-pointer p-1"
              >
                បិទ (Close)
              </button>
            </div>
            
            <div className="p-5 space-y-4 font-sans text-slate-700">
              <div className="flex items-start gap-3">
                <div className="p-3 bg-rose-50 text-rose-600 rounded-full shrink-0">
                  <Trash2 size={24} />
                </div>
                <div>
                  <h4 className="font-bold text-slate-800 text-sm">តើអ្នកប្រាកដជាចង់លុបឈ្មោះសិស្សនេះមែនទេ?</h4>
                  <p className="text-xs text-slate-400 mt-1">ការលុបឈ្មោះសិស្សជម្រើសនេះ គឺមិនអាចបកក្រោយបានឡើង។ ទិន្នន័យផ្ទាល់ខ្លួនរបស់សិស្សនឹងត្រូវបាត់បង់ពីបញ្ជីឈ្មោះថ្នាក់នេះ។</p>
                </div>
              </div>

              <div className="p-3 bg-rose-50/50 rounded-xl border border-rose-100/50 text-xs mt-2 text-rose-800">
                ⚠️ <strong>សូមចំណាំ៖</strong> គណនី និងវិកយបត្រដែលបានបង្កើតរួចកន្លងមកនឹងមិនត្រូវបានលុបចោលទាំងស្រុងពីប្រព័ន្ធឡើយ ដើម្បីរក្សាទុកជារង្វាយតម្លៃចំណូល/ចំណាយរបស់សាលា។
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setDeletingStudent(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold rounded-lg transition-all cursor-pointer"
                >
                  បោះបង់ (Cancel)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteStudent(deletingStudent.id);
                    setDeletingStudent(null);
                  }}
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-750 text-white text-xs font-semibold rounded-lg transition-all cursor-pointer"
                >
                  យល់ព្រមលុបចេញ (Delete)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* EDIT STUDENT MODAL */}
      {editingStudent && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-slate-100 overflow-hidden transform transition-all animate-in zoom-in-95">
            <div className="bg-amber-600 p-5 text-white flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold font-sans">កែប្រែព័ត៌មានសិស្ស (Edit Student)</h3>
                <p className="text-amber-100 text-xs mt-0.5 font-sans">អត្តលេខ៖ {editingStudent.id}</p>
              </div>
              <button 
                type="button"
                onClick={() => setEditingStudent(null)} 
                className="text-white hover:text-slate-200 font-bold text-xs cursor-pointer p-1"
              >
                បិទ (Close)
              </button>
            </div>
            
            <form onSubmit={handleEditStudentSubmit} className="p-5 space-y-4 font-sans text-slate-700">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  ឈ្មោះសិស្ស (Student Name) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editStudName}
                  onChange={(e) => setEditStudName(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-hidden font-medium text-slate-800"
                  placeholder="ឧ. ឈន ស្រីរ័ត្ន"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  ភេទ (Gender) <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setEditStudGender(Gender.Male)}
                    className={`py-2 px-4 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      editStudGender === Gender.Male
                        ? "bg-blue-50 border-blue-500 text-blue-700 shadow-xs"
                        : "bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-600"
                    }`}
                  >
                    🙋‍♂️ ប្រុស (Male)
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditStudGender(Gender.Female)}
                    className={`py-2 px-4 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      editStudGender === Gender.Female
                        ? "bg-pink-50 border-pink-500 text-pink-700 shadow-xs"
                        : "bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-600"
                    }`}
                  >
                    🙋‍♀️ ស្រី (Female)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  លេខទូរស័ព្ទ (Phone Number)
                </label>
                <input
                  type="text"
                  value={editStudPhone}
                  onChange={(e) => setEditStudPhone(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-hidden font-medium text-slate-800 font-mono"
                  placeholder="ឧ. 012345678"
                />
              </div>

              <div className="p-3 bg-amber-50 rounded-xl border border-amber-100 text-[11px] text-amber-800 leading-relaxed">
                ℹ️ <strong>សម្គាល់៖</strong> ការកែសម្រួលឈ្មោះ ភេទ ឬលេខទូរស័ព្ទនេះ នឹងកែប្រែដោយស្វ័យប្រវត្តិនូវប្រវត្តិវិកយបត្រចាស់ៗទាំងអស់ដែលសិស្សម្នាក់នេះធ្លាប់ទទួលបានផងដែរ។
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingStudent(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold rounded-lg transition-all cursor-pointer"
                >
                  បោះបង់ (Cancel)
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-lg transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Pencil size={13} /> រក្សាទុក (Save)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* LOCAL CLASS DELETION CONFIRMATION MODAL */}
      {deletingClassLocal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in no-print">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl border border-slate-100 overflow-hidden transform transition-all animate-in zoom-in-95 font-sans">
            <div className="bg-gradient-to-r from-rose-600 to-red-650 p-5 text-white flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold">លុបថ្នាក់សិក្សា (Delete Class)</h3>
                <p className="text-rose-100 text-[10px] mt-0.5">ថ្នាក់៖ {deletingClassLocal.name}</p>
              </div>
              <button 
                type="button"
                onClick={() => setDeletingClassLocal(null)} 
                className="text-white hover:text-rose-200 font-bold text-xs cursor-pointer p-1"
              >
                បិទ (Close)
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="flex items-start gap-3">
                <div className="p-3 bg-rose-50 text-rose-600 rounded-full shrink-0">
                  <Trash2 size={24} />
                </div>
                <div className="space-y-1">
                  <h4 className="font-bold text-slate-800 text-xs">តើលោកអ្នកពិតជាចង់លុបថ្នាក់រៀននេះមែនទេ?</h4>
                  <p className="text-[11px] text-slate-405 leading-relaxed">
                    គ្រូបង្រៀន៖ <strong>{deletingClassLocal.teacher}</strong><br />
                    ម៉ោងសិក្សា៖ <strong>{deletingClassLocal.schedule}</strong><br />
                    តម្លៃរៀន៖ <strong className="text-teal-600 font-bold">${deletingClassLocal.defaultFee}</strong>
                  </p>
                </div>
              </div>

              <div className="p-3 bg-amber-50 rounded-xl border border-amber-100 text-[11px] text-amber-800 leading-relaxed">
                ⚠️ <strong>បញ្ជាក់៖</strong> ប្រព័ន្ធការពារនឹងមិនអនុញ្ញាតឱ្យលុបថ្នាក់រៀនណាដែលមានចំនួនសិស្សសកម្មនោះទេ។
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setDeletingClassLocal(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold rounded-lg transition-all cursor-pointer"
                >
                  បោះបង់ (Cancel)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (onDeleteClass) {
                      onDeleteClass(deletingClassLocal.id);
                      // Auto-switch away if deleted the active selected class
                      if (selectedClassId === deletingClassLocal.id) {
                        const remaining = classes.filter(c => c.id !== deletingClassLocal.id);
                        if (remaining.length > 0) {
                          setSelectedClassId(remaining[0].id);
                        } else {
                          setSelectedClassId("");
                        }
                      }
                    }
                    setDeletingClassLocal(null);
                  }}
                  className="px-5 py-2 bg-rose-650 hover:bg-rose-700 text-white text-xs font-semibold rounded-lg transition-all cursor-pointer"
                >
                  យល់ព្រមលុប (Delete)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* LOCAL CLASS BLOCKING CONFLICT DELETION MODAL */}
      {classDeleteErrorLocal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in no-print">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl border border-slate-100 overflow-hidden transform transition-all animate-in zoom-in-95 font-sans">
            <div className="bg-gradient-to-r from-amber-500 to-amber-600 p-5 text-white flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold">ព័ត៌មានប្រព័ន្ធ (System Warning)</h3>
              </div>
              <button 
                type="button"
                onClick={() => setClassDeleteErrorLocal(null)} 
                className="text-white hover:text-amber-100 font-bold text-xs cursor-pointer p-1"
              >
                យល់ព្រម (OK)
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="flex items-start gap-3">
                <div className="p-3 bg-amber-50 text-amber-600 rounded-full shrink-0">
                  <HelpCircle size={24} />
                </div>
                <div>
                  <h4 className="font-bold text-slate-800 text-xs">មិនអាចលុបថ្នាក់បានទេ (Action Blocked)</h4>
                  <p className="text-[11px] text-slate-500 mt-2 leading-relaxed">
                    {classDeleteErrorLocal}
                  </p>
                </div>
              </div>

              <div className="flex justify-end pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setClassDeleteErrorLocal(null)}
                  className="px-6 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg transition-all cursor-pointer"
                >
                  យល់ព្រមទទួលដឹង (Acknowledged)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
