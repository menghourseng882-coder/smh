/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { Class, Student, Invoice, PaymentStatus, Gender } from "../types";
import { DollarSign, Users, Receipt, AlertCircle, TrendingUp, Calendar } from "lucide-react";
import { translations } from "../translations";

interface DashboardProps {
  language?: "kh" | "en";
  classes: Class[];
  students: Student[];
  invoices: Invoice[];
  onSelectInvoice: (invoice: Invoice) => void;
}

export default function Dashboard({ language = "kh", classes, students, invoices, onSelectInvoice }: DashboardProps) {
  const t = translations[language];

  // 1. Core Revenue / Balance Calculations
  const totalRevenueCollected = invoices.reduce((sum, inv) => sum + inv.paidAmount, 0);
  const totalOutstandingBalance = invoices.reduce((sum, inv) => sum + inv.balanceDue, 0);
  const totalInvoiceBilled = invoices.reduce((sum, inv) => sum + inv.total, 0);
  const studentsCount = students.length;
  const classesCount = classes.length;

  // 2. Class allocations & Revenues
  const classBreakdown = classes.map((cls) => {
    const clsStudents = students.filter((s) => s.classId === cls.id);
    const clsInvoices = invoices.filter((i) => i.classId === cls.id);
    const clsRevenue = clsInvoices.reduce((sum, i) => sum + i.paidAmount, 0);
    const clsOuststanding = clsInvoices.reduce((sum, i) => sum + i.balanceDue, 0);

    return {
      id: cls.id,
      name: cls.name,
      teacher: cls.teacher,
      studentCount: clsStudents.length,
      revenueCollected: clsRevenue,
      outstanding: clsOuststanding,
      percentage: studentsCount > 0 ? (clsStudents.length / studentsCount) * 100 : 0,
    };
  });

  // Sort classes by revenue descending for charting
  const sortedByRevenue = [...classBreakdown].sort((a, b) => b.revenueCollected - a.revenueCollected);
  const maxRevenueInClass = sortedByRevenue[0]?.revenueCollected || 100;

  // Newest Invoice Logs (last 4 invoices)
  const recentInvoices = [...invoices]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 4);

  return (
    <div className="space-y-6">
      {/* SECTION 1: MASTER METRIC TILES */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Revenue card */}
        <div className="bg-slate-900 text-white rounded-3xl p-6 shadow-xs relative overflow-hidden group border border-slate-800">
          <div className="absolute right-0 bottom-0 translate-x-4 translate-y-4 text-emerald-500/10 opacity-75 group-hover:scale-115 transition-transform pointer-events-none">
            💲
          </div>
          <span className="text-[10px] font-bold text-teal-400 bg-teal-950 border border-teal-800/60 px-2.5 py-1 rounded-full uppercase tracking-wider">
            {t.collectedRevenue}
          </span>
          <p className="text-3xl font-extrabold mt-4 font-mono text-emerald-400">
            ${totalRevenueCollected.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <p className="text-slate-400 text-xs mt-1.5 flex items-center gap-1">
            <TrendingUp size={13} className="text-emerald-400" /> {t.tuitionBilled} ${totalInvoiceBilled.toFixed(2)}
          </p>
        </div>

        {/* Total Outstanding Card */}
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-xs relative overflow-hidden group">
          <span className="text-[10px] font-bold text-rose-600 bg-rose-50 border border-rose-100 px-2.5 py-1 rounded-full uppercase tracking-wider">
            {t.outstandingDebt}
          </span>
          <p className="text-3xl font-extrabold mt-4 font-mono text-rose-600">
            ${totalOutstandingBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <p className="text-slate-500 text-xs mt-1.5 flex items-center gap-1.5">
            <AlertCircle size={13} className="text-rose-500" /> {t.paymentFollowUp}
          </p>
        </div>

        {/* Total Students Card */}
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-xs relative overflow-hidden group">
          <span className="text-[10px] font-bold text-teal-600 bg-teal-50 border border-teal-100 px-2.5 py-1 rounded-full uppercase tracking-wider">
            {t.totalStudents}
          </span>
          <p className="text-3xl font-extrabold mt-4 font-mono text-slate-800">
            {studentsCount} <span className="text-sm font-normal text-slate-400">{t.studentUnit}</span>
          </p>
          <p className="text-slate-500 text-xs mt-1.5">
            {t.classRosterLabel}
          </p>
        </div>

        {/* Total Classes Card */}
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-xs relative overflow-hidden group">
          <span className="text-[10px] font-bold text-slate-500 bg-slate-100 border border-slate-205 px-2.5 py-1 rounded-full uppercase tracking-wider">
            {t.activeClasses}
          </span>
          <p className="text-3xl font-extrabold mt-4 font-mono text-slate-800">
            {classesCount} <span className="text-sm font-normal text-slate-400">{t.classUnit}</span>
          </p>
          <p className="text-slate-500 text-xs mt-1.5">
            {t.schoolTeacherDesc}
          </p>
        </div>
      </div>

      {/* SECTION 2: GRAPHICAL BARS & REVENUE PER CLASS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Revenue Allocation Visual Indicator */}
        <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-100 p-6 shadow-xs space-y-6">
          <div>
            <h3 className="text-sm font-bold text-slate-800">{t.revenueByClass}</h3>
            <p className="text-xs text-slate-450 mt-0.5">{t.chartDesc}</p>
          </div>

          <div className="space-y-4">
            {sortedByRevenue.map((cls) => {
              const fillRatio = cls.revenueCollected / maxRevenueInClass;
              const percentBar = Math.max(5, fillRatio * 100);

              return (
                <div key={cls.id} className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-slate-700 max-w-[250px] truncate" title={cls.name}>
                      {cls.name}
                    </span>
                    <div className="space-x-1.5 text-right">
                      <span className="font-bold text-teal-600 font-mono">${cls.revenueCollected.toFixed(2)}</span>
                      {cls.outstanding > 0 && (
                        <span className="text-[10px] text-rose-500 bg-rose-50 px-1 py-0.5 rounded-md font-mono">
                          {language === "kh" ? "ជំពាក់៖" : "Due:"} ${cls.outstanding.toFixed(0)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* SVG style horizontal bar with glow */}
                  <div className="w-full bg-slate-100/75 h-3.5 rounded-full overflow-hidden relative">
                    <div
                      style={{ width: `${percentBar}%` }}
                      className="bg-gradient-to-r from-teal-500 to-emerald-600 h-full rounded-full transition-all duration-700 shadow-[2px_0px_6px_rgba(20,184,166,0.3)]"
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Class Enrollment Allocator */}
        <div className="lg:col-span-4 bg-white rounded-3xl border border-slate-100 p-6 shadow-xs flex flex-col justify-between space-y-5">
          <div>
            <h3 className="text-sm font-bold text-slate-800">{t.studentRatio}</h3>
            <p className="text-xs text-slate-450 mt-0.5">{t.ratioDesc}</p>
          </div>

          <div className="space-y-4 overflow-y-auto max-h-56">
            {classBreakdown.map((item) => (
              <div key={item.id} className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 transition-colors">
                <div className="space-y-0.5 max-w-[180px]">
                  <p className="text-xs font-bold text-slate-700 truncate">{item.name}</p>
                  <p className="text-[10.5px] text-slate-400">{language === "kh" ? "គ្រូ៖" : "Tch:"} {item.teacher.split(" ")[0]}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-bold text-slate-800 font-mono">{item.studentCount} {t.studentUnit}</p>
                  <p className="text-[10px] text-teal-500 font-bold font-mono">{item.percentage.toFixed(0)}%</p>
                </div>
              </div>
            ))}
          </div>

          {/* Quick summary check */}
          <div className="bg-emerald-50/50 rounded-2xl p-4 border border-emerald-100/50 flex items-center justify-between">
            <span className="text-xs text-emerald-800 font-semibold Khmer-font">
              {t.balanceAlert}
            </span>
          </div>
        </div>
      </div>

      {/* SECTION 3: RECENT INVOICE BILL FLOW */}
      <div className="bg-white rounded-3xl border border-slate-100 p-6 shadow-xs">
        <div className="flex justify-between items-center pb-4 border-b border-slate-100 mb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-800">{t.recentLedger}</h3>
            <p className="text-xs text-slate-450 mt-0.5">{t.ledgerFeedDesc}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {recentInvoices.map((inv) => (
            <div
              key={inv.id}
              onClick={() => onSelectInvoice(inv)}
              className="p-4 rounded-2xl border border-slate-100 hover:border-teal-500/30 hover:bg-slate-50/20 cursor-pointer transition-all flex items-start justify-between group"
            >
              <div className="space-y-1.5">
                <div className="flex items-center space-x-2">
                  <span className="text-[10px] font-bold text-teal-650 bg-teal-50 border border-teal-100 rounded-md font-mono px-1.5 py-0.5">
                    {inv.id}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
                    <Calendar size={10} /> {inv.date}
                  </span>
                </div>

                <p className="text-xs font-bold text-slate-800 group-hover:text-teal-600 transition-colors">
                  {inv.studentName}
                </p>

                <p className="text-[11px] text-slate-500 line-clamp-1 font-medium">
                  🏫 {inv.className}
                </p>
              </div>

              <div className="text-right flex flex-col justify-between self-stretch">
                <span className="text-xs font-bold font-mono text-slate-800">
                  ${inv.paidAmount.toFixed(2)}
                </span>
                
                <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                  inv.status === PaymentStatus.Paid
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-amber-50 text-amber-700"
                }`}>
                  {inv.status === PaymentStatus.Paid ? t.paid : t.partial}
                </span>
              </div>
            </div>
          ))}
          {recentInvoices.length === 0 && (
            <p className="col-span-2 text-center py-6 text-xs text-slate-400 italic">{t.noTuitionLedger}</p>
          )}
        </div>
      </div>
    </div>
  );
}
