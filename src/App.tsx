/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Class, Student, Invoice, Gender, PaymentStatus, OrgProfile, UserAccount } from "./types";
import { initialClasses, initialStudents, initialInvoices } from "./initialData";
import { translations, Language } from "./translations";
import Dashboard from "./components/Dashboard";
import InvoiceBuilder from "./components/InvoiceBuilder";
import ClassTables from "./components/ClassTables";
import InvoiceList from "./components/InvoiceList";
import AccountSettings from "./components/AccountSettings";
import { onAuthStateChanged } from "firebase/auth";
import { onSnapshot, collection, doc, setDoc, deleteDoc, writeBatch, getDocs, getDoc } from "firebase/firestore";
import { db, auth, OperationType, handleFirestoreError, loginWithGoogle } from "./firebase";

// Automatic cloud-database seeding utility for newly logged-in Google accounts
async function seedUserWorkspaceIfEmpty(userId: string) {
  try {
    const classesPath = `users/${userId}/classes`;
    const classesSnap = await getDocs(collection(db, classesPath));
    if (classesSnap.empty) {
      console.log("Seeding initial data for user:", userId);
      
      // 1. Seed org profile
      const profilePath = `users/${userId}/profile/org`;
      await setDoc(doc(db, profilePath), {
        orgNameKh: "វិទ្យាស្ថានបច្ចេកវិទ្យា និងភាសា សោភ័ណ",
        orgNameEn: "SOPHON TECHNOLOGY & LANGUAGE INSTITUTE",
        logoUrl: "S",
        address: "វិថីសម្តេច សីហនុ, រាជធានីភ្នំពេញ, ប្រទេសកម្ពុជា",
        phone: "012 999 888 / 010 777 666",
        email: "info@sophon-institute.edu.kh",
        website: "www.sophon-institute.edu.kh"
      });

      // 2. Seed classes
      for (const cls of initialClasses) {
        await setDoc(doc(db, classesPath, cls.id), cls);
      }

      // 3. Seed students
      const studentsPath = `users/${userId}/students`;
      for (const std of initialStudents) {
        await setDoc(doc(db, studentsPath, std.id), std);
      }

      // 4. Seed invoices
      const invoicesPath = `users/${userId}/invoices`;
      for (const inv of initialInvoices) {
        await setDoc(doc(db, invoicesPath, inv.id), inv);
      }
    }
  } catch (error) {
    console.error("Error seeding user workspace:", error);
  }
}
import {
  LayoutDashboard,
  Receipt,
  GraduationCap,
  ClipboardList,
  Plus,
  Trash2,
  BookOpen,
  Calendar,
  Layers,
  Settings,
  Menu,
  X,
  ShieldX,
  Pencil,
  Building
} from "lucide-react";

