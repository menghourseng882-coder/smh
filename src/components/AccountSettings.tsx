import React, { useState, useRef } from "react";
import { OrgProfile, UserAccount } from "../types";
import { translations } from "../translations";
import { loginWithGoogle, logoutUser } from "../firebase";
import { 
  User, 
  Building, 
  Upload, 
  Image as ImageIcon, 
  Globe, 
  Mail, 
  Phone, 
  MapPin, 
  Lock, 
  LogOut, 
  Check, 
  Sparkles, 
  RefreshCw, 
  Eye, 
  EyeOff, 
  Trash2,
  LockKeyhole
} from "lucide-react";

interface AccountSettingsProps {
  language?: "kh" | "en";
  currentOrg: OrgProfile;
  currentUser: UserAccount | null;
  onUpdateOrg: (newOrg: OrgProfile) => void;
  onUpdateUser: (newUser: UserAccount | null) => void;
  onResetToDefaults: () => void;
}

// Pre-defined SVG Logo Presets (clean base64 / inline SVGs or custom CSS circles)
const PRESET_LOGOS = [
  {
    id: "preset-academy",
    name: "ខែលអប់រំ (Academy Shield)",
    color: "bg-teal-650",
    text: "S",
    textColor: "text-white",
    description: "Elegant green/blue circular logo with monogram",
    // Base64 or elegant gradient circle + char representation
  },
  {
    id: "preset-tech",
    name: "បច្ចេកវិទ្យា (Cyber Tech)",
    color: "bg-slate-900",
    text: "⚛",
    textColor: "text-teal-400",
    description: "Modern minimalist dark tech logo with atomic icon",
  },
  {
    id: "preset-star",
    name: "ផ្កាយមាស (Gold Star)",
    color: "bg-amber-500",
    text: "★",
    textColor: "text-white",
    description: "Golden star creative team badge",
  },
  {
    id: "preset-book",
    name: "សៀវភៅចំណេះដឹង (Classic Book)",
    color: "bg-indigo-900",
    text: "📖",
    textColor: "text-indigo-100",
    description: "Traditional book training center emblem",
  }
];

