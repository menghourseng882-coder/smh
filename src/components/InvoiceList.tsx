/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from "react";
import { Invoice, PaymentStatus, Gender, OrgProfile } from "../types";
import { Search, FileText, Printer, Trash2, Calendar, DollarSign, ArrowLeft, Wallet, ShieldX, Pencil, Download, Loader2 } from "lucide-react";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import { translations } from "../translations";

interface InvoiceListProps {
  language?: "kh" | "en";
  invoices: Invoice[];
  onDeleteInvoice: (id: string) => void;
  selectedInvoiceForPreview: Invoice | null;
  onSelectInvoiceForPreview: (invoice: Invoice | null) => void;
  onEditInvoice?: (invoice: Invoice) => void;
  orgProfile?: OrgProfile;
}

export default function InvoiceList({
  language = "kh",
  invoices,
  onDeleteInvoice,
  selectedInvoiceForPreview,
  onSelectInvoiceForPreview,
  onEditInvoice,
  orgProfile,
}: InvoiceListProps) {
  const t = translations[language];
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [deletingInvoice, setDeletingInvoice] = useState<Invoice | null>(null);
  
  // State for generating PDF client side
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const invoiceRef = useRef<HTMLDivElement>(null);

  // Default org profile values for fallback
  const fallbackOrg: OrgProfile = {
    orgNameKh: "វិទ្យាស្ថានបច្គេកវិទ្យា និងភាសា សោភ័ណ",
    orgNameEn: "SOPHON TECHNOLOGY & LANGUAGE INSTITUTE",
    logoUrl: "S",
    address: "វិថីសម្តេច សីហនុ, រាជធានីភ្នំពេញ, ប្រទេសកម្ពុជា",
    phone: "012 999 888 / 010 777 666",
    email: "info@sophon-institute.edu.kh",
    website: "www.sophon-institute.edu.kh"
  };

  const org = orgProfile || fallbackOrg;


  // Riel conversion rate
  const EXCHANGE_RATE = 4100; // 1 USD = 4100 KHR

  // Filtered invoices
  const filteredInvoices = invoices.filter((inv) => {
    const matchesSearch =
      inv.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      inv.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      inv.className.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === "All" || inv.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = async () => {
    if (!invoiceRef.current || !selectedInvoiceForPreview) return;
    
    // Shared OKLCH to RGB converter
    const convertOklchToRgb = (oklchStr: string): string => {
      return oklchStr.replace(/oklch\(([^)]+)\)/gi, (match, p1) => {
        const parts = p1.trim().split(/\s*[\s/]\s*/).filter(Boolean);
        if (parts.length < 3) return "rgb(255, 255, 255)";
        
        let L = parseFloat(parts[0]);
        let C = parseFloat(parts[1]);
        let H = parseFloat(parts[2]);
        let alpha = parts[3] ? parseFloat(parts[3]) : 1;
        
        if (parts[0].includes("%")) L = parseFloat(parts[0]) / 100;
        if (parts[1].includes("%")) C = parseFloat(parts[1]) / 100;
        
        const hRad = (H * Math.PI) / 180;
        const a = C * Math.cos(hRad);
        const b = C * Math.sin(hRad);
        
        const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
        const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
        const s_ = L - 0.0894841775 * a - 1.2914855414 * b;
        
        const l = l_ < 0 ? 0 : l_ * l_ * l_;
        const m = m_ < 0 ? 0 : m_ * m_ * m_;
        const s = s_ < 0 ? 0 : s_ * s_ * s_;
        
        let r = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
        let g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
        let b_rgb = -0.0041960863 * l - 0.703418614 * m + 1.707614704 * s;
        
        const f = (x: number) => {
          return x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055;
        };
        
        const R = Math.max(0, Math.min(255, Math.round(f(r) * 255)));
        const G = Math.max(0, Math.min(255, Math.round(f(g) * 255)));
        const B = Math.max(0, Math.min(255, Math.round(f(b_rgb) * 255)));
        
        if (alpha === 1) {
          return `rgb(${R}, ${G}, ${B})`;
        } else {
          return `rgba(${R}, ${G}, ${B}, ${alpha})`;
        }
      });
    };

    // Store original prototypes to restore them after generation
    const originalGetCSSRuleText = Object.getOwnPropertyDescriptor(CSSRule.prototype, "cssText");
    const originalGetStyleDeclarationText = Object.getOwnPropertyDescriptor(CSSStyleDeclaration.prototype, "cssText");
    const originalGetPropertyValue = CSSStyleDeclaration.prototype.getPropertyValue;
    const originalGetComputedStyle = window.getComputedStyle;

    const listToRestore: Array<() => void> = [];

    try {
      setIsGeneratingPDF(true);
      const element = invoiceRef.current;

      // 1. Patch CSSRule.prototype.cssText
      if (originalGetCSSRuleText && originalGetCSSRuleText.get) {
        const orig = originalGetCSSRuleText.get;
        Object.defineProperty(CSSRule.prototype, "cssText", {
          configurable: true,
          enumerable: true,
          get: function() {
            const val = orig.call(this);
            if (typeof val === "string" && val.includes("oklch")) {
              return convertOklchToRgb(val);
            }
            return val;
          }
        });
        listToRestore.push(() => {
          Object.defineProperty(CSSRule.prototype, "cssText", originalGetCSSRuleText);
        });
      }

      // 2. Patch CSSStyleDeclaration.prototype.cssText
      if (originalGetStyleDeclarationText && originalGetStyleDeclarationText.get) {
        const orig = originalGetStyleDeclarationText.get;
        Object.defineProperty(CSSStyleDeclaration.prototype, "cssText", {
          configurable: true,
          enumerable: true,
          get: function() {
            const val = orig.call(this);
            if (typeof val === "string" && val.includes("oklch")) {
              return convertOklchToRgb(val);
            }
            return val;
          }
        });
        listToRestore.push(() => {
          Object.defineProperty(CSSStyleDeclaration.prototype, "cssText", originalGetStyleDeclarationText);
        });
      }

      // 3. Patch CSSStyleDeclaration.prototype.getPropertyValue
      CSSStyleDeclaration.prototype.getPropertyValue = function(this: CSSStyleDeclaration, property: string) {
        const val = originalGetPropertyValue.call(this, property);
        if (typeof val === "string" && val.includes("oklch")) {
          return convertOklchToRgb(val);
        }
        return val;
      };
      listToRestore.push(() => {
        CSSStyleDeclaration.prototype.getPropertyValue = originalGetPropertyValue;
      });

      // 4. Patch window.getComputedStyle in parent window
      window.getComputedStyle = function(el: Element, pseudo?: string) {
        const style = originalGetComputedStyle.call(window, el, pseudo);
        return new Proxy(style, {
          get(target, prop) {
            if (prop === "getPropertyValue") {
              return function(propertyName: string) {
                const val = target.getPropertyValue(propertyName);
                if (typeof val === "string" && val.includes("oklch")) {
                  return convertOklchToRgb(val);
                }
                return val;
              };
            }
            const val = (target as any)[prop];
            if (typeof val === "string" && val.includes("oklch")) {
              return convertOklchToRgb(val);
            }
            if (typeof val === "function") {
              return val.bind(target);
            }
            return val;
          }
        }) as any;
      };
      listToRestore.push(() => {
        window.getComputedStyle = originalGetComputedStyle;
      });

      // Temporarily expand some styles for crisp layout in canvas capture if needed, standard class keeps it perfect.
      const canvas = await html2canvas(element, {
        scale: 2.2, // Ultra-sharp clear resolution
        useCORS: true,
        logging: false,
        backgroundColor: "#ffffff",
        windowWidth: 800, // force simulated desktop layout width to get desktop scale
        onclone: (clonedDoc) => {
          // Monkeypatch getComputedStyle in the cloned iframe's window context to dynamically translate 'oklch' values to fallback RGB color notations before html2canvas parses them
          const win = clonedDoc.defaultView as any;
          if (!win) return;
          
          const innerGetComputedStyle = win.getComputedStyle;
          win.getComputedStyle = function(el: any, pseudo: any) {
            const style = innerGetComputedStyle.call(win, el, pseudo);
            return new Proxy(style, {
              get(target, prop) {
                if (prop === "getPropertyValue") {
                  return function(propertyName: string) {
                    const val = target.getPropertyValue(propertyName);
                    if (typeof val === "string" && val.includes("oklch")) {
                      return convertOklchToRgb(val);
                    }
                    return val;
                  };
                }
                const val = (target as any)[prop];
                if (typeof val === "string" && val.includes("oklch")) {
                  return convertOklchToRgb(val);
                }
                if (typeof val === "function") {
                  return val.bind(target);
                }
                return val;
              }
            });
          };
        }
      });
      
      const imgData = canvas.toDataURL("image/jpeg", 0.95);
      
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });
      
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      
      // Aspect ratio conversion
      const imgWidth = canvas.width;
      const imgHeight = canvas.height;
      const ratio = imgWidth / imgHeight;
      
      const margin = 10; // 10mm padding on each side
      const contentWidth = pdfWidth - (margin * 2);
      const contentHeight = contentWidth / ratio;
      
      let finalWidth = contentWidth;
      let finalHeight = contentHeight;
      let xOffset = margin;
      let yOffset = margin;
      
      // Scale further to guarantee single-page fitting if too tall
      if (contentHeight > pdfHeight - (margin * 2)) {
        finalHeight = pdfHeight - (margin * 2);
        finalWidth = finalHeight * ratio;
        xOffset = (pdfWidth - finalWidth) / 2;
      }
      
      pdf.addImage(imgData, "JPEG", xOffset, yOffset, finalWidth, finalHeight);
      pdf.save(`Sophon_Receipt_${selectedInvoiceForPreview.id}.pdf`);
    } catch (error) {
      console.error("Error generating invoice PDF:", error);
      alert("មានបញ្ហាក្នុងការបង្កើតឯកសារ PDF។ សូមសាកល្បងម្តងទៀត!");
    } finally {
      setIsGeneratingPDF(false);
      // Restore all original prototypes to their pristine state
      listToRestore.forEach((restore) => {
        try {
          restore();
        } catch (e) {
          console.error("Error restoring prototype", e);
        }
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* NO PRINT AREA IN NON-PREVIEW MODE OR ENTIRE LIST CONTAINER */}
      {!selectedInvoiceForPreview ? (
        <div className="space-y-6 no-print">
          {/* SEARCH & FILTERS PANEL */}
          <div className="bg-white rounded-3xl border border-slate-100 p-6 shadow-xs">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between pb-4 border-b border-slate-100 gap-4">
              <div>
                <h3 className="text-lg font-bold text-slate-800">ប្រវត្តិវិកយបត្រ (Invoice Log History)</h3>
                <p className="text-xs text-slate-400">គ្រប់គ្រង បោះពុម្ពឡើងវិញ ឬលុបចេញនូវរាល់ទិន្នន័យនៃការបង់លុយ</p>
              </div>

              {/* Status statistics indicator */}
              <div className="flex gap-2">
                <span className="text-xs bg-slate-50 text-slate-600 px-3 py-1.5 rounded-xl border border-slate-100 font-semibold">
                  វិកយបត្រសរុប៖ {invoices.length}
                </span>
                <span className="text-xs bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-xl border border-emerald-100 font-semibold">
                  {language === "kh" ? "បង់រួច៖" : "Paid:"} {invoices.filter((i) => i.status === "Paid").length}
                </span>
                <span className="text-xs bg-amber-50 text-amber-700 px-3 py-1.5 rounded-xl border border-amber-100 font-semibold">
                  {language === "kh" ? "ខ្វះ៖" : "Overdue:"} {invoices.filter((i) => i.status === "Partial").length}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 mt-5">
              {/* Search */}
              <div className="md:col-span-8 relative">
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">{language === "kh" ? "ស្វែងរក" : "Search Recipient"}</label>
                <div className="relative">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 h-4 w-4" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={language === "kh" ? "វាយបញ្ចូល លេខវិកយបត្រ... ឈ្មោះសិស្ស... ឬថ្នាក់..." : "Type invoice reference number, student name, or class..."}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-1 focus:ring-teal-500 outline-hidden tracking-medium text-slate-800"
                  />
                </div>
              </div>

              {/* Status Filter */}
              <div className="md:col-span-4">
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">{language === "kh" ? "ស្ថានភាពបង់ប្រាក់" : "Payment Status"}</label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-1 focus:ring-teal-500 outline-hidden text-slate-705 font-medium"
                >
                  <option value="All">{language === "kh" ? "បង្ហាញទាំងអស់" : "All Status"}</option>
                  <option value="Paid">{language === "kh" ? "បង់រួចរាល់" : "Paid Only"}</option>
                  <option value="Partial">{language === "kh" ? "បង់បានខ្លះ" : "Partially Paid"}</option>
                  <option value="Unpaid">{language === "kh" ? "មិនទាន់បង់" : "Unpaid"}</option>
                </select>
              </div>
            </div>
          </div>

          {/* HISTORY TABLE CONTAINER */}
          <div className="bg-white rounded-3xl border border-slate-100 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              {filteredInvoices.length > 0 ? (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider font-sans">
                      <th className="py-3.5 px-4 w-28 text-center">{language === "kh" ? "លេខវិកយបត្រ" : "Invoice No."}</th>
                      <th className="py-3.5 px-4">{language === "kh" ? "កាលបរិច្ឆេទ" : "Billing Date"}</th>
                      <th className="py-3.5 px-4">{language === "kh" ? "ឈ្មោះសិស្ស" : "Student Name"}</th>
                      <th className="py-3.5 px-4">{language === "kh" ? "ថ្នាក់សិក្សាសកម្ម" : "Designated Class"}</th>
                      <th className="py-3.5 px-4">{language === "kh" ? "វិធីសាស្ត្របង់ប្រាក់" : "Method"}</th>
                      <th className="py-3.5 px-4 text-right">{language === "kh" ? "ប្រាក់សរុប" : "Total Due"}</th>
                      <th className="py-3.5 px-4 text-right bg-emerald-50/10">{language === "kh" ? "បានបង់" : "Amount Paid"}</th>
                      <th className="py-3.5 px-4 text-center">{language === "kh" ? "ស្ថានភាព" : "Status"}</th>
                      <th className="py-3.5 px-4 text-center w-28">{language === "kh" ? "ជម្រើស" : "Options"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredInvoices.map((inv) => (
                      <tr key={inv.id} className="hover:bg-slate-50/30 text-xs transition-colors">
                        {/* Inv ID */}
                        <td className="py-4 px-4 text-center font-bold text-teal-600 font-mono">
                          {inv.id}
                        </td>

                        {/* Date */}
                        <td className="py-4 px-4 font-mono text-slate-500">
                          {inv.date}
                        </td>

                        {/* Student Name */}
                        <td className="py-4 px-4 font-semibold text-slate-800">
                          {inv.studentName} <span className="text-[10px] text-slate-400 font-normal">({inv.gender === Gender.Female ? (language === "kh" ? "ស្រី" : "Female") : (language === "kh" ? "ប្រុស" : "Male")})</span>
                        </td>

                        {/* Class */}
                        <td className="py-4 px-4 text-slate-650 font-medium">
                          {inv.className}
                        </td>

                        {/* Payment Method */}
                        <td className="py-4 px-4 text-slate-500 font-mono">
                          <span className="bg-slate-100 text-slate-600 font-bold text-[10px] px-2 py-0.5 rounded-md">
                            {inv.paymentMethod}
                          </span>
                        </td>

                        {/* Total Due */}
                        <td className="py-4 px-4 text-right font-bold text-slate-800 font-mono">
                          ${inv.total.toFixed(2)}
                        </td>

                        {/* Paid Amount */}
                        <td className="py-4 px-4 text-right font-bold text-emerald-600 font-mono bg-emerald-55/5">
                          ${inv.paidAmount.toFixed(2)}
                        </td>

                        {/* Status Label */}
                        <td className="py-4 px-4 text-center">
                          <span
                            className={`px-2 py-1 rounded-full text-[9px] font-bold border ${
                              inv.status === PaymentStatus.Paid
                                ? "bg-emerald-50 border-emerald-100 text-emerald-700"
                                : inv.status === PaymentStatus.Partial
                                ? "bg-amber-50 border-amber-100 text-amber-700"
                                : "bg-rose-50 border-rose-100 text-rose-700"
                            }`}
                          >
                            {inv.status === PaymentStatus.Paid
                              ? (language === "kh" ? "បង់រួច" : "Paid")
                              : inv.status === PaymentStatus.Partial
                              ? (language === "kh" ? "ខ្វះខ្លះ" : "Partial")
                              : (language === "kh" ? "ជំពាក់" : "Unpaid")}
                          </span>
                        </td>

                        {/* Action buttons */}
                        <td className="py-4 px-4">
                          <div className="flex items-center justify-center space-x-2">
                            <button
                              onClick={() => {
                                if (onEditInvoice) onEditInvoice(inv);
                              }}
                              className="p-1 px-2.5 bg-indigo-50 text-indigo-600 hover:bg-indigo-600 hover:text-white rounded-lg flex items-center justify-center gap-1 transition-all text-[10px] font-semibold cursor-pointer"
                              title="កែសម្រួលវិកយបត្រ"
                            >
                              <Pencil size={12} /> កែប្រែ
                            </button>

                            <button
                              onClick={() => onSelectInvoiceForPreview(inv)}
                              className="p-1 px-2.5 bg-teal-50 text-teal-600 hover:bg-teal-600 hover:text-white rounded-lg flex items-center justify-center gap-1 transition-all text-[10px] font-semibold cursor-pointer"
                              title="បង្ហាញវិកយបត្រ"
                            >
                              <Printer size={12} /> បោះពុម្ព
                            </button>

                            <button
                              onClick={() => {
                                setDeletingInvoice(inv);
                              }}
                              className="p-1 text-slate-350 hover:text-rose-600 rounded-md hover:bg-rose-50 transition-all cursor-pointer"
                              title="លុបវិកយបត្រ"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="p-12 text-center bg-slate-50/20">
                  <FileText size={44} className="mx-auto text-slate-300 stroke-1" />
                  <h4 className="font-semibold text-slate-600 mt-3 text-sm">{language === "kh" ? "មិនទាន់មានទិន្នន័យវិកយបត្រនៅឡើយទេ" : "No invoice records found"}</h4>
                  <p className="text-slate-400 text-xs mt-1">
                    {language === "kh" ? "វិកយបត្រដែលបានបង្កើតទាំងអស់ នឹងត្រូវបានបង្ហាញនៅក្នុងប្រអប់នេះ។" : "All created invoices and payment histories will reside here."}
                  </p>
                </div>
              )}
            </div>
            
            {/* Table Footer */}
            {filteredInvoices.length > 0 && (
              <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row sm:justify-between text-xs text-slate-500 font-medium space-y-1 sm:space-y-0">
                <p>{language === "kh" ? `កំពុងបង្ហាញវិកយបត្រ ${filteredInvoices.length} ក្នុងចំណោមសរុប ${invoices.length}` : `Showing ${filteredInvoices.length} of ${invoices.length} receipts`}</p>
                <div className="space-x-4">
                  <span>{language === "kh" ? "ប្រមូលប្រាក់បានសរុប៖" : "Total Collected:"} <strong className="text-slate-800 font-mono">${filteredInvoices.reduce((sum, i) => sum + i.paidAmount, 0).toFixed(2)}</strong></span>
                  <span>{language === "kh" ? "ជំពាក់សរុប៖" : "Total Overdue:"} <strong className="text-rose-600 font-mono">${filteredInvoices.reduce((sum, i) => sum + i.balanceDue, 0).toFixed(2)}</strong></span>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* INDIVIDUAL BILL PRINT VIEW SCREEN */
        <div className="space-y-6">
          {/* Action Header bar for the preview - Hidden in print */}
          <div className="bg-slate-900 text-slate-100 px-5 py-4 rounded-3xl flex justify-between items-center shadow-md no-print border-l-4 border-teal-500">
            <div className="flex items-center space-x-3 text-xs sm:text-sm">
              <button
                onClick={() => onSelectInvoiceForPreview(null)}
                className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition-all cursor-pointer"
              >
                <ArrowLeft size={16} />
              </button>
              <div>
                <p className="font-semibold text-white">{language === "kh" ? `ជម្រើសបោះពុម្ពវិកយបត្រ (${selectedInvoiceForPreview.id})` : `Invoice Printing Controls (${selectedInvoiceForPreview.id})`}</p>
                <p className="text-[11px] text-slate-400">{language === "kh" ? "ចុចប៊ូតុងខាងក្រោមដើម្បីទាញយកជាឯកសារ PDF ឬព្រីនផ្ទាល់តាមម៉ាស៊ីន" : "Trigger offline web printer or export high fidelity PDF files"}</p>
              </div>
            </div>

            <div className="flex space-x-2">
              <button
                onClick={() => onSelectInvoiceForPreview(null)}
                disabled={isGeneratingPDF}
                className="bg-slate-800/85 hover:bg-slate-800 text-slate-305 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer disabled:opacity-55 font-sans"
              >
                {language === "kh" ? "ត្រឡប់ក្រោយ" : "Back"}
              </button>
              <button
                onClick={handlePrint}
                disabled={isGeneratingPDF}
                className="bg-slate-700 hover:bg-slate-600 text-white rounded-xl px-3.5 py-1.5 text-xs font-semibold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer disabled:opacity-55 font-sans"
              >
                <Printer size={13} /> {language === "kh" ? "បោះពុម្ព" : "Print"}
              </button>
              <button
                onClick={handleDownloadPDF}
                disabled={isGeneratingPDF}
                className="bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white rounded-xl px-4 py-1.5 text-xs font-bold flex items-center gap-1.5 transition-all shadow-md cursor-pointer disabled:opacity-55 font-sans"
              >
                {isGeneratingPDF ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    {language === "kh" ? "កំពុងបង្កើត... (PDF)" : "Generating..."}
                  </>
                ) : (
                  <>
                    <Download size={13} />
                    {language === "kh" ? "ទាញយកជា PDF" : "Download PDF"}
                  </>
                )}
              </button>
            </div>
          </div>

          {/* PHYSICAL INVOICE CONTAINER SHEET */}
          <div ref={invoiceRef} className="bg-white rounded-3xl border border-slate-200 shadow-xl p-8 max-w-[800px] mx-auto text-slate-800 transition-all font-sans relative overflow-hidden ring-1 ring-slate-100">
            {/* Top design header ribbons - decorative only */}
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-teal-500 via-emerald-600 to-teal-600 no-print"></div>

            {/* BILL HEADER GROUP */}
            <div className="flex flex-col sm:flex-row justify-between items-start border-b border-double border-slate-300 pb-6 gap-6">
              {/* Educational center Logo Slots/Corporate title */}
              <div className="space-y-1.5 text-slate-705">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-teal-600 rounded-2xl flex items-center justify-center text-white font-extrabold text-sm shadow-sm border border-teal-500 overflow-hidden shrink-0">
                    {org.logoUrl.startsWith("data:") || org.logoUrl.startsWith("http") ? (
                      <img src={org.logoUrl} alt="Logo" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <span className="text-sm font-black uppercase text-white">{org.logoUrl || "S"}</span>
                    )}
                  </div>
                  <div>
                    <h1 className="text-base sm:text-lg font-bold text-slate-900 leading-tight">
                      {org.orgNameKh}
                    </h1>
                    <p className="text-[9px] sm:text-[10px] text-slate-500 font-bold tracking-wider uppercase font-mono text-teal-600 mt-0.5">
                      {org.orgNameEn}
                    </p>
                  </div>
                </div>
                <div className="text-[10px] text-slate-500 space-y-0.5 mt-3 font-medium font-sans">
                  {org.address && <p>{language === "kh" ? `📍 អាសយដ្ឋាន៖ ${org.address}` : `📍 Address: ${org.address}`}</p>}
                  {org.phone && <p>{language === "kh" ? `📞 ទូរស័ព្ទ៖ ${org.phone}` : `📞 Phone: ${org.phone}`}</p>}
                  {org.email && <p>{language === "kh" ? `✉️ អ៊ីមែល៖ ${org.email}` : `✉️ Email: ${org.email}`}</p>}
                  {org.website && <p>{language === "kh" ? `🌐 គេហទំព័រ៖ ${org.website}` : `🌐 Website: ${org.website}`}</p>}
                </div>
              </div>

              {/* Invoice Specifics */}
              <div className="text-left sm:text-right space-y-1 self-stretch flex flex-col justify-between items-start sm:items-end">
                <div className="inline-block bg-teal-50 border border-teal-100 rounded-xl px-4 py-1.5 text-right no-print">
                  <p className="text-[10px] font-bold text-teal-700 uppercase tracking-wider">{language === "kh" ? "វិកយបត្រផ្លូវការ" : "OFFICIAL RECEIPT"}</p>
                </div>
                <div className="py-2 space-y-1 text-xs">
                  <h2 className="text-xl font-bold text-slate-900 tracking-tight">{language === "kh" ? "វិកយបត្របង់ប្រាក់" : "OFFICIAL PAYMENT RECEIPT"}</h2>
                  <p className="font-bold text-teal-600 font-mono text-sm">
                    {language === "kh" ? `លេខវិកយបត្រ (No.) : ${selectedInvoiceForPreview.id}` : `Receipt Number: ${selectedInvoiceForPreview.id}`}
                  </p>
                  <p className="text-slate-500 font-medium">
                    {language === "kh" ? "កាលបរិច្ឆេទ (Date) : " : "Billing Date: "}<span className="font-mono">{selectedInvoiceForPreview.date}</span>
                  </p>
                </div>
              </div>
            </div>

            {/* BILL STUDENT PARTICULARS */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50/50 rounded-2xl p-5 my-6 border border-slate-100 divide-y md:divide-y-0 md:divide-x divide-slate-200/60">
              {/* Student info */}
              <div className="space-y-1.5 pb-3 md:pb-0">
                <h4 className="text-[11px] font-extrabold text-teal-600 uppercase tracking-wider mb-2 font-sans">
                  {language === "kh" ? "ព័ត៌មានសិស្ស" : "STUDENT PARTICULARS"}
                </h4>
                <div className="grid grid-cols-12 gap-y-1 text-xs text-slate-700">
                  <span className="col-span-5 text-slate-500 font-semibold">{language === "kh" ? "ឈ្មោះសិស្ស:" : "Student Name:"}</span>
                  <span className="col-span-7 font-bold text-slate-900">{selectedInvoiceForPreview.studentName}</span>
                  
                  <span className="col-span-5 text-slate-500 font-semibold">{language === "kh" ? "ភេទ:" : "Gender:"}</span>
                  <span className="col-span-7 font-semibold">
                    {selectedInvoiceForPreview.gender === Gender.Female 
                      ? (language === "kh" ? "ស្រី" : "Female") 
                      : (language === "kh" ? "ប្រុស" : "Male")}
                  </span>

                  <span className="col-span-5 text-slate-500 font-semibold">{language === "kh" ? "លេខទូរស័ព្ទ:" : "Phone Number:"}</span>
                  <span className="col-span-7 font-mono font-medium text-slate-800">{selectedInvoiceForPreview.phone}</span>
                </div>
              </div>

              {/* Class Info */}
              <div className="space-y-1.5 pt-3 md:pt-0 md:pl-5">
                <h4 className="text-[11px] font-extrabold text-teal-600 uppercase tracking-wider mb-2 font-sans">
                  {language === "kh" ? "ថ្នាក់សិក្សាសកម្ម" : "REGISTERED ACADEMIC COURSE"}
                </h4>
                <div className="grid grid-cols-12 gap-y-1 text-xs text-slate-700">
                  <span className="col-span-5 text-slate-500 font-semibold">{language === "kh" ? "ថ្នាក់សិក្សា:" : "Class / Unit:"}</span>
                  <span className="col-span-7 font-bold text-slate-900 leading-tight">{selectedInvoiceForPreview.className}</span>

                  <span className="col-span-5 text-slate-500 font-semibold">{language === "kh" ? "អត្តលេខសិស្ស:" : "Student UID:"}</span>
                  <span className="col-span-7 font-mono font-medium text-slate-500">{selectedInvoiceForPreview.studentId}</span>

                  <span className="col-span-5 text-slate-500 font-semibold">{language === "kh" ? "វិធីបង់ប្រាក់:" : "Payment Method:"}</span>
                  <span className="col-span-7 font-bold text-teal-600 text-[11px] font-mono">{selectedInvoiceForPreview.paymentMethod}</span>
                </div>
              </div>
            </div>

            {/* ITEMS BILLING TABLE */}
            <div className="my-6">
              <table className="w-full border-collapse text-left border border-slate-205 rounded-xl overflow-hidden">
                <thead>
                  <tr className="bg-slate-100/80 border-b border-slate-250 text-[11px] font-bold text-slate-700 uppercase tracking-wider font-sans">
                    <th className="py-2.5 px-3 border-r border-slate-250 text-center w-12">{language === "kh" ? "ល.រ" : "No."}</th>
                    <th className="py-2.5 px-3 border-r border-slate-250">{language === "kh" ? "ការពិពណ៌នាពីសេវាកម្មសិក្សា" : "COURSE / SERVICE DETAILS"}</th>
                    <th className="py-2.5 px-3 border-r border-slate-250 text-right w-24">{language === "kh" ? "តម្លៃដើម" : "Rate"}</th>
                    <th className="py-2.5 px-3 border-r border-slate-250 text-center w-16">{language === "kh" ? "ចំនួន" : "Qty"}</th>
                    <th className="py-2.5 px-3 border-r border-slate-250 text-center w-20">{language === "kh" ? "បញ្ចុះតម្លៃ" : "Dis (%)"}</th>
                    <th className="py-2.5 px-3 text-right w-28">{language === "kh" ? "ប្រាក់សរុប" : "Total due"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {selectedInvoiceForPreview.items.map((itm, idx) => (
                    <tr key={itm.id} className="text-xs text-slate-800 font-medium">
                      <td className="py-3 px-3 border-r border-slate-200 text-center font-mono text-slate-500">{idx + 1}</td>
                      <td className="py-3 px-3 border-r border-slate-200 font-semibold text-slate-800">{itm.description}</td>
                      <td className="py-3 px-3 border-r border-slate-200 text-right font-mono text-slate-600">${itm.price.toFixed(2)}</td>
                      <td className="py-3 px-3 border-r border-slate-200 text-center font-mono">{itm.quantity}</td>
                      <td className="py-3 px-3 border-r border-slate-200 text-center font-mono text-emerald-600">
                        {itm.discountPercent > 0 ? `${itm.discountPercent}%` : "0%"}
                      </td>
                      <td className="py-3 px-3 text-right font-bold font-mono text-slate-900">${itm.total.toFixed(2)}</td>
                    </tr>
                  ))}
                  
                  {/* Empty Spacer Rows to resemble physical receipts */}
                  {selectedInvoiceForPreview.items.length < 3 && 
                    Array.from({ length: 3 - selectedInvoiceForPreview.items.length }).map((_, i) => (
                      <tr key={`empty-${i}`} className="h-9 border-b border-slate-200/50">
                        <td className="py-2 px-3 border-r border-slate-200"></td>
                        <td className="py-2 px-3 border-r border-slate-200"></td>
                        <td className="py-2 px-3 border-r border-slate-200"></td>
                        <td className="py-2 px-3 border-r border-slate-200"></td>
                        <td className="py-2 px-3 border-r border-slate-200"></td>
                        <td className="py-2 px-3"></td>
                      </tr>
                    ))
                  }
                </tbody>
              </table>
            </div>

            {/* TOTALS CALCULATION AREA */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start mt-6 pt-4 border-t border-slate-300">
              {/* Khmer dual currency note */}
              <div className="text-slate-500 text-[10px] space-y-1.5 bg-slate-50 rounded-xl p-3 border border-slate-100 font-medium font-sans">
                <p className="font-semibold text-slate-700">{language === "kh" ? "⚠️ សេចក្តីបញ្ជាក់បន្ថែម៖" : "⚠️ Receipt Terms & Policies:"}</p>
                <p>• {language === "kh" ? "ប្រាក់ដែលបានបង់រួចហើយ មិនអាចដកវិញបានទេ" : "Tuition and school fee packages are non-refundable"}.</p>
                <p>• {language === "kh" ? "អត្រាប្តូរប្រាក់សន្មត់៖ $1 = 4,100៛" : "Fixed internal currency exchange rate: $1 = 4,100 KHR"}.</p>
                <p>• {language === "kh" ? "សូមរក្សាទុកវិកយបត្រនេះដើម្បីផ្ទៀងផ្ទាត់ទិន្នន័យ" : "Please keep this physical receipt statement for account reviews"}.</p>
              </div>

              {/* Maths Table */}
              <table className="w-full text-xs">
                <tbody>
                  <tr className="border-b border-slate-200">
                    <td className="py-1.5 text-slate-500 font-semibold">{language === "kh" ? "ទឹកប្រាក់សរុប:" : "Subtotal Amount:"}</td>
                    <td className="py-1.5 text-right font-bold text-slate-700 font-mono">${selectedInvoiceForPreview.subtotal.toFixed(2)}</td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="py-1.5 text-slate-500 font-semibold">{language === "kh" ? "បញ្ចុះតម្លៃសរុប:" : "Discount Amount:"}</td>
                    <td className="py-1.5 text-right font-bold text-emerald-600 font-mono">-${selectedInvoiceForPreview.discountAmount.toFixed(2)}</td>
                  </tr>
                  <tr className="border-b border-slate-300">
                    <td className="py-1.5 text-slate-800 font-extrabold text-xs">{language === "kh" ? "ត្រូវទូទាត់សរុប (USD):" : "Grand Total Due (USD):"}</td>
                    <td className="py-1.5 text-right font-extrabold text-slate-900 font-mono text-[13px]">${selectedInvoiceForPreview.total.toFixed(2)}</td>
                  </tr>
                  <tr className="border-b border-slate-200 bg-teal-50/40">
                    <td className="py-2 px-2 text-teal-800 font-extrabold text-[10.5px]">{language === "kh" ? "សរុបជាប្រាក់រៀល:" : "Subtotal in Riels (KHR):"}</td>
                    <td className="py-2 px-2 text-right font-extrabold text-teal-800 font-mono text-[12px]">
                      ៛{(selectedInvoiceForPreview.total * EXCHANGE_RATE).toLocaleString()}
                    </td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="py-1.5 text-slate-800 font-bold">{language === "kh" ? "ទឹកប្រាក់បានបង់សរុប:" : "Total Amount Received:"}</td>
                    <td className="py-1.5 text-right font-bold text-emerald-600 font-mono">${selectedInvoiceForPreview.paidAmount.toFixed(2)}</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 text-slate-500 font-semibold">{language === "kh" ? "ប្រាក់ដែលនៅជំពាក់:" : "Balance Due:"}</td>
                    <td className={`py-1.5 text-right font-extrabold font-mono text-sm ${
                      selectedInvoiceForPreview.balanceDue > 0 ? "text-rose-600" : "text-slate-550"
                    }`}>
                      ${selectedInvoiceForPreview.balanceDue.toFixed(2)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* TRUST SIGNATURE AREAS */}
            <div className="grid grid-cols-2 text-center mt-12 gap-8">
              {/* Student payer */}
              <div className="space-y-1">
                <p className="text-xs font-bold text-slate-800">{language === "kh" ? "សរុបសិស្ស / អ្នកបង់ប្រាក់" : "Student / Payer Signatory"}</p>
                <p className="text-[10px] text-slate-400">{language === "kh" ? "ស្នាមមេដៃ ឬហត្ថលេខា" : "Signature / Fingerprint"}</p>
                <div className="h-16"></div>
                <p className="text-xs font-semibold text-slate-400">...............................................</p>
              </div>

              {/* Cashier receiver */}
              <div className="space-y-1">
                <p className="text-xs font-bold text-slate-800">{language === "kh" ? "បេឡាករ / អ្នកទទួលប្រាក់" : "Cashier / Collector Signatory"}</p>
                <p className="text-[10px] text-teal-600 font-semibold">{language === "kh" ? `ឈ្មោះ៖ ${selectedInvoiceForPreview.cashierName}` : `Name: ${selectedInvoiceForPreview.cashierName}`}</p>
                <div className="h-16 flex items-center justify-center relative">
                  {/* Decorative stamp circle for design flare */}
                  <div className="absolute w-12 h-12 rounded-full border-2 border-dashed border-rose-500/30 flex items-center justify-center text-[8px] font-bold text-rose-500/40 rotate-12 uppercase pointer-events-none font-sans">
                    {language === "kh" ? "សាលារៀន" : "OFFICE"}
                  </div>
                </div>
                <p className="text-xs font-semibold text-slate-400">...............................................</p>
              </div>
            </div>

            {/* Bottom thank you message */}
            <div className="border-t border-dashed border-slate-200 mt-10 pt-4 text-center">
              <p className="text-[10.5px] italic text-slate-500 font-semibold font-sans">
                {language === "kh" 
                  ? "🙏 សូមអរគុណសម្រាប់ការបង់ប្រាក់! សូមជូនពរលោកអ្នកទទួលបានការសិក្សាដ៏ជោគជ័យ!" 
                  : "🙏 Thank you for your payment! Wishing you academic success!"}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* DELETE INVOICE CONFIRMATION MODAL */}
      {deletingInvoice && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in no-print font-sans">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-slate-100 overflow-hidden transform transition-all animate-in zoom-in-95">
            <div className="bg-gradient-to-r from-rose-650 to-red-650 p-5 text-white flex items-center justify-between animate-none">
              <div>
                <h3 className="text-lg font-bold">{language === "kh" ? "លុបវិកយបត្រ" : "Delete Invoice Statement"}</h3>
                <p className="text-rose-100 text-xs mt-0.5">{language === "kh" ? `លេខវិកយបត្រ៖ ${deletingInvoice.id}` : `Invoice Reference: ${deletingInvoice.id}`}</p>
              </div>
              <button 
                type="button"
                onClick={() => setDeletingInvoice(null)} 
                className="text-white hover:text-slate-200 font-bold text-xs cursor-pointer p-1"
              >
                {language === "kh" ? "បិទ" : "Close"}
              </button>
            </div>
            
            <div className="p-5 space-y-4 text-slate-700">
              <div className="flex items-start gap-3">
                <div className="p-3 bg-rose-50 text-rose-600 rounded-full shrink-0">
                  <Trash2 size={24} />
                </div>
                <div>
                  <h4 className="font-bold text-slate-1000 text-sm">{language === "kh" ? "តើអ្នកប្រាកដជាចង់លុបវិកយបត្រនេះមែនទេ?" : "Are you sure you want to delete this invoice statement?"}</h4>
                  <p className="text-xs text-slate-400 mt-1">
                    {language === "kh" ? "ឈ្មោះសិស្ស: " : "Student Name: "}<strong>{deletingInvoice.studentName}</strong> <br />
                    {language === "kh" ? "ថ្នាក់រៀន: " : "Designated Class: "}<strong>{deletingInvoice.className}</strong> <br />
                    {language === "kh" ? "ចំនួនទឹកប្រាក់: " : "Total Amount: "}<strong className="text-rose-600">${deletingInvoice.total.toFixed(2)}</strong>
                  </p>
                </div>
              </div>

              <div className="p-3 bg-rose-50/50 rounded-xl border border-rose-100/50 text-xs mt-2 text-rose-800 font-sans">
                ⚠️ <strong>{language === "kh" ? "សូមសម្គាល់៖" : "Important Warning:"}</strong> {language === "kh" ? "ការលុបវិកយបត្រនេះនឹងដកព័ត៌មាននៃការបង់ប្រាក់ចេញពីបញ្ជីប្រវត្តិរូប។ ប្រសិនបើសិស្សចង់បង់ប្រាក់ម្តងទៀត អ្នកនឹងត្រូវបង្កើតវិកយបត្រថ្មី។" : "Deleting this invoice record permanently removes payment records from student profile database. Recurrent bills will require a new invoice sheet."}
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setDeletingInvoice(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold rounded-lg transition-all cursor-pointer"
                >
                  {language === "kh" ? "បោះបង់" : "Cancel"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteInvoice(deletingInvoice.id);
                    setDeletingInvoice(null);
                  }}
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-lg transition-all cursor-pointer"
                >
                  {language === "kh" ? "យល់ព្រមលុប" : "Delete"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
