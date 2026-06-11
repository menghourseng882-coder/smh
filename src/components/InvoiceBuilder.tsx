/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Class, Student, Invoice, InvoiceItem, Gender, PaymentMethod, PaymentStatus } from "../types";
import { Plus, Trash2, ShieldCheck, Printer, Save, UserPlus, RefreshCw, Layers } from "lucide-react";
import { translations } from "../translations";

const monthsList = [
  { value: "01", nameKh: "មករា (Jan)", nameEn: "January" },
  { value: "02", nameKh: "កុម្ភៈ (Feb)", nameEn: "February" },
  { value: "03", nameKh: "មីនា (Mar)", nameEn: "March" },
  { value: "04", nameKh: "មេសា (Apr)", nameEn: "April" },
  { value: "05", nameKh: "ឧសភា (May)", nameEn: "May" },
  { value: "06", nameKh: "មិថុនា (Jun)", nameEn: "June" },
  { value: "07", nameKh: "កក្កដា (Jul)", nameEn: "July" },
  { value: "08", nameKh: "សីហា (Aug)", nameEn: "August" },
  { value: "09", nameKh: "កញ្ញា (Sep)", nameEn: "September" },
  { value: "10", nameKh: "តុលា (Oct)", nameEn: "October" },
  { value: "11", nameKh: "វិច្ឆិកា (Nov)", nameEn: "November" },
  { value: "12", nameKh: "ធ្នូ (Dec)", nameEn: "December" },
];

interface InvoiceBuilderProps {
  language?: "kh" | "en";
  classes: Class[];
  students: Student[];
  onSaveInvoice: (invoiceData: Omit<Invoice, "id">, existingId?: string) => Invoice;
  onCreateClass: (newClass: Omit<Class, "id">) => Class;
  onSelectInvoiceForPreview?: (invoice: Invoice) => void;
  editingInvoice?: Invoice | null;
  onCancelEdit?: () => void;
}