export default function App() {
  // Key Storage Names
  const CLASSES_KEY = "sophon_billing_classes";
  const STUDENTS_KEY = "sophon_billing_students";
  const INVOICES_KEY = "sophon_billing_invoices";

  // State Declarations
  const [language, setLanguage] = useState<Language>(() => {
    const saved = localStorage.getItem("sophon_billing_lang");
    return (saved === "en" || saved === "kh") ? saved : "kh";
  });
  const t = translations[language];

  // Language toggle helper
  const toggleLanguage = (lang: Language) => {
    setLanguage(lang);
    localStorage.setItem("sophon_billing_lang", lang);
  };

  const [classes, setClasses] = useState<Class[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [activeTab, setActiveTab] = useState<"dashboard" | "invoice-builder" | "class-tables" | "invoice-list" | "class-manager" | "account-settings">("dashboard");
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  // Custom organization profile and administrator user details from local storage
  const [orgProfile, setOrgProfile] = useState<OrgProfile>(() => {
    const saved = localStorage.getItem("sophon_billing_org");
    if (saved) return JSON.parse(saved);
    return {
      orgNameKh: "វិទ្យាស្ថានបច្ចេកវិទ្យា និងភាសា សោភ័ណ",
      orgNameEn: "SOPHON TECHNOLOGY & LANGUAGE INSTITUTE",
      logoUrl: "S",
      address: "វិថីសម្តេច សីហនុ, រាជធានីភ្នំពេញ, ប្រទេសកម្ពុជា",
      phone: "012 999 888 / 010 777 666",
      email: "info@sophon-institute.edu.kh",
      website: "www.sophon-institute.edu.kh"
    };
  });

  const [currentUser, setCurrentUser] = useState<UserAccount | null>(() => {
    const saved = localStorage.getItem("sophon_billing_user");
    return saved ? JSON.parse(saved) : null;
  });

  // Gating & authentication checking states
  const [authLoading, setAuthLoading] = useState(true);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);

  // Editing state variables
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [editingClassId, setEditingClassId] = useState<string | null>(null);

  // Custom class deletion and error states
  const [deletingClass, setDeletingClass] = useState<Class | null>(null);
  const [classDeleteErrorMsg, setClassDeleteErrorMsg] = useState<string | null>(null);


  // Realtime Cloud Synchronization Engine (isolated per logged-in Gmail)
  useEffect(() => {
    let unsubscribeClasses: (() => void) | null = null;
    let unsubscribeStudents: (() => void) | null = null;
    let unsubscribeInvoices: (() => void) | null = null;
    let unsubscribeProfile: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      try {
        if (firebaseUser) {
          const userId = firebaseUser.uid;
          
          // 1. Seed collections with starter template if empty
          await seedUserWorkspaceIfEmpty(userId);

          // 2. Parse Google user metadata to native Administrator schema
          const userInstance: UserAccount = {
            username: firebaseUser.email?.split("@")[0] || "user",
            fullName: firebaseUser.displayName || "Google Operator",
            email: firebaseUser.email || "",
            joinedDate: firebaseUser.metadata.creationTime 
              ? new Date(firebaseUser.metadata.creationTime).toISOString().split("T")[0] 
              : new Date().toISOString().split("T")[0],
            role: "Administrator"
          };
          setCurrentUser(userInstance);

          // 3. Setup real-time listeners for data directories
          const classesRef = collection(db, `users/${userId}/classes`);
          unsubscribeClasses = onSnapshot(classesRef, (snapshot) => {
            const list: Class[] = [];
            snapshot.forEach((doc) => {
              list.push(doc.data() as Class);
            });
            setClasses(list);
          }, (err) => {
            handleFirestoreError(err, OperationType.LIST, `users/${userId}/classes`);
          });

          const studentsRef = collection(db, `users/${userId}/students`);
          unsubscribeStudents = onSnapshot(studentsRef, (snapshot) => {
            const list: Student[] = [];
            snapshot.forEach((doc) => {
              list.push(doc.data() as Student);
            });
            setClasses((currClasses) => {
              // Provide trigger synchronization context in state
              return currClasses;
            });
            setStudents(list);
          }, (err) => {
            handleFirestoreError(err, OperationType.LIST, `users/${userId}/students`);
          });

          const invoicesRef = collection(db, `users/${userId}/invoices`);
          unsubscribeInvoices = onSnapshot(invoicesRef, (snapshot) => {
            const list: Invoice[] = [];
            snapshot.forEach((doc) => {
              list.push(doc.data() as Invoice);
            });
            // Sort by INV number decending
            list.sort((a, b) => b.id.localeCompare(a.id));
            setInvoices(list);
          }, (err) => {
            handleFirestoreError(err, OperationType.LIST, `users/${userId}/invoices`);
          });

          const profileDocRef = doc(db, `users/${userId}/profile`, "org");
          unsubscribeProfile = onSnapshot(profileDocRef, (docSnap) => {
            if (docSnap.exists()) {
              setOrgProfile(docSnap.data() as OrgProfile);
            }
          }, (err) => {
            handleFirestoreError(err, OperationType.GET, `users/${userId}/profile/org`);
          });

        } else {
          // Reset states when user is signed out
          setCurrentUser(null);
          setClasses([]);
          setStudents([]);
          setInvoices([]);
          
          // Fallback org profile representation
          const savedOrgProfile = localStorage.getItem("sophon_billing_org");
          if (savedOrgProfile) {
            setOrgProfile(JSON.parse(savedOrgProfile));
          } else {
            setOrgProfile({
              orgNameKh: "វិទ្យាស្ថានបច្ចេកវិទ្យា និងភាសា សោភ័ណ",
              orgNameEn: "SOPHON TECHNOLOGY & LANGUAGE INSTITUTE",
              logoUrl: "S",
              address: "វិថីសម្តេច សីហនុ, រាជធានីភ្នំពេញ, ប្រទេសកម្ពុជា",
              phone: "012 999 888 / 010 777 666",
              email: "info@sophon-institute.edu.kh",
              website: "www.sophon-institute.edu.kh"
            });
          }
        }
      } catch (err) {
        console.error("Auth initialization error:", err);
      } finally {
        setAuthLoading(false);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeClasses) unsubscribeClasses();
      if (unsubscribeStudents) unsubscribeStudents();
      if (unsubscribeInvoices) unsubscribeInvoices();
      if (unsubscribeProfile) unsubscribeProfile();
    };
  }, []);

  // Standard Local Sync routines for Guest user backward-compatibility
  const syncClasses = (updatedClasses: Class[]) => {
    setClasses(updatedClasses);
    localStorage.setItem(CLASSES_KEY, JSON.stringify(updatedClasses));
  };

  const syncStudents = (updatedStudents: Student[]) => {
    setStudents(updatedStudents);
    localStorage.setItem(STUDENTS_KEY, JSON.stringify(updatedStudents));
  };

  const syncInvoices = (updatedInvoices: Invoice[]) => {
    setInvoices(updatedInvoices);
    localStorage.setItem(INVOICES_KEY, JSON.stringify(updatedInvoices));
  };

  // Add a new Class
  const handleCreateClass = (classData: Omit<Class, "id">): Class => {
    const newClass: Class = {
      ...classData,
      id: `cls-${Date.now()}`,
    };
    if (auth.currentUser) {
      const path = `users/${auth.currentUser.uid}/classes`;
      setDoc(doc(db, path, newClass.id), newClass).catch((err) => {
        handleFirestoreError(err, OperationType.WRITE, `${path}/${newClass.id}`);
      });
    } else {
      const updated = [...classes, newClass];
      syncClasses(updated);
    }
    return newClass;
  };

  // Delete an entire Class
  const handleDeleteClass = (id: string): boolean => {
    // Check if class contains students
    const hasEnrollment = students.some((s) => s.classId === id);
    if (hasEnrollment) {
      setClassDeleteErrorMsg("មិនអាចលុបថ្នាក់នេះបានទេ ព្រោះមានសិស្សកំពុងសិក្សាក្នុងថ្នាក់នេះនៅឡើយ! (Cannot delete class with active students)");
      return false;
    }
    if (auth.currentUser) {
      const path = `users/${auth.currentUser.uid}/classes`;
      deleteDoc(doc(db, path, id)).catch((err) => {
        handleFirestoreError(err, OperationType.DELETE, `${path}/${id}`);
      });
    } else {
      const updated = classes.filter((c) => c.id !== id);
      syncClasses(updated);
    }
    return true;
  };

  // Add / Save compiled Receipt & Enroll Student
  const handleSaveInvoice = (invoiceData: Omit<Invoice, "id">, existingId?: string): Invoice => {
    let finalId = existingId;
    
    if (!finalId) {
      // 1. Generate new Invoice ID (e.g. INV-2026004)
      const yearCode = new Date().getFullYear();
      const invoiceSlug = `INV-${yearCode}${String(invoices.length + 1).padStart(3, "0")}`;
      
      // Check for collision ID and adjust
      finalId = invoiceSlug;
      let collisionIndex = 1;
      while (invoices.some((inv) => inv.id === finalId)) {
        finalId = `INV-${yearCode}${String(invoices.length + 1 + collisionIndex).padStart(3, "0")}`;
        collisionIndex++;
      }
    }

    // 2. Student Enrollment Lookup
    let lookupStudentId = invoiceData.studentId;
    const studentExists = students.some((s) => s.id === lookupStudentId);

    let studentToSave: Student | null = null;
    let studentToUpdate: Partial<Student> | null = null;

    if (!studentExists || lookupStudentId.startsWith("std-new-")) {
      // Create a brand new student
      const newId = `std-${Date.now()}`;
      lookupStudentId = newId;

      studentToSave = {
        id: newId,
        name: invoiceData.studentName,
        gender: invoiceData.gender,
        phone: invoiceData.phone,
        classId: invoiceData.classId,
        className: invoiceData.className,
        registeredDate: invoiceData.date,
      };
    } else {
      // Existing student: scan if they are changing to a new designated class
      studentToUpdate = {
        gender: invoiceData.gender, // Sync gender
        phone: invoiceData.phone,   // Sync phone in case updated
        classId: invoiceData.classId,
        className: invoiceData.className, // Update to new class table association
      };
    }

    // 3. Compile final Invoice entry
    const finalInvoice: Invoice = {
      ...invoiceData,
      id: finalId,
      studentId: lookupStudentId, // Link finalized student UID
    };

    if (auth.currentUser) {
      const userId = auth.currentUser.uid;
      const batch = writeBatch(db);

      // Save student roster records
      if (studentToSave) {
        batch.set(doc(db, `users/${userId}/students`, studentToSave.id), studentToSave);
      } else if (studentToUpdate) {
        batch.update(doc(db, `users/${userId}/students`, lookupStudentId), studentToUpdate);
      }

      // Save invoice receipt
      batch.set(doc(db, `users/${userId}/invoices`, finalId), finalInvoice);

      batch.commit().catch((err) => {
        handleFirestoreError(err, OperationType.WRITE, `users/${userId}/invoices/${finalId}`);
      });
    } else {
      let updatedStudentsList = [...students];
      if (studentToSave) {
        updatedStudentsList.push(studentToSave);
      } else {
        updatedStudentsList = students.map((std) => {
          if (std.id === lookupStudentId) {
            return {
              ...std,
              ...studentToUpdate
            };
          }
          return std;
        });
      }
      syncStudents(updatedStudentsList);

      let updatedInvoicesList;
      if (existingId) {
        updatedInvoicesList = invoices.map((inv) => inv.id === existingId ? finalInvoice : inv);
      } else {
        updatedInvoicesList = [finalInvoice, ...invoices];
      }
      syncInvoices(updatedInvoicesList);
    }

    return finalInvoice;
  };

  // Void/Delete Invoice Log
  const handleDeleteInvoice = async (id: string) => {
    if (auth.currentUser) {
      const path = `users/${auth.currentUser.uid}/invoices`;
      try {
        await deleteDoc(doc(db, path, id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `${path}/${id}`);
      }
    } else {
      const updated = invoices.filter((inv) => inv.id !== id);
      syncInvoices(updated);
    }
  };

  // Delete student from directory
  const handleDeleteStudent = async (id: string) => {
    if (auth.currentUser) {
      const path = `users/${auth.currentUser.uid}/students`;
      try {
        await deleteDoc(doc(db, path, id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `${path}/${id}`);
      }
    } else {
      const updated = students.filter((s) => s.id !== id);
      syncStudents(updated);
    }
  };

  // Swap Student's primary Class Table association
  const handleUpdateStudentClass = async (studentId: string, newClassId: string) => {
    const destinationClass = classes.find((c) => c.id === newClassId);
    if (!destinationClass) return;

    if (auth.currentUser) {
      const path = `users/${auth.currentUser.uid}/students`;
      try {
        await setDoc(doc(db, path, studentId), {
          classId: newClassId,
          className: destinationClass.name
        }, { merge: true });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `${path}/${studentId}`);
      }
    } else {
      const updated = students.map((std) => {
        if (std.id === studentId) {
          return {
            ...std,
            classId: newClassId,
            className: destinationClass.name,
          };
        }
        return std;
      });
      syncStudents(updated);
    }
  };

  // Update student personal details (Name, Gender, Phone)
  const handleUpdateStudent = async (studentId: string, updatedFields: { name: string; gender: Gender; phone: string }) => {
    if (auth.currentUser) {
      const userId = auth.currentUser.uid;
      const batch = writeBatch(db);

      // Update student
      batch.update(doc(db, `users/${userId}/students`, studentId), updatedFields);

      // Also update student's details in existing invoices to keep records clean and up-to-date
      invoices.forEach((inv) => {
        if (inv.studentId === studentId) {
          batch.update(doc(db, `users/${userId}/invoices`, inv.id), {
            studentName: updatedFields.name,
            gender: updatedFields.gender,
            phone: updatedFields.phone
          });
        }
      });

      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${userId}/students/${studentId}`);
      }
    } else {
      const updated = students.map((std) => {
        if (std.id === studentId) {
          return {
            ...std,
            ...updatedFields,
          };
        }
        return std;
      });
      syncStudents(updated);

      // Also update student's details in existing invoices to keep records clean and up-to-date
      const updatedInvoices = invoices.map((inv) => {
        if (inv.studentId === studentId) {
          return {
            ...inv,
            studentName: updatedFields.name,
            gender: updatedFields.gender,
            phone: updatedFields.phone,
          };
        }
        return inv;
      });
      syncInvoices(updatedInvoices);
    }
  };

  // Add individual student directly inside Class Tables view
  const handleAddStudentToClass = async (studentData: Omit<Student, "id" | "className" | "registeredDate">) => {
    const targetClass = classes.find((c) => c.id === studentData.classId);
    if (!targetClass) return;

    const today = new Date().toISOString().split("T")[0];
    const newStudent: Student = {
      ...studentData,
      id: `std-${Date.now()}`,
      className: targetClass.name,
      registeredDate: today,
    };

    if (auth.currentUser) {
      const path = `users/${auth.currentUser.uid}/students`;
      try {
        await setDoc(doc(db, path, newStudent.id), newStudent);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `${path}/${newStudent.id}`);
      }
    } else {
      const updated = [...students, newStudent];
      syncStudents(updated);
    }
  };

  const handleUpdateClass = async (classId: string, updatedFields: Omit<Class, "id">) => {
    // Edit class name or attributes
    if (auth.currentUser) {
      const userId = auth.currentUser.uid;
      const batch = writeBatch(db);

      // Update class
      const classPayload = { ...updatedFields, id: classId };
      batch.set(doc(db, `users/${userId}/classes`, classId), classPayload);

      // Also propagate class name change to existing students
      students.forEach((std) => {
        if (std.classId === classId) {
          batch.update(doc(db, `users/${userId}/students`, std.id), { className: updatedFields.name });
        }
      });

      // Also propagate class name change to existing invoices
      invoices.forEach((inv) => {
        if (inv.classId === classId) {
          batch.update(doc(db, `users/${userId}/invoices`, inv.id), { className: updatedFields.name });
        }
      });

      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${userId}/classes/${classId}`);
      }
    } else {
      const updatedClasses = classes.map((c) =>
        c.id === classId ? { ...c, ...updatedFields } : c
      );
      syncClasses(updatedClasses);

      // Also propagate class name change to existing students
      const updatedStudents = students.map((std) => 
        std.classId === classId ? { ...std, className: updatedFields.name } : std
      );
      syncStudents(updatedStudents);

      // Also propagate class name change to existing invoices
      const updatedInvoices = invoices.map((inv) =>
        inv.classId === classId ? { ...inv, className: updatedFields.name } : inv
      );
      syncInvoices(updatedInvoices);
    }
  };

  // Settings: add/edit classes layout
  const [classConfigName, setClassConfigName] = useState("");
  const [classConfigTeacher, setClassConfigTeacher] = useState("");
  const [classConfigSchedule, setClassConfigSchedule] = useState("");
  const [classConfigFee, setClassConfigFee] = useState(30);

  const handleConfigClassSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!classConfigName.trim()) return;

    const classPayload = {
      name: classConfigName.trim(),
      teacher: classConfigTeacher.trim() || "មិនទាន់កំណត់ (TBD)",
      schedule: classConfigSchedule.trim() || "ចន្ទ - សុក្រ",
      defaultFee: Number(classConfigFee) || 0,
    };

    if (editingClassId) {
      handleUpdateClass(editingClassId, classPayload);
      setEditingClassId(null);
    } else {
      // Allocate new Class
      handleCreateClass(classPayload);
    }

    setClassConfigName("");
    setClassConfigTeacher("");
    setClassConfigSchedule("");
    setClassConfigFee(30);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-3 border-teal-550/20 border-t-teal-400 rounded-full animate-spin mx-auto"></div>
          <p className="text-slate-400 text-xs font-sans animate-pulse font-medium">កំពុងផ្ទៀងផ្ទាត់គណនី (Verifying Account...)</p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 font-sans relative overflow-hidden">
        {/* Subtle background glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-teal-500/10 rounded-full blur-[120px] pointer-events-none" />
        
        <div className="w-full max-w-md bg-slate-900 border border-slate-800/80 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 relative z-10">
          <div className="text-center space-y-3">
            {/* Institution Brand Symbol */}
            <div className="mx-auto w-16 h-16 bg-gradient-to-br from-teal-500 to-emerald-600 rounded-2xl flex items-center justify-center text-white font-extrabold text-xl shadow-lg border border-slate-750 overflow-hidden">
              {orgProfile.logoUrl && (orgProfile.logoUrl.startsWith("data:") || orgProfile.logoUrl.startsWith("http")) ? (
                <img src={orgProfile.logoUrl} alt="Logo" className="w-full h-full object-cover" />
              ) : (
                <span className="text-white text-base font-black uppercase">{orgProfile.logoUrl || "S"}</span>
              )}
            </div>
            
            <div className="space-y-1 pt-1">
              <h2 className="text-sm font-extrabold text-white tracking-tight leading-snug">
                {language === "kh" ? orgProfile.orgNameKh : orgProfile.orgNameEn}
              </h2>
              <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider font-mono">
                {language === "kh" ? orgProfile.orgNameEn : orgProfile.orgNameKh}
              </p>
            </div>
            
            <div className="pt-1.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-teal-500/10 text-teal-400 font-bold uppercase tracking-wider text-[9px] rounded-full border border-teal-500/20">
                🔒 {language === "kh" ? "ប្រព័ន្ធគ្រប់គ្រងការបង់ប្រាក់" : "Billing Management System"}
              </span>
            </div>
          </div>

          <div className="space-y-4">
            <div className="text-center bg-slate-950/45 border border-slate-850 p-4 sm:p-5 rounded-2xl space-y-2">
              <p className="text-xs font-bold text-slate-100">
                {language === "kh" 
                  ? "តម្រូវឱ្យចូលគណនីមុនពេលប្រើប្រាស់" 
                  : "Google Account Login Required"}
              </p>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                {language === "kh"
                  ? "សូមចូលប្រព័ន្ធដោយប្រើប្រាស់គណនី Google Gmail របស់អ្នក ដើម្បីគ្រប់គ្រងថ្នាក់រៀន ព័ត៌មានសិស្ស និងវិកយបត្រសិក្សានានា។"
                  : "Please sign in with your Google Gmail credentials to load your customized classrooms, student directories, and billing invoices."}
              </p>
            </div>

            {/* Error display if sign in fails */}
            {loginError && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-400 text-[11px] font-semibold leading-relaxed animate-in shake">
                ⚠️ {loginError}
              </div>
            )}

            {/* Login button */}
            <button
              onClick={async () => {
                setLoginError(null);
                setLoginLoading(true);
                try {
                  const user = await loginWithGoogle();
                  if (user) {
                    console.log("Successfully logged in Google Operator:", user.email);
                  }
                } catch (err: any) {
                  let errMessage = err?.message || String(err);
                  if (errMessage.includes("popup-closed-by-user") || errMessage.includes("cancelled-by-user")) {
                    errMessage = language === "kh" 
                      ? "ផ្ទាំងចូលរួមត្រូវបានបិទមុនពេលបញ្ចប់។ សូមព្យាយាមម្តងទៀត!"
                      : "The sign-in process was incomplete or closed. Please try again!";
                  }
                  setLoginError(errMessage);
                } finally {
                  setLoginLoading(false);
                }
              }}
              disabled={loginLoading}
              className="w-full bg-white hover:bg-slate-50 text-slate-800 font-bold py-3.5 px-4 rounded-2xl text-xs shadow-md transition-all flex items-center justify-center gap-3 cursor-pointer disabled:opacity-50"
            >
              {loginLoading ? (
                <div className="w-5 h-5 border-2 border-slate-800 border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05" />
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335" fillRule="evenodd" clipRule="evenodd" />
                  </svg>
                  <span className="font-semibold tracking-wide">
                    {language === "kh" ? "ចូលគណនីជាមួយ Google Gmail" : "Sign In with Google Gmail"}
                  </span>
                </>
              )}
            </button>
          </div>

          <div className="flex justify-between items-center text-[10px] text-slate-500 pt-3 border-t border-slate-800 leading-relaxed font-semibold">
            <span>{language === "kh" ? "សោភ័ណ សារពើពន្ធ" : "Sophon Billing Unit"}</span>
            <div className="flex gap-2">
              <button 
                onClick={() => {
                  toggleLanguage("kh");
                }} 
                className={`cursor-pointer ${language === "kh" ? "text-teal-400 font-bold" : "hover:text-slate-400"}`}
              >
                ខ្មែរ
              </button>
              <span>|</span>
              <button 
                type="button"
                onClick={() => {
                  toggleLanguage("en");
                }} 
                className={`cursor-pointer ${language === "en" ? "text-teal-400 font-bold" : "hover:text-slate-400"}`}
              >
                EN
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row font-sans selection:bg-teal-500 selection:text-white">
      {/* MOBILE BACKDROP LAYER (HIDDEN IN PRINT MODE) */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-40 md:hidden no-print"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* LEFT SIDEBAR (STICKY ON DESKTOP, OFF-CANVAS ON MOBILE, HIDDEN IN PRINT MODE) */}
      <aside
        className={`w-72 md:w-80 bg-slate-900 text-slate-200 shrink-0 flex flex-col z-40 no-print
          fixed top-0 bottom-0 left-0 transform transition-transform duration-200 ease-in-out md:sticky md:h-screen md:translate-x-0
          ${isMobileMenuOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}`}
      >
        <div className="flex flex-col h-full overflow-y-auto scrollbar-none">
          {/* SIDEBAR HEADER / BRANDING */}
          <div className="p-6 border-b border-slate-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl shrink-0 flex items-center justify-center text-white font-extrabold text-sm shadow-sm bg-gradient-to-br from-teal-500 to-emerald-600 overflow-hidden border border-slate-800">
                  {orgProfile.logoUrl.startsWith("data:") || orgProfile.logoUrl.startsWith("http") ? (
                    <img src={orgProfile.logoUrl} alt="Logo" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-sm font-black uppercase">{orgProfile.logoUrl || "S"}</span>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center">
                    <h1 className="text-[12px] font-bold text-white tracking-tight leading-tight truncate w-40" title={language === "kh" ? orgProfile.orgNameKh : orgProfile.orgNameEn}>
                      {language === "kh" ? orgProfile.orgNameKh : orgProfile.orgNameEn}
                    </h1>
                  </div>
                  <p className="text-[8px] text-slate-450 font-bold tracking-wider font-sans mt-0.5 uppercase truncate w-40">
                    {t.appSubName}
                  </p>
                </div>
              </div>
              
              {/* Close Button on Mobile View */}
              <button
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl md:hidden cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            
            <div className="mt-4 flex items-center justify-between gap-4">
              <span className="text-[9px] bg-teal-500/10 text-teal-400 px-2 py-0.5 rounded-md font-bold uppercase tracking-wider font-sans shrink-0">
                {language === "kh" ? "ភ្នាក់ងារផ្លូវការ" : "OFFICIAL PORTAL"}
              </span>
              <div className="flex bg-slate-950 p-0.5 rounded-lg border border-slate-800">
                <button
                  onClick={() => toggleLanguage("kh")}
                  className={`px-2.5 py-0.5 rounded-md text-[9px] font-bold transition-all cursor-pointer ${
                    language === "kh"
                      ? "bg-teal-500 text-white shadow-xs"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  ខ្មែរ
                </button>
                <button
                  onClick={() => toggleLanguage("en")}
                  className={`px-2.5 py-0.5 rounded-md text-[9px] font-bold transition-all cursor-pointer ${
                    language === "en"
                      ? "bg-teal-500 text-white shadow-xs"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  EN
                </button>
              </div>
            </div>
          </div>

          {/* SIDEBAR NAVIGATION ITEMS */}
          <div className="flex-1 px-4 py-6 space-y-1.5 font-sans">
            <p className="px-3 pb-2 text-[10px] font-bold text-slate-500 uppercase tracking-wider font-sans">
              {t.mainMenu}
            </p>

            {/* Dashboard Link */}
            <button
              onClick={() => {
                setActiveTab("dashboard");
                setSelectedInvoice(null);
                setIsMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl text-xs font-semibold cursor-pointer transition-all border-l-3 ${
                activeTab === "dashboard" && !selectedInvoice
                  ? "bg-teal-500/10 text-teal-400 border-teal-500 font-bold"
                  : "hover:bg-slate-800/60 text-slate-400 hover:text-slate-200 border-transparent"
              }`}
            >
              <LayoutDashboard size={16} /> <span>{t.dashboard}</span>
            </button>

            {/* Invoice Builder Link */}
            <button
              onClick={() => {
                setActiveTab("invoice-builder");
                setSelectedInvoice(null);
                setIsMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl text-xs font-semibold cursor-pointer transition-all border-l-3 ${
                activeTab === "invoice-builder" && !selectedInvoice
                  ? "bg-teal-500/10 text-teal-400 border-teal-500 font-bold"
                  : "hover:bg-slate-800/60 text-slate-400 hover:text-slate-200 border-transparent"
              }`}
            >
              <Receipt size={16} /> <span>{t.newInvoice}</span>
            </button>

            {/* Class Rosters Link */}
            <button
              onClick={() => {
                setActiveTab("class-tables");
                setSelectedInvoice(null);
                setIsMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl text-xs font-semibold cursor-pointer transition-all border-l-3 ${
                activeTab === "class-tables" && !selectedInvoice
                  ? "bg-teal-500/10 text-teal-400 border-teal-500 font-bold"
                  : "hover:bg-slate-800/60 text-slate-400 hover:text-slate-200 border-transparent"
              }`}
            >
              <GraduationCap size={17} /> <span>{t.classTables}</span>
            </button>

            {/* Invoices Logs Register Tracker Link */}
            <button
              onClick={() => {
                setActiveTab("invoice-list");
                setSelectedInvoice(null);
                setIsMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl text-xs font-semibold cursor-pointer transition-all border-l-3 ${
                activeTab === "invoice-list" && !selectedInvoice
                  ? "bg-teal-500/10 text-teal-400 border-teal-500 font-bold"
                  : "hover:bg-slate-800/60 text-slate-400 hover:text-slate-200 border-transparent"
              }`}
            >
              <ClipboardList size={16} /> <span>{t.invoiceLog}</span>
            </button>

            {/* Settings Section Link */}
            <button
              onClick={() => {
                setActiveTab("class-manager");
                setSelectedInvoice(null);
                setIsMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl text-xs font-semibold cursor-pointer transition-all border-l-3 ${
                activeTab === "class-manager" && !selectedInvoice
                  ? "bg-teal-500/10 text-teal-400 border-teal-500 font-bold"
                  : "hover:bg-slate-800/60 text-slate-400 hover:text-slate-200 border-transparent"
              }`}
            >
              <Settings size={16} /> <span>{t.configureClass}</span>
            </button>

            {/* Custom Account & Institution Setting tab */}
            <button
              onClick={() => {
                setActiveTab("account-settings");
                setSelectedInvoice(null);
                setIsMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl text-xs font-semibold cursor-pointer transition-all border-l-3 ${
                activeTab === "account-settings" && !selectedInvoice
                  ? "bg-teal-500/10 text-teal-400 border-teal-500 font-bold"
                  : "hover:bg-slate-800/60 text-slate-400 hover:text-slate-200 border-transparent"
              }`}
            >
              <Building size={16} /> <span>{t.accountOrg}</span>
            </button>
          </div>

          {/* QUICK BILINGUAL STATS INSIDE DESKTOP SIDEBAR */}
          <div className="p-4 mx-4 mb-4 bg-slate-950/40 rounded-2xl border border-slate-800/40 space-y-3">
            <div>
              <p className="text-slate-500 font-semibold text-[10px] uppercase tracking-wider font-sans">{t.totalCollected}</p>
              <p className="font-bold text-teal-400 font-mono text-base tracking-tight mt-0.5">
                ${invoices.reduce((sum, i) => sum + i.paidAmount, 0).toLocaleString(undefined, { minimumFractionDigits: 1 })}
              </p>
            </div>
            <div className="border-t border-slate-800 pt-3">
              <p className="text-slate-500 font-semibold text-[10px] uppercase tracking-wider font-sans">{t.activeRosters}</p>
              <p className="font-bold text-slate-200 text-sm mt-0.5 font-sans">
                {students.length} {language === "kh" ? "នាក់" : "students"}
              </p>
            </div>
          </div>
          
          {/* SIDEBAR FOOTER */}
          <div className="px-6 py-4 border-t border-slate-800 text-[10px] text-slate-500 font-medium font-sans">
            <p>{language === "kh" ? "រក្សាសិទ្ធិគ្រប់យ៉ាង" : "All Rights Reserved"} © {new Date().getFullYear()}</p>
            <p className="text-slate-600 mt-0.5 text-[9px] uppercase">{orgProfile.orgNameEn}</p>
          </div>
        </div>
      </aside>

      {/* RIGHT CONTENT WORKSPACE */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-150 py-3 px-4 sticky top-0 z-30 shadow-xs flex items-center justify-between md:hidden no-print">
          <div className="flex items-center space-x-3 min-w-0">
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="p-2 -ml-1 text-slate-500 hover:text-slate-900 duration-150 cursor-pointer hover:bg-slate-100 rounded-xl shrink-0"
              id="mobile-nav-toggle"
              aria-label="Toggle Navigation Sidebar"
            >
              <Menu size={20} />
            </button>
            <div className="flex items-center space-x-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl shrink-0 flex items-center justify-center text-white font-extrabold text-xs shadow-xs bg-gradient-to-br from-teal-500 to-emerald-600 overflow-hidden border border-slate-105">
                {orgProfile.logoUrl.startsWith("data:") || orgProfile.logoUrl.startsWith("http") ? (
                  <img src={orgProfile.logoUrl} alt="Logo" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-[10px] font-black uppercase text-white">{orgProfile.logoUrl || "S"}</span>
                )}
              </div>
              <div className="min-w-0">
                <h1 className="text-xs font-bold text-slate-900 tracking-tight leading-tight truncate max-w-[155px]" title={language === "kh" ? orgProfile.orgNameKh : orgProfile.orgNameEn}>
                  {language === "kh" ? orgProfile.orgNameKh : orgProfile.orgNameEn}
                </h1>
                <p className="text-[8px] text-slate-400 font-bold uppercase truncate max-w-[155px]">{t.appSubName}</p>
              </div>
            </div>
          </div>
          
          <button
            onClick={() => toggleLanguage(language === "kh" ? "en" : "kh")}
            className="text-[10.5px] font-bold bg-teal-50 hover:bg-teal-100 text-teal-700 border border-teal-200 px-3 py-1 rounded-xl transition-all cursor-pointer shadow-xs shrink-0"
          >
            {language === "kh" ? "English" : "ភាសាខ្មែរ"}
          </button>
        </header>

        {/* PRIMARY CONTROLLER GRID FOR CORE ROUTER INJECTOR */}
        <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
          
          {/* IF PREVIEWING AN INDIVIDUAL INVOICE, DIRECTLY OVERLAY THIS AND DISPLAY ENHANCED RECEIPT COMPONENT */}
          {selectedInvoice ? (
            <InvoiceList
              language={language}
              invoices={invoices}
              onDeleteInvoice={handleDeleteInvoice}
              selectedInvoiceForPreview={selectedInvoice}
              onSelectInvoiceForPreview={setSelectedInvoice}
              orgProfile={orgProfile}
            />
          ) : (
            /* STANDARD TAB SWITCHERS */
            <>
              {activeTab === "dashboard" && (
                <Dashboard
                  language={language}
                  classes={classes}
                  students={students}
                  invoices={invoices}
                  onSelectInvoice={(inv) => {
                    setSelectedInvoice(inv);
                  }}
                />
              )}

              {activeTab === "invoice-builder" && (
                <InvoiceBuilder
                  language={language}
                  classes={classes}
                  students={students}
                  onSaveInvoice={handleSaveInvoice}
                  onCreateClass={handleCreateClass}
                  onSelectInvoiceForPreview={(inv) => {
                    setSelectedInvoice(inv);
                  }}
                  editingInvoice={editingInvoice}
                  onCancelEdit={() => {
                    setEditingInvoice(null);
                    setActiveTab("invoice-list");
                  }}
                />
              )}

              {activeTab === "class-tables" && (
                <ClassTables
                  language={language}
                  classes={classes}
                  students={students}
                  invoices={invoices}
                  onDeleteStudent={handleDeleteStudent}
                  onUpdateStudentClass={handleUpdateStudentClass}
                  onAddStudentToClass={handleAddStudentToClass}
                  onSelectInvoiceForPreview={(inv) => {
                    setSelectedInvoice(inv);
                  }}
                  onUpdateClass={handleUpdateClass}
                  onUpdateStudent={handleUpdateStudent}
                  orgProfile={orgProfile}
                  onDeleteClass={handleDeleteClass}
                />
              )}

              {activeTab === "invoice-list" && (
                <InvoiceList
                  language={language}
                  invoices={invoices}
                  onDeleteInvoice={handleDeleteInvoice}
                  selectedInvoiceForPreview={null}
                  onSelectInvoiceForPreview={setSelectedInvoice}
                  onEditInvoice={(inv) => {
                    setEditingInvoice(inv);
                    setActiveTab("invoice-builder");
                  }}
                  orgProfile={orgProfile}
                />
              )}

              {activeTab === "class-manager" && (
                <div className="space-y-6 no-print">
                  {/* CLASS MANAGER PANEL */}
                  <div className="bg-white rounded-3xl border border-slate-100 p-6 shadow-xs max-w-3xl mx-auto space-y-6">
                    <div>
                      <h3 className="text-lg font-bold text-indigo-950">គ្រប់គ្រងថ្នាក់រៀន (Configure Classroom Entities)</h3>
                      <p className="text-xs text-slate-400">បន្ថែម ឬកែសម្រួលគំរូនៃថ្នាក់សកម្មសម្រាប់វិកយបត្រសិក្សា</p>
                    </div>

                    {/* Add Class Form */}
                    <form onSubmit={handleConfigClassSubmit} className="bg-slate-50/50 p-5 rounded-2xl border border-dashed border-slate-200 mt-4 space-y-4">
                      <h4 className={`text-xs font-bold uppercase tracking-wider mb-2 flex items-center gap-1.5 ${editingClassId ? "text-amber-600" : "text-slate-700"}`}>
                        {editingClassId ? <Pencil size={14} /> : <Plus size={14} />} {editingClassId ? "កែសម្រួលគំរូថ្នាក់សិក្សា (Edit Class Setting)" : "បង្កើតថ្នាក់សិក្សាថ្មី (Add Class Setting)"}
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-slate-500 mb-1">ឈ្មោះថ្នាក់ (e.g. TOEFL Batch 2)</label>
                          <input
                            type="text"
                            required
                            value={classConfigName}
                            onChange={(e) => setClassConfigName(e.target.value)}
                            placeholder="ឧ. ថ្នាក់មូលដ្ឋានភាសាចិន វគ្គ១"
                            className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:ring-1 focus:ring-teal-500 outline-hidden font-medium text-slate-800"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-500 mb-1 font-sans">គ្រូបង្រៀន (Teacher Name)</label>
                          <input
                            type="text"
                            required
                            value={classConfigTeacher}
                            onChange={(e) => setClassConfigTeacher(e.target.value)}
                            placeholder="ឧ. លោកគ្រូ អ៊ុំ សុវណ្ណ"
                            className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:ring-1 focus:ring-teal-500 outline-hidden font-medium text-slate-800"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-slate-500 mb-1">ម៉ោងសិក្សា & ថ្ងៃ (Schedule)</label>
                          <input
                            type="text"
                            required
                            value={classConfigSchedule}
                            onChange={(e) => setClassConfigSchedule(e.target.value)}
                            placeholder="ឧ. សៅរ៍ - អាទិត្យ (1:00 - 3:00 PM)"
                            className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:ring-1 focus:ring-teal-500 outline-hidden font-medium text-slate-800"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-500 mb-1">ថ្លៃសិក្សាប្រចាំខែ ($ Tuition Fee)</label>
                          <input
                            type="number"
                            required
                            value={classConfigFee}
                            onChange={(e) => setClassConfigFee(Math.max(0, Number(e.target.value)))}
                            className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:ring-1 focus:ring-teal-500 outline-hidden font-mono text-slate-800"
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="submit"
                          className={`${editingClassId ? "bg-amber-600 hover:bg-amber-700" : "bg-indigo-900 hover:bg-indigo-950"} text-white rounded-xl py-2 px-5 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer`}
                        >
                          {editingClassId ? <Pencil size={14} /> : <Plus size={14} />} {editingClassId ? "រក្សាទុកការកែប្រែ (Save Changes)" : "បន្ថែមថ្នាក់រៀន"}
                        </button>
                        {editingClassId && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingClassId(null);
                              setClassConfigName("");
                              setClassConfigTeacher("");
                              setClassConfigSchedule("");
                              setClassConfigFee(30);
                            }}
                            className="bg-slate-205 hover:bg-slate-300 text-slate-700 rounded-xl py-2 px-4 text-xs font-semibold flex items-center justify-center transition-all cursor-pointer"
                          >
                            បោះបង់ (Cancel)
                          </button>
                        )}
                      </div>
                    </form>

                    {/* List of Defined Classes with Deletion */}
                    <div className="space-y-3">
                      <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">បញ្ជីថ្នាក់រៀនបច្ចុប្បន្ន ({classes.length})</h4>
                      <div className="divide-y divide-slate-100">
                        {classes.map((cls) => {
                          const studentCount = students.filter((s) => s.classId === cls.id).length;
                          return (
                            <div key={cls.id} className="flex items-center justify-between py-3">
                              <div className="space-y-0.5">
                                <p className="text-sm font-bold text-slate-800">{cls.name}</p>
                                <div className="flex gap-4 text-xs text-slate-400">
                                  <span>👩‍🏫 គ្រូ៖ <strong className="text-slate-600 font-medium">{cls.teacher}</strong></span>
                                  <span>📅 ម៉ោង៖ <strong className="text-slate-605 font-medium">{cls.schedule}</strong></span>
                                  <span>💵 តម្លៃ៖ <strong className="text-teal-600 font-bold font-mono">${cls.defaultFee}</strong></span>
                                </div>
                              </div>
                              <div className="flex items-center space-x-2">
                                <span className="text-xs bg-slate-100 px-2.5 py-1 rounded-sm text-slate-500 font-semibold font-mono">
                                  {studentCount} សិស្ស
                                </span>
                                <button
                                  onClick={() => {
                                    setEditingClassId(cls.id);
                                    setClassConfigName(cls.name);
                                    setClassConfigTeacher(cls.teacher);
                                    setClassConfigSchedule(cls.schedule);
                                    setClassConfigFee(cls.defaultFee);
                                    window.scrollTo({ top: 0, behavior: "smooth" });
                                  }}
                                  className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all cursor-pointer"
                                  title="កែសម្រួលថ្នាក់"
                                >
                                  <Pencil size={14} />
                                </button>
                                <button
                                  onClick={() => {
                                    setDeletingClass(cls);
                                  }}
                                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all cursor-pointer"
                                  title="លុបថ្នាក់សិក្សា"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "account-settings" && (
                <AccountSettings
                  language={language}
                  currentOrg={orgProfile}
                  currentUser={currentUser}
                  onUpdateOrg={async (newOrg) => {
                    if (auth.currentUser) {
                      const profilePath = `users/${auth.currentUser.uid}/profile`;
                      try {
                        await setDoc(doc(db, profilePath, "org"), newOrg);
                      } catch (err) {
                        handleFirestoreError(err, OperationType.WRITE, `${profilePath}/org`);
                      }
                    } else {
                      setOrgProfile(newOrg);
                      localStorage.setItem("sophon_billing_org", JSON.stringify(newOrg));
                    }
                  }}
                  onUpdateUser={(newUser) => {
                    setCurrentUser(newUser);
                    if (newUser) {
                      localStorage.setItem("sophon_billing_user", JSON.stringify(newUser));
                    } else {
                      localStorage.removeItem("sophon_billing_user");
                    }
                  }}
                  onResetToDefaults={async () => {
                    const defaultOrg = {
                      orgNameKh: "វិទ្យាស្ថានបច្ចេកវិទ្យា និងភាសា សោភ័ណ",
                      orgNameEn: "SOPHON TECHNOLOGY & LANGUAGE INSTITUTE",
                      logoUrl: "S",
                      address: "វិថីសម្តេច សីហនុ, រាជធានីភ្នំពេញ, ប្រទេសកម្ពុជា",
                      phone: "012 999 888 / 010 777 666",
                      email: "info@sophon-institute.edu.kh",
                      website: "www.sophon-institute.edu.kh"
                    };
                    if (auth.currentUser) {
                      const profilePath = `users/${auth.currentUser.uid}/profile`;
                      try {
                        await setDoc(doc(db, profilePath, "org"), defaultOrg);
                      } catch (err) {
                        handleFirestoreError(err, OperationType.WRITE, `${profilePath}/org`);
                      }
                    } else {
                      setOrgProfile(defaultOrg);
                      localStorage.setItem("sophon_billing_org", JSON.stringify(defaultOrg));
                    }
                  }}
                />
              )}
            </>
          )}
        </main>

        {/* SHARED SYSTEM FOOTER (HIDDEN IN PRINT MODE) */}
        <footer className="py-8 bg-slate-100 px-6 text-center text-slate-400 border-t border-slate-200/50 text-xs no-print font-sans">
          <p className="font-semibold text-slate-500 leading-relaxed">
            រក្សាសិទ្ធិគ្រប់យ៉ាង © {new Date().getFullYear()} {orgProfile.orgNameKh}
          </p>
          <p className="text-[10px] text-slate-450 mt-1 font-mono uppercase">
            {orgProfile.orgNameEn} BILLING MANAGEMENT SYSTEM
          </p>
        </footer>

        {/* DELETE CLASS CONFIRMATION MODAL */}
        {deletingClass && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in no-print">
            <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-slate-100 overflow-hidden transform transition-all animate-in zoom-in-95 font-sans">
              <div className="bg-gradient-to-r from-rose-600 to-red-650 p-5 text-white flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold">លុបថ្នាក់សិក្សា (Delete Class)</h3>
                  <p className="text-rose-100 text-[10px] mt-0.5">ថ្នាក់៖ {deletingClass.name}</p>
                </div>
                <button 
                  type="button"
                  onClick={() => setDeletingClass(null)} 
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
                      គ្រូបង្រៀន៖ <strong>{deletingClass.teacher}</strong><br />
                      ម៉ោងសិក្សា៖ <strong>{deletingClass.schedule}</strong><br />
                      តម្លៃរៀន៖ <strong className="text-teal-600 font-bold">${deletingClass.defaultFee}</strong>
                    </p>
                  </div>
                </div>

                <div className="p-3 bg-amber-50 rounded-xl border border-amber-100 text-[11px] text-amber-800 leading-relaxed">
                  ⚠️ <strong>បញ្ជាក់៖</strong> ប្រព័ន្ធការពារនឹងមិនអនុញ្ញាតឱ្យលុបថ្នាក់រៀនណាដែលមានចំនួនសិស្សសកម្ម (ធ្លាប់ចុះឈ្មោះ) នោះទេ។ លុះត្រាតែអ្នកផ្ទេរពួកគេទៅថ្នាក់ផ្សេងអស់សិន។
                </div>

                <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setDeletingClass(null)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold rounded-lg transition-all cursor-pointer"
                  >
                    បោះបង់ (Cancel)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleDeleteClass(deletingClass.id);
                      setDeletingClass(null);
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

        {/* CLASS DELETION ERROR STATE WARNING MODAL */}
        {classDeleteErrorMsg && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in no-print">
            <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-slate-100 overflow-hidden transform transition-all animate-in zoom-in-95 font-sans">
              <div className="bg-gradient-to-r from-amber-500 to-amber-600 p-5 text-white flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold">ព័ត៌មានប្រព័ន្ធ (System Warning Alert)</h3>
                </div>
                <button 
                  type="button"
                  onClick={() => setClassDeleteErrorMsg(null)} 
                  className="text-white hover:text-amber-100 font-bold text-xs cursor-pointer p-1"
                >
                  យល់ព្រម (OK)
                </button>
              </div>

              <div className="p-5 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="p-3 bg-amber-50 text-amber-600 rounded-full shrink-0">
                    <ShieldX size={24} />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-800 text-xs">មិនអាចអនុវត្តការលុបបានទេ (Action Blocked)</h4>
                    <p className="text-[11px] text-slate-500 mt-2 leading-relaxed font-semibold">
                      {classDeleteErrorMsg}
                    </p>
                  </div>
                </div>

                <div className="flex justify-end pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setClassDeleteErrorMsg(null)}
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
    </div>
  );
}