export default function AccountSettings({
  language = "kh",
  currentOrg,
  currentUser,
  onUpdateOrg,
  onUpdateUser,
  onResetToDefaults,
}: AccountSettingsProps) {
  const t = translations[language];
  // Navigation internal tab
  const [activeSubTab, setActiveSubTab] = useState<"institution" | "account">("institution");

  // Authentication Fields (Local Registry and Session)
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authSuccess, setAuthSuccess] = useState("");

  // Organisation Profile Editing Fields
  const [orgNameKh, setOrgNameKh] = useState(currentOrg.orgNameKh);
  const [orgNameEn, setOrgNameEn] = useState(currentOrg.orgNameEn);
  const [logoUrl, setLogoUrl] = useState(currentOrg.logoUrl);
  const [address, setAddress] = useState(currentOrg.address);
  const [phone, setPhone] = useState(currentOrg.phone);
  const [emailOrg, setEmailOrg] = useState(currentOrg.email);
  const [website, setWebsite] = useState(currentOrg.website || "");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  // Apply quick changes
  const [orgSuccessMsg, setOrgSuccessMsg] = useState("");

  // Handle Logo File uploads
  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    // Ensure it is an image
    if (!file.type.startsWith("image/")) {
      alert(language === "kh" ? "សូមជ្រើសរើសតែឯកសាររូបភាពប៉ុណ្ណោះ!" : "Please select an image file only!");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setLogoUrl(event.target.result as string);
      }
    };
    reader.readAsDataURL(file);
  };

  // Drag and drop logo
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setLogoUrl(event.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Submit profile settings
  const handleSaveOrgProfile = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!orgNameKh.trim() || !orgNameEn.trim()) {
      alert(language === "kh" ? "សូមបំពេញឈ្មោះស្ថាប័នឱ្យបានពេញលេញ!" : "Please fill in all institution profile fields!");
      return;
    }

    const updated: OrgProfile = {
      orgNameKh: orgNameKh.trim(),
      orgNameEn: orgNameEn.trim(),
      logoUrl: logoUrl,
      address: address.trim(),
      phone: phone.trim(),
      email: emailOrg.trim(),
      website: website.trim() || undefined,
    };

    onUpdateOrg(updated);
    setOrgSuccessMsg(language === "kh" ? "រក្សាទុកព័ត៌មានស្ថាប័នដោយជោគជ័យ!" : "Organization profile saved successfully!");
    setTimeout(() => setOrgSuccessMsg(""), 3500);
  };

  // Setup random logo presets
  const handleApplyPreset = (preset: typeof PRESET_LOGOS[number]) => {
    // Generate inline SVG based on character, background, colors, shadow representation
    const textChar = preset.text;
    const bgClass = preset.color;
    const txtColor = preset.textColor;

    // Build SVG canvas representation for crisp load
    const svgCode = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60" viewBox="0 0 60 60"><rect width="60" height="60" rx="16" fill="${preset.id === "preset-academy" ? "%230d9488" : preset.id === "preset-tech" ? "%230f172a" : preset.id === "preset-star" ? "%23f59e0b" : "%23312e81"}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" font-weight="900" font-size="28" fill="${preset.id === "preset-tech" ? "%232dd4bf" : "%23ffffff"}" font-family="system-ui">${textChar}</text></svg>`;
    
    setLogoUrl(svgCode);
  };

  // Reset entire org info to defaults
  const handleTriggerDefaults = () => {
    if (window.confirm(language === "kh" ? "តើអ្នកចង់កំណត់ព័ត៌មានស្ថាប័នទៅជាលំនាំដើមវិញមែនទេ?" : "Are you sure you want to restore the defaults?")) {
      onResetToDefaults();
      // Reload states
      setTimeout(() => {
        setOrgNameKh("វិទ្យាស្ថានបច្ចេកវិទ្យា និងភាសា សោភ័ណ");
        setOrgNameEn("SOPHON TECHNOLOGY & LANGUAGE INSTITUTE");
        setLogoUrl("S"); // default signifier
        setAddress("វិថីសម្តេច សីហនុ, រាជធានីភ្នំពេញ, ប្រទេសកម្ពុជា");
        setPhone("012 999 888 / 010 777 666");
        setEmailOrg("info@sophon-institute.edu.kh");
        setWebsite("www.sophon-institute.edu.kh");
      }, 100);
    }
  };

  // Authenticate System Local Database
  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthSuccess("");

    if (!username.trim() || !password.trim()) {
      setAuthError(language === "kh" ? "សូមបំពេញចន្លោះទទេឱ្យបានគ្រប់គ្រាន់" : "Please fill in all layout details!");
      return;
    }

    const key = `local_auth_registry_${username.trim().toLowerCase()}`;

    if (isLoginMode) {
      // Login Process
      const savedUserString = localStorage.getItem(key);
      if (!savedUserString) {
        setAuthError(language === "kh" ? "មិនមានគណនីនេះទេ! សូមបង្កើតគណនីជាមុនសិន។" : "Account user not found! Please register an account first.");
        return;
      }

      const savedUser = JSON.parse(savedUserString);
      if (savedUser.password !== password) {
        setAuthError(language === "kh" ? "លេខសម្ងាត់មិនត្រឹមត្រូវទេ!" : "Incorrect password entered!");
        return;
      }

      // Login success
      const userInstance: UserAccount = {
        username: savedUser.username,
        fullName: savedUser.fullName,
        email: savedUser.email,
        joinedDate: savedUser.joinedDate,
        role: "Administrator",
      };
      
      onUpdateUser(userInstance);
      setAuthSuccess(language === "kh" ? `ស្វាគមន៍ការត្រឡប់មកវិញ! លោក ${savedUser.fullName}` : `Welcome back, Mr. ${savedUser.fullName}`);
    } else {
      // Register Process
      if (!fullName.trim() || !email.trim()) {
        setAuthError(language === "kh" ? "សូមបំពេញព័ត៌មានឈ្មោះ និងអ៊ីមែលឱ្យសព្វគ្រប់" : "Please fill in your name and email correctly!");
        return;
      }

      const checkAccount = localStorage.getItem(key);
      if (checkAccount) {
        setAuthError(language === "kh" ? "ឈ្មោះគណនីនេះមានក្នុងប្រព័ន្ធរួចហើយ!" : "This username has already been registered!");
        return;
      }

      // Add to local database
      const newUserRecord = {
        username: username.trim().toLowerCase(),
        password: password,
        fullName: fullName.trim(),
        email: email.trim(),
        joinedDate: new Date().toISOString().split("T")[0]
      };

      localStorage.setItem(key, JSON.stringify(newUserRecord));
      
      // Auto log in
      const userInstance: UserAccount = {
        username: newUserRecord.username,
        fullName: newUserRecord.fullName,
        email: newUserRecord.email,
        joinedDate: newUserRecord.joinedDate,
        role: "Administrator"
      };

      onUpdateUser(userInstance);
      setAuthSuccess(language === "kh" ? "បង្កើតគណនីថ្មី និងចូលប្រើប្រាស់ដោយជោគជ័យ!" : "Account created and logged inside successfully!");
    }

    // Reset inputs
    setUsername("");
    setPassword("");
    setFullName("");
    setEmail("");
  };

  const handleLogout = async () => {
    try {
      await logoutUser();
    } catch (err) {
      console.error("Firebase logout error:", err);
    }
    onUpdateUser(null);
    setAuthSuccess(language === "kh" ? "បានចាកចេញពីគណនីដោយសុវត្ថិភាព។" : "Successfully logged out from account.");
    setTimeout(() => setAuthSuccess(""), 3000);
  };

  const handleGoogleSignIn = async () => {
    setAuthError("");
    setAuthSuccess("");
    try {
      await loginWithGoogle();
    } catch (err: any) {
      setAuthError(err?.message || "Failed to sign in with Google.");
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-5 duration-250 no-print">
      
      {/* HEADER BAR FOR PERSONALIZATION AND PROFILE PANEL */}
      <div className="bg-gradient-to-r from-slate-900 via-teal-950 to-slate-900 rounded-3xl p-6 sm:p-8 text-white flex flex-col md:flex-row justify-between items-start md:items-center gap-6 shadow-md">
        <div>
          <div className="flex items-center gap-2 text-teal-400">
            <Sparkles size={16} />
            <span className="text-[10px] font-bold tracking-wider uppercase">Personalization Hub</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold mt-1">
            {language === "kh" ? "គណនី និងការរៀបចំវិកយបត្រ" : "Account & Institute Settings"}
          </h2>
          <p className="text-xs text-slate-300 mt-1 max-w-xl">
            {language === "kh" 
              ? "បង្កើតគណនីអភិបាលការិយាល័យ ព្រមទាំងរចនាស្ថាប័នរបស់អ្នក ដាក់ឡូហ្គោផ្ទាល់ខ្លួន និងឈ្មោះក្រុមហ៊ុនដើម្បីបោះពុម្ពវិកយបត្រផ្លូវការ។"
              : "Create office manager accounts, personalize institution details, upload custom logos, and configure formal printed bills."}
          </p>
        </div>

        {/* Dynamic User summary capsule */}
        {currentUser ? (
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/10 flex items-center gap-3">
            <div className="w-10 h-10 bg-teal-500 rounded-full flex items-center justify-center text-white font-extrabold text-sm shadow-inner uppercase">
              {currentUser.fullName.substring(0, 2)}
            </div>
            <div>
              <p className="text-xs font-bold text-white">{currentUser.fullName}</p>
              <p className="text-[10px] text-teal-350 font-mono font-bold uppercase tracking-wider">{currentUser.role}</p>
            </div>
          </div>
        ) : (
          <div className="bg-slate-950/40 rounded-2xl p-3 border border-slate-800/60 font-sans text-xs text-slate-400">
            🔒 {language === "kh" ? "គណនីភ្ញៀវសាកល្បង" : "Guest Workspace"}
          </div>
        )}
      </div>

      {/* INNER NAVIGATION TABS BETWEEN BRANDING AND ACCOUNT CREDENTIALS */}
      <div className="flex border-b border-slate-205 gap-2">
        <button
          onClick={() => setActiveSubTab("institution")}
          className={`px-4 py-2 text-xs font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
            activeSubTab === "institution"
              ? "border-teal-600 text-teal-700"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Building size={14} />
          <span>{language === "kh" ? "ស្ថាប័ន និងវិកយបត្រ" : "Institution Profile"}</span>
        </button>

        <button
          onClick={() => setActiveSubTab("account")}
          className={`px-4 py-2 text-xs font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
            activeSubTab === "account"
              ? "border-teal-600 text-teal-700"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <User size={14} />
          <span>{language === "kh" ? "គណនីសុវត្ថិភាព" : "Account Credentials"}</span>
        </button>
      </div>

      {/* SUBTAB 1: INSTITUTION & BILLING BRANDING */}
      {activeSubTab === "institution" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* PROFILE FORM PANEL */}
          <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-100 p-6 shadow-xs space-y-6">
            <div>
              <h3 className="text-base font-bold text-slate-800 font-sans">
                {language === "kh" ? "សេចក្តីលម្អិតអំពីក្រុមហ៊ុន ឬសាលារបស់អ្នក" : "School or Institution Profile Details"}
              </h3>
              <p className="text-xs text-slate-400">
                {language === "kh" 
                  ? "រាល់ព័ត៌មានដែលបំពេញនៅត្រង់នេះ នឹងបង្ហាញនៅលើវិកយបត្របោះពុម្ព និងលិខិតទទួលប្រាក់ទាំងអស់។"
                  : "All details specified here will be automatically formatted on printed invoices and official receipts."}
              </p>
            </div>

            {orgSuccessMsg && (
              <div className="p-3 bg-emerald-50 border border-emerald-150 rounded-xl text-emerald-800 text-xs font-semibold animate-in zoom-in-95 leading-relaxed">
                ✅ {orgSuccessMsg}
              </div>
            )}

            <form onSubmit={handleSaveOrgProfile} className="space-y-4 font-sans">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {language === "kh" ? "ឈ្មោះស្ថាប័នជា ភាសាខ្មែរ *" : "School Name in Khmer *"}
                  </label>
                  <input
                    type="text"
                    required
                    value={orgNameKh}
                    onChange={(e) => setOrgNameKh(e.target.value)}
                    placeholder={language === "kh" ? "ឈ្មោះខ្មែរ (e.g. វិទ្យាស្ថានបច្ចេកវិទ្យាខ្មែរ)" : "Khmer Name (e.g. វិទ្យាស្ថានបច្ចេកវិទ្យាខ្មែរ)"}
                    className="w-full p-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-1 focus:ring-teal-500 outline-hidden font-medium text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {language === "kh" ? "ឈ្មោះស្ថាប័នជា ភាសាអង់គ្លេស *" : "School Name in English *"}
                  </label>
                  <input
                    type="text"
                    required
                    value={orgNameEn}
                    onChange={(e) => setOrgNameEn(e.target.value)}
                    placeholder={language === "kh" ? "ឈ្មោះអង់គ្លេស (e.g. KHMER TECHNOLOGY INSTITUTE)" : "English Name (e.g. KHMER TECHNOLOGY INSTITUTE)"}
                    className="w-full p-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-1 focus:ring-teal-500 outline-hidden font-medium text-slate-800 uppercase"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {language === "kh" ? "លេខទូរស័ព្ទស្ថាប័ន *" : "Office Telephone Line *"}
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder={language === "kh" ? "ឧ. 012 555 666 / 098 777 888" : "e.g. +855 125 556"}
                      className="w-full pl-9 pr-3 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-1 focus:ring-teal-500 outline-hidden font-medium text-slate-800"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {language === "kh" ? "អ៊ីមែលស្ថាប័ន *" : "School Email Address *"}
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="email"
                      required
                      value={emailOrg}
                      onChange={(e) => setEmailOrg(e.target.value)}
                      placeholder={language === "kh" ? "ឧ. abc@company.com" : "e.g. office@sophon.edu.kh"}
                      className="w-full pl-9 pr-3 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-1 focus:ring-teal-500 outline-hidden font-medium text-slate-800"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {language === "kh" ? "អាសយដ្ឋានផ្លូវការ *" : "Official Address *"}
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                  <textarea
                    rows={2}
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder={language === "kh" ? "ឧ. ផ្ទះលេខ ១២ វិថីព្រះសីហនុ ភ្នំពេញ" : "e.g. Sihanouk Blvd, Phnom Penh, Cambodia"}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50/50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-1 focus:ring-teal-500 outline-hidden font-medium text-slate-800 resize-none font-sans"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {language === "kh" ? "គេហទំព័រ (មិនបង្ខំ)" : "Institution Website (Optional)"}
                  </label>
                  <div className="relative">
                    <Globe className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="text"
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                      placeholder={language === "kh" ? "ឧ. www.abc-school.com" : "e.g. www.school.edu.kh"}
                      className="w-full pl-9 pr-3 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-1 focus:ring-teal-500 outline-hidden font-medium text-slate-800 font-sans"
                    />
                  </div>
                </div>
                
                <div className="flex items-end gap-2">
                  <button
                    type="submit"
                    className="flex-1 bg-teal-600 hover:bg-teal-755 text-white font-bold py-2.5 px-4 rounded-xl text-xs shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer h-[42px] font-sans"
                  >
                    <Check size={14} /> {language === "kh" ? "រក្សាទុកការកែប្រែ" : "Save Branding"}
                  </button>
                  <button
                    type="button"
                    onClick={handleTriggerDefaults}
                    className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs transition-colors flex items-center justify-center cursor-pointer h-[42px] font-sans"
                    title={language === "kh" ? "កំណត់ឡើងវិញលំនាំដើម" : "Restore defaults"}
                  >
                    <RefreshCw size={14} />
                  </button>
                </div>
              </div>
            </form>
          </div>

          {/* LOGO & VISUAL BRANDING PANEL */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* Logo Picker & Drag Area */}
            <div className="bg-white rounded-3xl border border-slate-100 p-6 shadow-xs space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-800">
                  {language === "kh" ? "ឡូហ្គោស្ថាប័ន" : "Institutional Logo"}
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {language === "kh" ? "ផ្ទុកឡើងរូបភាពឡូហ្គោ ឬជ្រើសរើសរូបតំណាងគំរូ" : "Upload your institution logo or choose a quick preset icon"}
                </p>
              </div>

              {/* Upload Workspace Box */}
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-2xl p-5 text-center transition-all ${
                  dragOver 
                    ? "border-teal-500 bg-teal-50/20 scale-95" 
                    : "border-slate-200 hover:border-teal-400 bg-slate-50/20"
                }`}
              >
                {/* Simulated Logo View Frame */}
                <div className="mx-auto mb-4 w-16 h-16 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-center overflow-hidden bg-white">
                  {logoUrl.startsWith("data:") || logoUrl.startsWith("http") ? (
                    <img src={logoUrl} alt="Institution Logo Preview" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-slate-900 flex items-center justify-center font-black text-2xl text-white">
                      {logoUrl || "S"}
                    </div>
                  )}
                </div>

                <p className="text-[11px] text-slate-600 font-medium">
                  {language === "kh" ? "អូសឡូហ្គោមកដាក់ក្នុងនេះ ឬ" : "Drag and drop logo here, or"}
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-2 text-[10px] bg-slate-900 text-white hover:bg-teal-600 px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer"
                >
                  <Upload size={10} className="inline mr-1" /> {language === "kh" ? "រកមើលរូបភាព" : "Browse Files"}
                </button>
                <input
                  type="file"
                  id="logo-uploader-input"
                  ref={fileInputRef}
                  onChange={handleLogoFileChange}
                  accept="image/*"
                  className="hidden"
                />
                <p className="text-[9px] text-slate-400 mt-2 font-mono">Supports JPG/PNG/SVG, recommended square</p>
              </div>

              {/* PRESET LOGOS CONTAINER */}
              <div className="space-y-2 pt-3 border-t border-slate-100">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles size={11} className="text-amber-500 animate-pulse" /> {language === "kh" ? "ជ្រើសរើសឡូហ្គោមរតកលឿន" : "Select Preset Shield"}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {PRESET_LOGOS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleApplyPreset(preset)}
                      className="p-2 border border-slate-100 rounded-xl hover:border-teal-500 hover:bg-slate-50 text-left transition-all flex items-center gap-2 cursor-pointer"
                    >
                      <div className={`w-7 h-7 rounded-lg shrink-0 flex items-center justify-center font-bold text-xs text-white ${preset.color}`}>
                        {preset.text}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[9px] font-bold text-slate-700 truncate leading-tight select-none">
                          {preset.id === "preset-academy" 
                            ? (language === "kh" ? "ខែលអប់រំ" : "Academy Shield") 
                            : preset.id === "preset-tech" 
                            ? (language === "kh" ? "បច្ចេកវិទ្យា" : "Cyber Tech") 
                            : preset.id === "preset-star" 
                            ? (language === "kh" ? "ផ្កាយមាស" : "Gold Star") 
                            : (language === "kh" ? "សៀវភៅចំណេះដឹង" : "Classic Book")}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* REAL-TIME PREVIEW TILE */}
            <div className="bg-slate-950 text-slate-350 rounded-3xl p-5 space-y-3 shadow-xs">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                {language === "kh" ? "ក្បាលលិខិតសកម្ម" : "Active Invoice Header"}
              </h4>
              <p className="text-[10px] text-slate-400">
                {language === "kh" ? "គំរូឡូហ្គោ និងម៉ាកយីហោរៀបចំឡើងលើវិកយបត្រ៖" : "Visual placement simulation of your branding:"}
              </p>
              
              <div className="bg-white p-3 rounded-xl border border-slate-800 text-slate-800 font-sans space-y-1 overflow-hidden scale-90 origin-top">
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 rounded-lg shrink-0 flex items-center justify-center text-white font-extrabold text-xs shadow-sm bg-teal-600">
                    {logoUrl.startsWith("data:") || logoUrl.startsWith("http") ? (
                      <img src={logoUrl} alt="Logo" className="w-full h-full object-cover rounded-lg" />
                    ) : (
                      <span className="text-sm">{logoUrl || "S"}</span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-slate-900 truncate leading-tight">{orgNameKh}</p>
                    <p className="text-[8px] text-teal-600 font-bold tracking-tight uppercase truncate">{orgNameEn}</p>
                  </div>
                </div>
                <div className="text-[7px] text-slate-500 border-t border-slate-100 pt-1 mt-1 leading-normal truncate">
                  📞 {phone} | ✉️ {emailOrg}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: SECURE USER ACCOUNT CREDENTIALS */}
      {activeSubTab === "account" && (
        <div className="max-w-md mx-auto bg-white rounded-3xl border border-slate-100 p-6 sm:p-8 shadow-xs space-y-6">
          
          {currentUser ? (
            // LOGGED IN VIEW STATE
            <div className="text-center space-y-4 py-4 font-sans">
              <div className="w-16 h-16 bg-gradient-to-br from-teal-500 to-emerald-600 rounded-full mx-auto flex items-center justify-center text-white text-lg font-black tracking-wider shadow-md transform hover:scale-105 duration-150">
                {currentUser.fullName.charAt(0).toUpperCase()}
              </div>

              <div className="space-y-1">
                <h3 className="text-base font-extrabold text-slate-800">
                  {language === "kh" ? `ស្វាគមន៍, ${currentUser.fullName}!` : `Welcome, ${currentUser.fullName}!`}
                </h3>
                <p className="text-xs text-slate-400 font-mono">@{currentUser.username}</p>
                <div className="inline-flex mt-1 items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-700 font-bold uppercase tracking-wider text-[9px] rounded-full border border-emerald-100 font-sans">
                  🛡️ {language === "kh" ? "គណនីរក្សាទុកក្នុង Cloud" : "Cloud-Synced Account"}
                </div>
              </div>

              <div className="bg-slate-50 rounded-2xl p-4 text-left text-xs text-slate-600 space-y-2 max-w-sm mx-auto border border-slate-150">
                <p className="flex justify-between">
                  <span className="text-slate-400 font-medium">{language === "kh" ? "អ៊ីមែល Gmail ៖" : "Gmail Account:"}</span>
                  <span className="font-bold text-slate-800 font-mono tracking-tight">{currentUser.email}</span>
                </p>
                <p className="flex justify-between">
                  <span className="text-slate-400 font-medium">{language === "kh" ? "ថ្ងៃចូលដំបូង៖" : "Registered:"}</span>
                  <span className="font-mono text-slate-800">{currentUser.joinedDate}</span>
                </p>
                <p className="flex justify-between">
                  <span className="text-slate-400 font-medium">{language === "kh" ? "ស្ថានភាព៖" : "Database:"}</span>
                  <span className="text-emerald-600 font-bold">● {language === "kh" ? "ភ្ជាប់ Firestore ធម្មតា" : "Active Realtime Sync"}</span>
                </p>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="w-full bg-slate-900 hover:bg-rose-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <LogOut size={13} /> {language === "kh" ? "ចាកចេញពីគណនីសុវត្ថិភាព" : "Logout Secure Account"}
              </button>
            </div>
          ) : (
            // REGISTRY LOGIN / SIGN UP MODES WITH GOOGLE SIGN IN PREFERRED
            <div className="space-y-6 font-sans">
              
              <div className="text-center">
                <div className="mx-auto w-12 h-12 bg-teal-50 text-teal-600 border border-teal-100 rounded-2xl flex items-center justify-center animate-pulse">
                  <LockKeyhole size={20} />
                </div>
                <h3 className="text-base font-bold text-indigo-950 mt-3">
                  {language === "kh" ? "រក្សាទុកទិន្នន័យដោយសុវត្ថិភាព" : "Secure Cloud Database Connection"}
                </h3>
                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                  {language === "kh" 
                    ? "សូមចូលប្រើគណនី Gmail របស់អ្នក ដើម្បីរក្សាទុកថ្នាក់សិក្សា សិស្ស និងវិកយបត្រទាំងអស់ដោយសុវត្ថិភាព។ ប្រព័ន្ធដំណើរការនិងបំបែកទិន្នន័យដោយស្វ័យប្រវត្តិតាម Gmail នីមួយៗ!" 
                    : "Please log in with your Gmail to save all your classes, students, and billing invoices securely. Our system automatically persists and segments data based on each Gmail!"}
                </p>
              </div>

              {authError && (
                <div className="p-3 bg-rose-50 border border-rose-150 rounded-xl text-rose-700 text-xs font-semibold leading-relaxed animate-in shake">
                  ⚠️ {authError}
                </div>
              )}

              {authSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-150 rounded-xl text-emerald-800 text-xs font-semibold leading-relaxed animate-in zoom-in-95">
                  ✅ {authSuccess}
                </div>
              )}

              {/* GOOGLE SIGN IN ACTION BUTTON */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  className="w-full bg-white hover:bg-slate-50 hover:border-slate-350 text-slate-700 border border-slate-200 font-bold py-3 px-4 rounded-xl text-xs shadow-xs transition-all flex items-center justify-center gap-2.5 cursor-pointer border border-slate-200"
                >
                  <svg className="w-4 h-4 text-xs shrink-0" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05" />
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335" fillRule="evenodd" clipRule="evenodd" />
                  </svg>
                  <span>{language === "kh" ? "ចូលគណនីជាមួយ Google Gmail" : "Sign In with Google Gmail"}</span>
                </button>
              </div>

              {/* SUBTITLE DIVIDER LINE */}
              <div className="flex items-center gap-2 py-1 text-slate-300">
                <hr className="grow border-slate-100" />
                <span className="text-[10px] font-bold text-slate-350 tracking-wider uppercase">{language === "kh" ? "ឬប្រើគណនីក្នុងម៉ាស៊ីន (Offline)" : "Or Offline Account"}</span>
                <hr className="grow border-slate-100" />
              </div>

              <form onSubmit={handleAuthSubmit} className="space-y-4">
                
                {/* Renders Full Name & Email ONLY under Registration Mode */}
                {!isLoginMode && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-slate-650 mb-1">
                        {language === "kh" ? "ឈ្មោះពេញរបស់លោកអ្នក *" : "Display Full Name *"}
                      </label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder={language === "kh" ? "ឧ. សោភ័ណ វិបុល" : "e.g. John Doe"}
                        className="w-full p-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-1 focus:ring-teal-500 outline-hidden font-medium text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-650 mb-1">
                        {language === "kh" ? "អ៊ីមែលផ្ទាល់ខ្លួន *" : "Personal Email Address *"}
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="ឧ. sovibbol@sophon.edu"
                        className="w-full p-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-1 focus:ring-teal-500 outline-hidden font-medium text-slate-800"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-650 mb-1">
                    {language === "kh" ? "ឈ្មោះគណនី (ID) *" : "Username ID *"}
                  </label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder={language === "kh" ? "ឈ្មោះចូលប្រព័ន្ធ (e.g. admin_office)" : "Username (e.g. admin_office)"}
                    className="w-full p-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-1 focus:ring-teal-500 outline-hidden font-medium text-slate-800 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-650 mb-1">
                    {language === "kh" ? "ពាក្យសម្ងាត់សុវត្ថិភាព *" : "Account Password *"}
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={language === "kh" ? "បញ្ចូលពាក្យសម្ងាត់" : "Secret Key Password"}
                      className="w-full p-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-1 focus:ring-teal-500 outline-hidden font-medium text-slate-800 font-mono pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer p-0.5"
                    >
                      {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-slate-900 hover:bg-teal-600 text-white font-bold py-2.5 px-4 rounded-xl text-xs shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {isLoginMode ? (
                    <>{language === "kh" ? "យល់ព្រម ចូលប្រើប្រាស់" : "Secured Admin Login"}</>
                  ) : (
                    <>{language === "kh" ? "បង្កើតគណនីថ្មី" : "Confirm Code Registry"}</>
                  )}
                </button>
              </form>

              {/* Mode Toggle footer */}
              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsLoginMode(!isLoginMode);
                    setAuthError("");
                    setAuthSuccess("");
                  }}
                  className="text-xs text-teal-600 hover:text-teal-700 font-semibold hover:underline cursor-pointer decoration-2"
                >
                  {isLoginMode 
                    ? (language === "kh" ? "មិនទាន់មានគណនីមែនទេ? ចុះឈ្មោះនៅទីនេះ" : "Don't have an administrative account? Register") 
                    : (language === "kh" ? "មានគណនីរួចហើយ? ចូលប្រើប្រាស់នៅទីនេះ" : "Already registered? Login here")
                  }
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