export default function InvoiceBuilder({
  language = "kh",
  classes,
  students,
  onSaveInvoice,
  onCreateClass,
  onSelectInvoiceForPreview,
  editingInvoice = null,
  onCancelEdit,
}: InvoiceBuilderProps) {
  const t = translations[language];
  // Input Form States
  const [studentSearch, setStudentSearch] = useState("");
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [isNewStudent, setIsNewStudent] = useState(true);

  // Student details
  const [studentName, setStudentName] = useState("");
  const [gender, setGender] = useState<Gender>(Gender.Male);
  const [phone, setPhone] = useState("");
  const [classId, setClassId] = useState("");

  const [payMonth, setPayMonth] = useState(() => String(new Date().getMonth() + 1).padStart(2, "0"));
  const [payYear, setPayYear] = useState(() => new Date().getFullYear().toString());

  const [date, setDate] = useState(() => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  });

  // Synchronize date when payMonth or payYear changes
  useEffect(() => {
    if (!editingInvoice) {
      const currentDay = date.split("-")[2] || String(new Date().getDate()).padStart(2, "0");
      setDate(`${payYear}-${payMonth}-${currentDay}`);
    }
  }, [payMonth, payYear]);

  // Read date changes to sync payMonth/payYear
  const handleDateChange = (newDateStr: string) => {
    setDate(newDateStr);
    if (newDateStr.length >= 7) {
      const parsedYear = newDateStr.substring(0, 4);
      const parsedMonth = newDateStr.substring(5, 7);
      setPayMonth(parsedMonth);
      setPayYear(parsedYear);
    }
  };

  // Invoice Items state
  const [items, setItems] = useState<InvoiceItem[]>([
    {
      id: "itm-temp-1",
      description: "ថ្លៃសិក្សាប្រចាំខែ (Monthly Tuition Fee)",
      price: 0,
      quantity: 1,
      discountPercent: 0,
      total: 0,
    },
  ]);

  const [paidAmount, setPaidAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(PaymentMethod.Cash);
  const [cashierName, setCashierName] = useState("អ្នកគ្រូរដ្ឋបាល (Admin)");
  const [note, setNote] = useState("");

  // Search filter for students
  const [showStudentDropdown, setShowStudentDropdown] = useState(false);
  const filteredStudents = students.filter(
    (s) =>
      s.name.toLowerCase().includes(studentSearch.toLowerCase()) ||
      s.phone.includes(studentSearch)
  );

  // Quick Class Creation State
  const [showQuickClassModal, setShowQuickClassModal] = useState(false);
  const [quickClassName, setQuickClassName] = useState("");
  const [quickTeacher, setQuickTeacher] = useState("");
  const [quickSchedule, setQuickSchedule] = useState("");
  const [quickFee, setQuickFee] = useState(30.00);

  // Selected class detail tracking to prefill invoice items with proper description including Month & Year
  useEffect(() => {
    if (classId && !editingInvoice) {
      const selectedCls = classes.find((c) => c.id === classId);
      if (selectedCls) {
        const monthObj = monthsList.find(m => m.value === payMonth);
        const monthKh = monthObj ? monthObj.nameKh.split(" (")[0] : "";
        const desc = `ថ្លៃសិក្សាប្រចាំខែ ${monthKh} ឆ្នាំ ${payYear} (${selectedCls.name})`;
        
        const updated = [...items];
        if (updated[0]) {
          updated[0].description = desc;
          if (updated[0].price === 0) {
            updated[0].price = selectedCls.defaultFee;
            updated[0].total = selectedCls.defaultFee * updated[0].quantity;
          }
          setItems(updated);
        }
      }
    }
  }, [classId, classes, payMonth, payYear, editingInvoice]);

  useEffect(() => {
    // If we select an existing student, auto fill details (only if not editing an invoice!)
    if (selectedStudent && !editingInvoice) {
      setStudentName(selectedStudent.name);
      setGender(selectedStudent.gender);
      setPhone(selectedStudent.phone);
      setClassId(selectedStudent.classId);
      setIsNewStudent(false);
    } else if (!selectedStudent && !editingInvoice) {
      setIsNewStudent(true);
    }
  }, [selectedStudent, editingInvoice]);

  // Sync state if editingInvoice changes
  useEffect(() => {
    if (editingInvoice) {
      setStudentSearch(editingInvoice.studentName);
      const matchedStudent = students.find((s) => s.id === editingInvoice.studentId) || null;
      setSelectedStudent(matchedStudent);
      setIsNewStudent(matchedStudent ? false : true);
      
      setStudentName(editingInvoice.studentName);
      setGender(editingInvoice.gender);
      setPhone(editingInvoice.phone === "គ្មានលេខសហការ (None)" ? "" : editingInvoice.phone);
      setClassId(editingInvoice.classId);
      setDate(editingInvoice.date);
      if (editingInvoice.date && editingInvoice.date.length >= 7) {
        setPayMonth(editingInvoice.date.substring(5, 7));
        setPayYear(editingInvoice.date.substring(0, 4));
      }
      setItems(editingInvoice.items);
      setPaidAmount(editingInvoice.paidAmount);
      setPaymentMethod(editingInvoice.paymentMethod);
      setCashierName(editingInvoice.cashierName);
      setNote(editingInvoice.note);
    } else {
      handleClearStudentSelection();
      setItems([
        {
          id: "itm-temp-1",
          description: "ថ្លៃសិក្សាប្រចាំខែ (Monthly Tuition Fee)",
          price: 0,
          quantity: 1,
          discountPercent: 0,
          total: 0,
        },
      ]);
      setPaidAmount(0);
      setNote("");
      const today = new Date();
      const year = today.getFullYear();
      const month = String(today.getMonth() + 1).padStart(2, "0");
      const day = String(today.getDate()).padStart(2, "0");
      setDate(`${year}-${month}-${day}`);
      setPayMonth(month);
      setPayYear(year.toString());
    }
  }, [editingInvoice]);

  const handleSelectStudent = (student: Student) => {
    setSelectedStudent(student);
    setStudentSearch(student.name);
    setShowStudentDropdown(false);
  };

  const handleClearStudentSelection = () => {
    setSelectedStudent(null);
    setStudentSearch("");
    setStudentName("");
    setPhone("");
    // Reset price to 0 or first class
    const updated = [...items];
    updated[0].price = 0;
    updated[0].total = 0;
    setItems(updated);
  };

  const handleAddItem = () => {
    const newItem: InvoiceItem = {
      id: `itm-temp-${Date.now()}`,
      description: "",
      price: 0,
      quantity: 1,
      discountPercent: 0,
      total: 0,
    };
    setItems([...items, newItem]);
  };

  const handleRemoveItem = (index: number) => {
    if (items.length > 1) {
      const updated = items.filter((_, i) => i !== index);
      setItems(updated);
    }
  };

  const handleItemChange = (index: number, key: keyof InvoiceItem, value: any) => {
    const updated = [...items];
    const item = { ...updated[index] };

    if (key === "price") {
      item.price = Math.max(0, Number(value));
    } else if (key === "quantity") {
      item.quantity = Math.max(1, Number(value));
    } else if (key === "discountPercent") {
      item.discountPercent = Math.min(100, Math.max(0, Number(value)));
    } else {
      (item as any)[key] = value;
    }

    // Recalculate line total: (Price * Qty) - Discount
    const rawTotal = item.price * item.quantity;
    const discount = rawTotal * (item.discountPercent / 100);
    item.total = Math.max(0, rawTotal - discount);

    updated[index] = item;
    setItems(updated);
  };

  // Calculations
  const calculatedSubtotal = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const calculatedDiscountSum = items.reduce((sum, item) => {
    const rawTotal = item.price * item.quantity;
    return sum + (rawTotal * (item.discountPercent / 100));
  }, 0);
  const calculatedTotal = Math.max(0, calculatedSubtotal - calculatedDiscountSum);
  const calculatedBalance = Math.max(0, calculatedTotal - paidAmount);

  // Auto set paid amount to total if user wants to pay fully
  const handlePayFull = () => {
    setPaidAmount(Number(calculatedTotal.toFixed(2)));
  };

  // Quick Class Creation Submit
  const handleQuickClassSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickClassName.trim()) return;

    const newCls = onCreateClass({
      name: quickClassName,
      teacher: quickTeacher || "មិនទាន់កំណត់ (TBD)",
      schedule: quickSchedule || "ចន្ទ - សុក្រ",
      defaultFee: Number(quickFee) || 0,
    });

    setClassId(newCls.id);
    setQuickClassName("");
    setQuickTeacher("");
    setQuickSchedule("");
    setQuickFee(30);
    setShowQuickClassModal(false);
  };

  // Save submit
  const [successMessage, setSuccessMessage] = useState("");

  const handleSubmitInvoice = (e: React.FormEvent) => {
    e.preventDefault();

    if (!studentName.trim()) {
      alert("សូមបញ្ចូលឈ្មោះសិស្ស (Please enter Student Name)");
      return;
    }
    if (!classId) {
      alert("សូមជ្រើសរើសថ្នាក់សិក្សា (Please select a class)");
      return;
    }

    // Parse items to remove temporary IDs
    const finalItems: InvoiceItem[] = items.map((itm, index) => ({
      ...itm,
      id: `itm-${index + 1}-${Date.now()}`,
    }));

    // Determine status
    let status: PaymentStatus = PaymentStatus.Unpaid;
    if (paidAmount >= calculatedTotal) {
      status = PaymentStatus.Paid;
    } else if (paidAmount > 0) {
      status = PaymentStatus.Partial;
    }

    const invoiceData: Omit<Invoice, "id"> = {
      studentId: selectedStudent?.id || `std-new-${Date.now()}`,
      studentName: studentName.trim(),
      gender,
      phone: phone.trim() || "គ្មានលេខសហការ (None)",
      classId,
      className: classes.find((c) => c.id === classId)?.name || "ថ្នាក់មិនស្គាល់",
      date,
      items: finalItems,
      subtotal: calculatedSubtotal,
      discountAmount: calculatedDiscountSum,
      total: calculatedTotal,
      paidAmount: paidAmount,
      balanceDue: calculatedBalance,
      paymentMethod,
      cashierName: cashierName.trim() || "មិនស្គាល់",
      note: note.trim(),
      status,
    };

    const savedInvoice = onSaveInvoice(invoiceData, editingInvoice?.id || undefined);
    
    // Smooth scroll to top and show success state
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (editingInvoice) {
      setSuccessMessage(`កែប្រែវិកយបត្រ ${savedInvoice.id} ជោគជ័យ!`);
    } else {
      setSuccessMessage(`បង្កើតវិកយបត្រ ${savedInvoice.id} ជោគជ័យ! បញ្ចូលឈ្មោះសិស្សទៅកាន់ថ្នាក់រៀនដោយស្វ័យប្រវត្ត។`);
    }
    
    // Automatically reset or trigger print view
    if (onSelectInvoiceForPreview) {
      setTimeout(() => {
        onSelectInvoiceForPreview(savedInvoice);
        if (editingInvoice && onCancelEdit) {
          onCancelEdit();
        }
      }, 1000);
    }

    // Reset fields (only if not about to run onCancelEdit immediately, but we can do it safely anyway)
    handleClearStudentSelection();
    setSuccessMessage("");
    setItems([
      {
        id: "itm-temp-1",
        description: language === "kh" ? "ថ្លៃសិក្សាប្រចាំខែ" : "Monthly Tuition Fee",
        price: 0,
        quantity: 1,
        discountPercent: 0,
        total: 0,
      },
    ]);
    setPaidAmount(0);
    setNote("");
  };

  return (
    <div className="space-y-6">
      {/* Banner Message */}
      {successMessage && (
        <div className="bg-emerald-50 border-l-4 border-emerald-500 p-4 rounded-r-xl shadow-xs transition-all animate-pulse">
          <div className="flex items-center space-x-3">
            <ShieldCheck className="text-emerald-600 h-6 w-6 shrink-0" />
            <div>
              <p className="font-semibold text-emerald-800 text-sm Khmer-font">
                {successMessage}
              </p>
              <p className="text-xs text-emerald-600">
                {language === "kh" 
                  ? "បានចុះឈ្មោះវិកយបត្ររួចរាល់។ បញ្ជីឈ្មោះសិស្សត្រូវបានធ្វើបច្ចុប្បន្នភាពដោយស្វ័យប្រវត្តិ។" 
                  : "Invoice registered successfully. Student rosters updated."}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-3xl border border-slate-100 shadow-xs overflow-hidden">
        {/* Card Header */}
        <div className={`bg-gradient-to-r ${editingInvoice ? "from-indigo-600 to-violet-700" : "from-teal-600 to-emerald-700"} p-6 text-white`}>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
            <div>
              <span className="bg-white/15 text-[10px] text-white uppercase tracking-wider font-semibold px-2.5 py-1 rounded-full font-mono">
                 {editingInvoice 
                   ? (language === "kh" ? `កែសម្រួលវិកយបត្រ (${editingInvoice.id})` : `EDIT MODE (${editingInvoice.id})`) 
                   : (language === "kh" ? "ប្រព័ន្ធវិកយបត្រ" : "BILLING SYSTEM")}
              </span>
              <h2 className="text-2xl font-bold mt-1.5 font-sans tracking-tight">
                {editingInvoice 
                  ? (language === "kh" ? `កែសម្រួលវិកយបត្រ៖ ${editingInvoice.id}` : `Edit Invoice: ${editingInvoice.id}`) 
                  : (language === "kh" ? "បង្កើតវិកយបត្រថ្មី & បង់ប្រាក់" : "Create New Invoice")}
              </h2>
              <p className={editingInvoice ? "text-indigo-100 text-xs mt-1" : "text-emerald-100 text-xs mt-1"}>
                {editingInvoice 
                  ? (language === "kh" ? "កែសម្រួលព័ត៌មាន កាលបរិច្ឆេទ មុខទំនិញ និងព័ត៌មាននៃការទូទាត់សម្រាប់វិកយបត្រនេះ" : "Modify billing period, item details, weights, and payments for this record") 
                  : (language === "kh" ? "បង្កើតវិកយបត្រលម្អិត ហើយបញ្ចូលឈ្មោះសិស្សទៅតាមថ្នាក់រៀនដោយស្វ័យប្រវត្តិ" : "Generate structured invoice receipts and synchronize student registration rosters auto")}
              </p>
            </div>
            {!editingInvoice && (
              <div className="flex space-x-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowQuickClassModal(true)}
                  className="bg-white/10 hover:bg-white/20 text-white rounded-xl py-2 px-3.5 text-xs font-semibold flex items-center gap-1.5 transition-all font-sans cursor-pointer"
                >
                  <Plus size={15} /> {language === "kh" ? "បង្កើតថ្នាក់ថ្មីរហ័ស" : "Quick Add Class"}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Builder Form */}
        <form onSubmit={handleSubmitInvoice} className="p-6 sm:p-8 space-y-8">
          {/* Section 1: Student Information */}
          <div>
            <div className="flex items-center space-x-2 border-b border-slate-100 pb-3 mb-5">
              <span className="w-6 h-6 flex items-center justify-center bg-teal-50 text-teal-600 text-xs font-bold rounded-full">
                1
              </span>
              <h3 className="font-bold text-slate-800 text-sm font-sans">
                {language === "kh" ? "ព័ត៌មានសិស្ស & ថ្នាក់សិក្សា" : "Student & Class Information"}
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
              {/* Lookup Field */}
              <div className="md:col-span-6 relative">
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                  {language === "kh" ? "ស្វែងរកសិស្សដែលមានស្រាប់" : "Search Existing Student Database"}
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={studentSearch}
                    onChange={(e) => {
                      setStudentSearch(e.target.value);
                      setShowStudentDropdown(true);
                      if (e.target.value === "") {
                        handleClearStudentSelection();
                      } else {
                        // Keep studentName matching typed value in case it is a new student
                        setStudentName(e.target.value);
                      }
                    }}
                    onFocus={() => setShowStudentDropdown(true)}
                    placeholder={language === "kh" ? "វាយបញ្ចូលឈ្មោះ ឬលេខទូរស័ព្ទដើម្បីស្វែងរក..." : "Type student name or telephone to find match..."}
                    className="w-full pl-3 pr-10 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-hidden transition-all text-slate-800"
                  />
                  {studentSearch ? (
                    <button
                      type="button"
                      onClick={handleClearStudentSelection}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 font-medium"
                    >
                      {language === "kh" ? "សម្អាត" : "Clear"}
                    </button>
                  ) : (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300 pointer-events-none">
                      🔍
                    </div>
                  )}
                </div>

                {/* Autocomplete Dropdown */}
                {showStudentDropdown && studentSearch && (
                  <div className="absolute z-30 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-56 overflow-y-auto">
                    {filteredStudents.length > 0 ? (
                      <div className="p-1">
                        <div className="px-3 py-1 text-[10px] uppercase tracking-wider font-bold text-slate-400 border-b border-slate-55 mb-1">
                          {language === "kh" ? `សិស្សដែលមានស្រាប់ (${filteredStudents.length})` : `Existing Students (${filteredStudents.length})`}
                        </div>
                        {filteredStudents.map((stud) => (
                          <button
                            key={stud.id}
                            type="button"
                            onClick={() => handleSelectStudent(stud)}
                            className="w-full text-left px-3 py-2 rounded-lg hover:bg-teal-50 text-xs flex justify-between items-center transition-all"
                          >
                            <div>
                              <p className="font-semibold text-slate-705">
                                {stud.name} ({stud.gender === Gender.Female ? (language === "kh" ? "ស្រី" : "Female") : (language === "kh" ? "ប្រុស" : "Male")})
                              </p>
                              <p className="text-slate-400 text-[10px]">{stud.className}</p>
                            </div>
                            <span className="text-slate-500 text-[10px] font-mono bg-slate-100 px-1.5 py-0.5 rounded-sm">
                              {stud.phone}
                            </span>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="p-3 text-center text-xs text-slate-500">
                        <p className="font-medium text-slate-600">
                          {language === "kh" ? `រកមិនឃើញសិស្សឈ្មោះ "[${studentSearch}]" ទេ` : `No student matching "[${studentSearch}]"`}
                        </p>
                        <p className="text-[10px] text-teal-600 mt-1">
                          ✨ {language === "kh" ? "ឈ្មោះនេះនឹងត្រូវបានបង្កើតជាសិស្សថ្មីដោយស្វ័យប្រវត្តិ!" : "This name will yield a new student registration record!"}
                        </p>
                      </div>
                    )}
                  </div>
                )}
                <p className="text-[10px] font-medium text-slate-400 mt-1 md:absolute">
                  {language === "kh" 
                    ? "*Tip: ជ្រើសរើសឈ្មោះខាងលើដើម្បីបំពេញព័ត៌មានដោយស្វ័យប្រវត្ត ឬវាយបញ្ចូលឈ្មោះថ្មីក៏បាន។" 
                    : "*Tip: Click autocomplete names to auto-populate existing details, or type freely for new entry."}
                </p>
              </div>

              {/* Dynamic Status Badges */}
              <div className="md:col-span-6 flex items-end justify-start md:justify-end">
                {isNewStudent ? (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-yellow-50 border border-yellow-200 text-yellow-700 rounded-xl text-xs font-semibold">
                    <UserPlus size={14} /> {language === "kh" ? "ចុះឈ្មោះសិស្សថ្មី" : "New Enrollment"}
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-sky-50 border border-sky-100 text-sky-700 rounded-xl text-xs font-semibold font-mono">
                    <RefreshCw size={12} className="animate-spin text-sky-500" /> {language === "kh" ? `សិស្សចាស់: ${selectedStudent?.id}` : `Existing Student: ${selectedStudent?.id}`}
                  </div>
                )}
              </div>

              {/* Student Detail Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 md:col-span-12 mt-4 pt-4 border-t border-dashed border-slate-100">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                    {language === "kh" ? "ឈ្មោះសិស្ស *" : "Student Name *"}
                  </label>
                  <input
                    type="text"
                    required
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder={language === "kh" ? "បញ្ចូលឈ្មោះសិស្ស..." : "Enter student name..."}
                    className="w-full px-3 py-2 bg-slate-50/70 border border-slate-200 rounded-lg text-sm focus:bg-white focus:ring-2 focus:ring-teal-500/10 focus:border-teal-500 outline-hidden transition-all text-slate-800 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                    {language === "kh" ? "ភេទ" : "Gender"}
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setGender(Gender.Male)}
                      className={`py-2 px-3 rounded-lg border text-xs font-medium transition-all ${
                        gender === Gender.Male
                          ? "bg-teal-50 border-teal-500 text-teal-700"
                          : "bg-slate-50/70 border-slate-200 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {language === "kh" ? "ប្រុស" : "Male"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setGender(Gender.Female)}
                      className={`py-2 px-3 rounded-lg border text-xs font-medium transition-all ${
                        gender === Gender.Female
                          ? "bg-teal-50 border-teal-505 text-teal-705"
                          : "bg-slate-50/70 border-slate-200 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {language === "kh" ? "ស្រី" : "Female"}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                    {language === "kh" ? "លេខទូរស័ព្ទ" : "Phone Number"}
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={language === "kh" ? "ឧ. 012 345 678" : "e.g. 012 345 678"}
                    className="w-full px-3 py-2 bg-slate-50/70 border border-slate-200 rounded-lg text-sm focus:bg-white focus:ring-2 focus:ring-teal-500/10 focus:border-teal-500 outline-hidden transition-all text-slate-800 font-mono"
                  />
                </div>
              </div>

              {/* Class, Payment Period & Billing Date */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 md:col-span-12">
                <div className="md:col-span-4">
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                    {language === "kh" ? "ថ្នាក់សិក្សាសកម្ម *" : "Designated Active Class *"}
                  </label>
                  <select
                    required
                    value={classId}
                    onChange={(e) => setClassId(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-teal-500/10 focus:border-teal-500 outline-hidden transition-all text-slate-800 font-medium"
                  >
                    <option value="">-- {language === "kh" ? "ជ្រើសរើសថ្នាក់ដែលសិស្សរៀន" : "Select Student's Designated Class"} --</option>
                    {classes.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        {language === "kh" ? `${cls.name} (គ្រូ៖ ${cls.teacher.split(" ")[0]} - ${cls.defaultFee}$)` : `${cls.name} (T: ${cls.teacher.split(" ")[0]} - $${cls.defaultFee})`}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-5">
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                    {language === "kh" ? "ខែឆ្នាំដែលត្រូវបង់សេវាសិក្សា *" : "Tuition Payment Month & Year *"}
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {/* Month Picker */}
                    <select
                      value={payMonth}
                      onChange={(e) => setPayMonth(e.target.value)}
                      className="w-full px-3 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-teal-500/10 focus:border-teal-500 outline-hidden transition-all text-slate-800 font-medium"
                    >
                      {monthsList.map((m) => (
                        <option key={m.value} value={m.value}>
                          {language === "kh" ? `ខែ ${m.nameKh.split(" ")[0]}` : m.nameEn}
                        </option>
                      ))}
                    </select>

                    {/* Year Picker */}
                    <select
                      value={payYear}
                      onChange={(e) => setPayYear(e.target.value)}
                      className="w-full px-3 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-teal-500/10 focus:border-teal-500 outline-hidden transition-all text-slate-800 font-medium font-sans"
                    >
                      {[2024, 2025, 2026, 2027, 2028, 2029, 2030].map((yr) => (
                        <option key={yr} value={yr.toString()}>
                          {language === "kh" ? `ឆ្នាំ ${yr}` : yr}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="md:col-span-3">
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5 font-sans">
                    {language === "kh" ? "កាលបរិច្ឆេទចេញវិកយបត្រ" : "Invoice Billing Date"}
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => handleDateChange(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-teal-500/10 focus:border-teal-500 outline-hidden transition-all text-slate-800 font-mono"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Invoice Items */}
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-5">
              <div className="flex items-center space-x-2">
                <span className="w-6 h-6 flex items-center justify-center bg-teal-50 text-teal-600 text-xs font-bold rounded-full">
                  2
                </span>
                <h3 className="font-bold text-slate-800 text-sm font-sans">
                  {language === "kh" ? "ព័ត៌មានទឹកប្រាក់ត្រូវបង់" : "Tuition Fee Line Items"}
                </h3>
              </div>
              <button
                type="button"
                onClick={handleAddItem}
                className="text-xs text-teal-600 hover:text-teal-700 font-bold px-3 py-1.5 rounded-lg hover:bg-teal-50 flex items-center gap-1.5 transition-all font-sans cursor-pointer"
              >
                <Plus size={14} /> {language === "kh" ? "បន្ថែមមុខទំនិញ/សេវាកម្ម" : "Add Billable Row"}
              </button>
            </div>

            <div className="overflow-x-auto -mx-6 sm:mx-0">
              <table className="w-full min-w-[700px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-1 p-2 bg-slate-50 text-slate-500 text-[11px] font-bold uppercase tracking-wider font-sans">
                    <th className="py-2.5 px-3 rounded-l-lg">{language === "kh" ? "សេវាកម្ម/មុខទំនិញ" : "Service / Description"}</th>
                    <th className="py-2.5 px-3 w-28 text-right">{language === "kh" ? "តម្លៃរាយ" : "Unit Price"}</th>
                    <th className="py-2.5 px-3 w-20 text-center">{language === "kh" ? "ចំនួន" : "Qty"}</th>
                    <th className="py-2.5 px-3 w-24 text-center">{language === "kh" ? "បញ្ចុះតម្លៃ (%)" : "Disc (%)"}</th>
                    <th className="py-2.5 px-3 w-32 text-right">{language === "kh" ? "ប្រាក់សរុប" : "Total Amount"}</th>
                    <th className="py-2.5 px-3 w-12 text-center rounded-r-lg"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((item, idx) => (
                    <tr key={item.id} className="group hover:bg-slate-50/50">
                      {/* Name/Desc */}
                      <td className="py-3 px-3">
                        <input
                          type="text"
                          required
                          value={item.description}
                          onChange={(e) => handleItemChange(idx, "description", e.target.value)}
                          placeholder={language === "kh" ? "ឧ. ថ្លៃរៀនប្រចាំខែថ្មី..." : "e.g. Course study materials..."}
                          className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:ring-1 focus:ring-teal-500 focus:border-teal-500 outline-hidden transition-all font-medium"
                        />
                      </td>

                      {/* Price */}
                      <td className="py-3 px-3">
                        <div className="relative">
                          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs">$</span>
                          <input
                            type="number"
                            step="0.01"
                            required
                            value={item.price || ""}
                            onChange={(e) => handleItemChange(idx, "price", e.target.value)}
                            className="w-full text-right bg-white border border-slate-200 rounded-lg pl-5 pr-2 py-1.5 text-xs text-slate-800 font-mono focus:ring-1 focus:ring-teal-500 outline-hidden"
                            placeholder="0.00"
                          />
                        </div>
                      </td>

                      {/* Qty */}
                      <td className="py-3 px-3">
                        <input
                          type="number"
                          min="1"
                          required
                          value={item.quantity}
                          onChange={(e) => handleItemChange(idx, "quantity", e.target.value)}
                          className="w-full text-center bg-white border border-slate-200 rounded-lg px-1.5 py-1.5 text-xs text-slate-800 font-mono focus:ring-1 focus:ring-teal-500 outline-hidden"
                        />
                      </td>

                      {/* Discount % */}
                      <td className="py-3 px-3">
                        <div className="relative">
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={item.discountPercent || ""}
                            onChange={(e) => handleItemChange(idx, "discountPercent", e.target.value)}
                            className="w-full text-center bg-white border border-slate-200 rounded-lg pr-4 pl-1.5 py-1.5 text-xs text-slate-800 font-mono focus:ring-1 focus:ring-teal-500 outline-hidden"
                            placeholder="0"
                          />
                          <span className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 text-xs">%</span>
                        </div>
                      </td>

                      {/* Total */}
                      <td className="py-3 px-3 text-right font-semibold text-slate-800 text-xs font-mono">
                        ${item.total.toFixed(2)}
                      </td>

                      {/* Remove Btn */}
                      <td className="py-3 px-3 text-center">
                        <button
                          type="button"
                          disabled={items.length <= 1}
                          onClick={() => handleRemoveItem(idx)}
                          className={`p-1.5 rounded-md transition-all ${
                            items.length <= 1
                              ? "text-slate-200 cursor-not-allowed"
                              : "text-rose-400 hover:text-rose-600 hover:bg-rose-50"
                          }`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 3: Totals and Receipt Meta */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-4 border-t border-slate-100">
            {/* Note & Admin parameters */}
            <div className="lg:col-span-7 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                    {language === "kh" ? "វិធីសាស្ត្របង់ប្រាក់" : "Payment Method"}
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:bg-white focus:ring-2 focus:ring-teal-500/10 focus:border-teal-500 outline-hidden text-slate-700"
                  >
                    {Object.values(PaymentMethod).map((m) => (
                      <option key={m} value={m}>
                        {m === PaymentMethod.Cash ? "💵 " + m : "📱 " + m}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                    {language === "kh" ? "ឈ្មោះបេឡាករ / អ្នកទទួលប្រាក់" : "Cashier Name"}
                  </label>
                  <input
                    type="text"
                    value={cashierName}
                    onChange={(e) => setCashierName(e.target.value)}
                    placeholder={language === "kh" ? "បញ្ចូលឈ្មោះបេឡាករ..." : "Enter cashier name..."}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:bg-white focus:ring-2 focus:ring-teal-500/10 focus:border-teal-500 outline-hidden text-slate-700"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                  {language === "kh" ? "ចំណាំបន្ថែម" : "Notes & Remarks"}
                </label>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={language === "kh" ? "ឧ. បង់ថ្លៃចូលរៀនខែថ្មី អមជាមួយឯកសណ្ឋាន ២កំប្លេរ..." : "e.g. Regular school tuition with study items package..."}
                  rows={2}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:ring-2 focus:ring-teal-500/10 focus:border-teal-500 outline-hidden text-slate-705"
                ></textarea>
              </div>
            </div>

            {/* Calculations Panel */}
            <div className="lg:col-span-5 bg-slate-50/50 rounded-2xl border border-slate-100 p-5 space-y-4">
              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-slate-500">
                  <span>{language === "kh" ? "ប្រាក់សរុប:" : "Subtotal:"}</span>
                  <span className="font-semibold font-mono text-slate-700">${calculatedSubtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>{language === "kh" ? "បញ្ចុះតម្លៃសរុប:" : "Total Discount:"}</span>
                  <span className="font-semibold font-mono text-emerald-600">-${calculatedDiscountSum.toFixed(2)}</span>
                </div>
                <div className="border-t border-slate-200/60 my-2 pt-2 flex justify-between text-sm">
                  <span className="font-bold text-slate-800">{language === "kh" ? "ត្រូវទូទាត់សរុប:" : "Grand Total:"}</span>
                  <span className="font-bold font-mono text-slate-900 text-base">${calculatedTotal.toFixed(2)}</span>
                </div>
              </div>

              {/* Paid Inputs */}
              <div className="border-t border-slate-200 pt-3.5 space-y-3">
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="block text-xs font-bold text-slate-700">
                      {language === "kh" ? "ទឹកប្រាក់បានបង់ *" : "Amount Paid *"}
                    </label>
                    <button
                      type="button"
                      onClick={handlePayFull}
                      className="text-[10px] text-teal-600 hover:text-teal-700 hover:underline font-bold cursor-pointer"
                    >
                      {language === "kh" ? "បង់ពេញ" : "Pay Full Amount"}
                    </button>
                  </div>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm font-semibold">$</span>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={paidAmount || ""}
                      onChange={(e) => setPaidAmount(Math.max(0, Number(e.target.value)))}
                      className="w-full pl-7 pr-3 py-2.5 bg-white border border-teal-500/40 focus:border-teal-500 ring-2 ring-teal-500/5 focus:ring-teal-500/20 rounded-xl text-slate-800 font-bold font-mono text-sm outline-hidden"
                      placeholder="0.00"
                    />
                  </div>
                </div>

                {/* Balance Due Display */}
                <div className="flex justify-between items-center bg-slate-100 rounded-xl p-3 text-xs font-sans">
                  <span className="font-medium text-slate-500">{language === "kh" ? "ទឹកប្រាក់ជំពាក់:" : "Balance Due:"}</span>
                  <span
                    className={`font-bold font-mono text-sm ${
                      calculatedBalance > 0 ? "text-rose-600" : "text-slate-700"
                    }`}
                  >
                    ${calculatedBalance.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Form Action Buttons */}
          <div className="flex justify-end space-x-3 pt-6 border-t border-slate-100">
            {editingInvoice && onCancelEdit && (
              <button
                type="button"
                onClick={onCancelEdit}
                className="bg-slate-100 hover:bg-slate-200 text-slate-600 font-semibold py-3 px-6 rounded-2xl text-xs flex items-center justify-center gap-2 transition-all cursor-pointer font-sans"
              >
                {language === "kh" ? "បោះបង់ការកែសម្រួល" : "Cancel Edit"}
              </button>
            )}
            <button
              type="submit"
              className="bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-semibold py-3 px-8 rounded-2xl text-xs flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer"
            >
              <Save size={16} /> {editingInvoice ? (language === "kh" ? "រក្សាទុកការកែប្រែ" : "Save Changes") : (language === "kh" ? "រក្សាទុក & បង្ហាញវិកយបត្រ" : "Save & Print Receipt")}
            </button>
          </div>
        </form>
      </div>

      {/* QUICK CLASS DESIGN MODAL */}
      {showQuickClassModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-slate-100 overflow-hidden transform transition-all animate-in zoom-in-95">
            <div className="bg-teal-600 p-5 text-white">
              <h3 className="text-lg font-bold">{language === "kh" ? "បង្កើតថ្នាក់សិក្សាថ្មីរហ័ស" : "Quick Add Class"}</h3>
              <p className="text-teal-100 text-xs mt-0.5 font-sans">
                {language === "kh" ? "បន្ថែមថ្នាក់សិក្សាក្នុងបញ្ជីជ្រើសរើសដោយស្វ័យប្រវត្ត" : "Instantly inject new class into billing selectors"}
              </p>
            </div>
            <form onSubmit={handleQuickClassSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  {language === "kh" ? "ឈ្មោះថ្នាក់សិក្សា *" : "Class Name *"}
                </label>
                <input
                  type="text"
                  required
                  value={quickClassName}
                  onChange={(e) => setQuickClassName(e.target.value)}
                  placeholder={language === "kh" ? "ឧ. ថ្នាក់គណិតវិទ្យាទី១១B" : "e.g. Mathematics Class 11B"}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-hidden font-medium text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1 font-sans">
                  {language === "kh" ? "គ្រូបង្រៀន" : "Teacher Name"}
                </label>
                <input
                  type="text"
                  value={quickTeacher}
                  onChange={(e) => setQuickTeacher(e.target.value)}
                  placeholder={language === "kh" ? "ឧ. លោកគ្រូ ឃីម យ៉ានិត" : "e.g. Mr. Khim Yanit"}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-hidden font-medium text-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1 font-sans">
                    {language === "kh" ? "ម៉ោងសិក្សា" : "Schedule"}
                  </label>
                  <input
                    type="text"
                    value={quickSchedule}
                    onChange={(e) => setQuickSchedule(e.target.value)}
                    placeholder={language === "kh" ? "ចន្ទ - សុក្រ (5:30 - 6:30)" : "Mon - Fri (5:30 - 6:30)"}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-hidden font-medium text-slate-805"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1 font-sans">
                    {language === "kh" ? "ថ្លៃសិក្សា / ខែ" : "Monthly Fee"}
                  </label>
                  <input
                    type="number"
                    value={quickFee}
                    onChange={(e) => setQuickFee(Math.max(0, Number(e.target.value)))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-hidden font-mono text-slate-800"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowQuickClassModal(false)}
                  className="px-4 py-2 bg-slate-105 hover:bg-slate-200 text-slate-600 text-xs font-semibold rounded-lg transition-all font-sans cursor-pointer"
                >
                  {language === "kh" ? "បោះបង់" : "Cancel"}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg transition-all font-sans cursor-pointer"
                >
                  {language === "kh" ? "រក្សាទុកថ្នាក់" : "Save Class"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
