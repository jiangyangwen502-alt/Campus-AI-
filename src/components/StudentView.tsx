import React, { useState } from "react";
import { Student, HolidayScenario, HolidayInfo } from "../types";
import { 
  Sparkles, 
  MapPin, 
  Calendar, 
  User, 
  Phone, 
  Navigation, 
  CheckCircle, 
  AlertTriangle, 
  Settings, 
  ChevronRight, 
  Info,
  Loader2,
  HeartHandshake,
  Send,
  AlertCircle
} from "lucide-react";

interface StudentViewProps {
  students: Student[];
  onUpdateStudentHoliday: (studentId: string, holidayInfo: HolidayInfo) => void;
}

export default function StudentView({ students, onUpdateStudentHoliday }: StudentViewProps) {
  // Let the user act as different students to test the demo
  const testStudents = students.filter(s => s.id === "20240101" || s.id === "20240103" || s.id === "20240104" || s.id === "20240105" || s.id === "20240106");
  const [activeStudentId, setActiveStudentId] = useState<string>("20240101");
  const currentStudent = students.find(s => s.id === activeStudentId) || students[0];

  // Forms state
  const [nlpInput, setNlpInput] = useState("");
  const [isNlpLoading, setIsNlpLoading] = useState(false);
  
  // Scenarios: "home" | "internship" | "stay" | "abroad"
  const [scenario, setScenario] = useState<HolidayScenario>("home");
  const [departureDate, setDepartureDate] = useState("2026-07-05");
  const [returnDate, setReturnDate] = useState("2026-08-30");
  const [province, setProvince] = useState("");
  const [city, setCity] = useState("");
  const [transportation, setTransportation] = useState("高铁");
  const [contactRelation, setContactRelation] = useState("");
  const [contactPhone, setContactPhone] = useState("");

  // Dynamic extra fields
  const [companyName, setCompanyName] = useState("");
  const [companyContact, setCompanyContact] = useState("");
  const [jobRole, setJobRole] = useState("");
  const [stayReason, setStayReason] = useState("");
  const [dormContact, setDormContact] = useState("");
  const [passportNo, setPassportNo] = useState("");
  const [abroadContact, setAbroadContact] = useState("");

  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [parsedIndicator, setParsedIndicator] = useState<any | null>(null);

  // Set preset prompt templates for easy user testing
  const presets = [
    {
      label: "普通回家",
      text: "我打算7月6号坐高铁回江苏南京江宁区家里，8月28号返校，我妈电话是13951239876，她是紧急联系人。"
    },
    {
      label: "实习留守（含逻辑冲突）",
      text: "7月10号离校，去北京海淀区百度公司进行大厂实习，岗位是AI研发助理。因为活多，打算9月10号再向学校返校，紧急联系方式我自己的13533334444。"
    },
    {
      label: "暑期留校（考研重地）",
      text: "我这个暑期申请留校不回去了，要在学校复习考研，10舍宿管王阿姨电话是13388889999随时可联系我，我父母完全知晓并同意。"
    }
  ];

  // Call server NLP parse route
  const handleNlpParse = async (inputText: string) => {
    if (!inputText.trim()) return;
    setIsNlpLoading(true);
    setParsedIndicator(null);
    try {
      const res = await fetch("/api/nlp/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: inputText })
      });
      const data = await res.json();
      
      if (data) {
        setScenario(data.scenario || "home");
        setDepartureDate(data.departureDate || "2026-07-05");
        setReturnDate(data.returnDate || "2026-08-30");
        setProvince(data.destinationProvince || "");
        setCity(data.destinationCity || "");
        setTransportation(data.transportation || "高铁");
        setContactRelation(data.emergencyContactRelation || "");
        setContactPhone(data.emergencyContactPhone || "");

        // Guessing extra values from text
        if (data.scenario === "internship") {
          const coReg = inputText.match(/(?:去)?([^去，\n\s]{3,10}公司|百度|腾讯|阿里|字节)/);
          setCompanyName(coReg ? coReg[1] : "某实习企业工程部");
          const roleReg = inputText.match(/(?:岗位是|职位是|做)([^，\s]{2,8}助理|前端|开发|实习生|AI)/);
          setJobRole(roleReg ? roleReg[1] : "实习人员");
          setCompanyContact("带教导师李经理 13812345678");
        } else if (data.scenario === "stay") {
          const reasonReg = inputText.match(/(?:因为|要)([^，\s]{3,15}考研|科研|复习|毕设|项目)/);
          setStayReason(reasonReg ? reasonReg[0] : "复习备考专业科目");
          const dormReg = inputText.match(/(?:宿管|老师|电话(?:是)?)(1[3-9]\d{9})/);
          setDormContact(dormReg ? `宿管热线 ${dormReg[1]}` : "辅导员备案值班室");
        } else if (data.scenario === "abroad") {
          setPassportNo("E87654321");
          setAbroadContact("境外高校邀请人秘书");
        }

        setParsedIndicator(data);
      }
    } catch (err) {
      console.error("NLP Error:", err);
    } finally {
      setIsNlpLoading(false);
    }
  };

  // Run on-submit validation
  const validateForm = (): boolean => {
    const errs: string[] = [];
    
    // Date checks
    const dep = new Date(departureDate);
    const ret = new Date(returnDate);
    if (!departureDate) errs.push("请填写离校出发日期");
    if (!returnDate) errs.push("请填写返校日期");
    if (departureDate && returnDate && ret <= dep) {
      errs.push("【逻辑异常】返校日期必须晚于离校出发日期");
    }

    // Phone checks
    const phoneReg = /^1[3-9]\d{9}$/;
    if (!contactPhone || !phoneReg.test(contactPhone.replace(/\D/g, ""))) {
      errs.push("【格式错误】紧急联系人电话必须为11位合规手机号");
    }

    // Self contact check
    if (contactPhone.replace(/\D/g, "") === currentStudent.phone.replace(/\D/g, "")) {
      errs.push("【安全提示】紧急联系人不能是学生本人手机，无法起到紧急救援联络作用");
    }

    // Specific scenarios
    if (scenario === "home") {
      if (!province) errs.push("请选择目的地省份");
      if (!city) errs.push("请填写目的地城市");
      if (!contactRelation) errs.push("请填写紧急联系人家长关系");
    } else if (scenario === "internship") {
      if (!companyName) errs.push("请填写实习单位名称");
      if (!companyContact) errs.push("请填写实习单位日常联系人");
    } else if (scenario === "stay") {
      if (!stayReason) errs.push("请填写假期留校的主要事由");
    } else if (scenario === "abroad") {
      if (!passportNo) errs.push("境外、出国需要登记有效的护照号/通行证件号");
    }

    setValidationErrors(errs);
    return errs.length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const isValid = validateForm();
    if (!isValid) {
      setSubmitSuccess(false);
      return;
    }
    
    // Generate AI audit warnings in client state to pass back to database to let counselor audit.
    // That simulates the AI anomaly engine!
    const aiWarningsList: string[] = [];
    
    const dep = new Date(departureDate);
    const ret = new Date(returnDate);

    const startSemester = new Date("2026-09-01");
    if (ret > startSemester) {
      const diffDays = Math.ceil((ret.getTime() - startSemester.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays > 3) {
        aiWarningsList.push(`【延迟注册预警】返校日期（${returnDate}）晚于学校秋季开学日（2026-09-01）达 ${diffDays} 天（超过3天），且系统未匹配到有效的请假备案手续`);
      } else {
        aiWarningsList.push(`返校日期晚于开学统一注册周 (${startSemester.toISOString().split("T")[0]}) 达 ${diffDays} 天`);
      }
    }

    if (contactPhone === currentStudent.phone) {
      aiWarningsList.push("关联紧急联系人填写了学生本人电话，若遭遇安全失联案件将引发严重后果");
    }

    // Specific trigger areas
    if (province && (province.includes("四川") || province.includes("西藏") || province.includes("甘肃")) && scenario === "internship") {
      aiWarningsList.push("填报目的地处于我国西南汛期泥石流、滑坡多发生态重点防范区域，触发区域地理气候安全提示");
    }

    const payload: HolidayInfo = {
      departureDate,
      returnDate,
      destinationProvince: scenario === "stay" ? "在校内" : province,
      destinationCity: scenario === "stay" ? "宿舍楼" : city,
      transportation,
      emergencyContactRelation: contactRelation || "亲属",
      emergencyContactPhone: contactPhone,
      scenario,
      companyName: scenario === "internship" ? companyName : undefined,
      companyContact: scenario === "internship" ? companyContact : undefined,
      jobRole: scenario === "internship" ? jobRole : undefined,
      stayReason: scenario === "stay" ? stayReason : undefined,
      dormContact: scenario === "stay" ? dormContact : undefined,
      passportNo: scenario === "abroad" ? passportNo : undefined,
      abroadContact: scenario === "abroad" ? abroadContact : undefined,
      isAIVerified: aiWarningsList.length === 0,
      aiWarnings: aiWarningsList,
      submittedAt: new Date().toISOString().replace("T", " ").substring(0, 16)
    };

    onUpdateStudentHoliday(activeStudentId, payload);
    setSubmitSuccess(true);
    setTimeout(() => {
      setSubmitSuccess(false);
    }, 5000);
  };

  // Quick switch of student to sync the form
  React.useEffect(() => {
    setValidationErrors([]);
    setParsedIndicator(null);
    if (currentStudent.holidayReported && currentStudent.holidayInfo) {
      const h = currentStudent.holidayInfo;
      setScenario(h.scenario);
      setDepartureDate(h.departureDate);
      setReturnDate(h.returnDate);
      setProvince(h.destinationProvince);
      setCity(h.destinationCity);
      setTransportation(h.transportation);
      setContactRelation(h.emergencyContactRelation);
      setContactPhone(h.emergencyContactPhone);
      setCompanyName(h.companyName || "");
      setCompanyContact(h.companyContact || "");
      setJobRole(h.jobRole || "");
      setStayReason(h.stayReason || "");
      setDormContact(h.dormContact || "");
      setPassportNo(h.passportNo || "");
      setAbroadContact(h.abroadContact || "");
    } else {
      // Clean form defaults
      setScenario("home");
      setDepartureDate("2026-07-05");
      setReturnDate("2026-08-30");
      setProvince("");
      setCity("");
      setTransportation("高铁");
      setContactRelation("");
      setContactPhone("");
      setCompanyName("");
      setCompanyContact("");
      setJobRole("");
      setStayReason("");
      setDormContact("");
      setPassportNo("");
      setAbroadContact("");
    }
  }, [activeStudentId]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 text-gray-800" id="student_workspace">
      
      {/* Simulation Selector Sidebar */}
      <div className="lg:col-span-4 bg-white rounded-2xl p-6 border border-gray-155 shadow-sm">
        <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-2">
          <Settings className="w-4 h-4 text-gray-400" /> 开发者沙盒：切换学生视角模拟填报
        </h3>
        
        <p className="text-xs text-gray-500 mb-5 leading-relaxed">
          点击下方学生卡片，表单将即时刷新。可模拟调试一句话 NLP 解析，或切换触发不同的异常判定。
        </p>
 
        <div className="space-y-3">
          {testStudents.map(student => {
            const hasHoliday = student.holidayReported;
            return (
              <button
                key={student.id}
                onClick={() => setActiveStudentId(student.id)}
                className={`w-full text-left p-4 rounded-xl border transition-all flex flex-col gap-1 cursor-pointer ${
                  activeStudentId === student.id
                    ? "bg-indigo-50/40 border-indigo-200 ring-2 ring-indigo-50/50"
                    : "bg-gray-50/50 border-gray-100 hover:bg-gray-50 hover:border-gray-200"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm text-gray-800">{student.name}</span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                    hasHoliday 
                      ? "bg-emerald-50 text-emerald-600 border border-emerald-100/60" 
                      : "bg-amber-50 text-amber-600 border border-amber-100/60"
                  }`}>
                    {hasHoliday ? "已填报" : "待填报"}
                  </span>
                </div>
                <div className="text-xs text-gray-500 flex justify-between">
                  <span>学号: {student.id}</span>
                  <span className="text-gray-400">{student.className}</span>
                </div>
                {student.riskLevel === "high" && (
                  <div className="mt-2 text-[10px] bg-red-50 text-red-600 px-2 py-0.5 rounded inline-flex items-center gap-1 self-start font-medium border border-red-100/50">
                    <AlertTriangle className="w-3 h-3" /> 学业经济重点帮扶对象
                  </div>
                )}
              </button>
            );
          })}
        </div>
 
        <div className="mt-6 pt-5 border-t border-gray-100 text-xs text-gray-500">
          <div className="bg-gray-50/50 rounded-xl p-4 border border-gray-100 flex gap-3">
            <Info className="w-4 h-4 text-gray-400 shrink-0 mt-0.5" />
            <div className="leading-relaxed text-gray-400">
              <strong className="text-gray-600">隐私告知保障：</strong>
              “本问卷收集仅作为紧急联系与暑期校外人身安全应急兜底。请如实填报。系统将恪守《学生个人信息保护法》最小必要接触原则，留痕防范篡改。”
            </div>
          </div>
        </div>
      </div>
 
      {/* Main Student Portal App (WeChat Mini Program Simulation Frame) */}
      <div className="lg:col-span-8 bg-[#F9FAFB] border border-gray-200 rounded-2xl overflow-hidden shadow-sm flex flex-col" style={{ minHeight: "680px" }}>
        
        {/* Mock WeChat Mobile Top Bar */}
        <div className="bg-gray-900 text-white px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-gray-700"></span>
            <span className="w-2 h-2 rounded-full bg-gray-700"></span>
            <span className="w-2 h-2 rounded-full bg-gray-700"></span>
          </div>
          <span className="text-[10px] font-mono tracking-wider text-gray-450 font-normal">STUDENT_PORTAL_APP</span>
          <div className="w-4 h-4 rounded-full bg-gray-800 flex items-center justify-center">
            <span className="w-1.5 h-1.5 rounded-full bg-gray-400"></span>
          </div>
        </div>
 
        {/* Mini App Header */}
        <div className="bg-indigo-600 text-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-white/10 backdrop-blur-md flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-indigo-200" />
            </div>
            <div>
              <h1 className="text-base font-semibold tracking-tight">暑期去向智慧提报</h1>
              <p className="text-xs text-indigo-100 font-normal opacity-90 mt-0.5">绑定学工：{currentStudent.className} · {currentStudent.name}</p>
            </div>
          </div>
        </div>
 
        {/* Mini App Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-gray-50/50">
          
          {/* Welcome and Announcement Panel */}
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
            <div className="flex justify-between items-start mb-2">
              <h2 className="text-sm font-semibold text-gray-800">2026 暑假离校登记问卷</h2>
              <span className="bg-amber-50 text-amber-700 border border-amber-100/50 text-[10px] px-2 py-0.5 rounded font-medium">倒计时 12 天</span>
            </div>
            <p className="text-xs text-gray-500 leading-relaxed mb-3">
              亲爱的同学，按照学校学工要求，每逢寒暑假须建立 100% 全覆盖的安全去向台账。现已支持<strong>“一句话 NLP 智能自动填充”</strong>，30秒即刻提报。
            </p>
            <div className="text-[11px] text-gray-400 flex items-center gap-4 font-normal">
              <span>截止时间: 2026-06-25 23:59</span>
              <span>收集方: 计算机学部学工办公室</span>
            </div>
          </div>
 
          {/* NLP Automatic Input Panel */}
          <div className="bg-indigo-50/20 rounded-2xl p-5 border border-indigo-100/60">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="w-4.5 h-4.5 text-indigo-600 glow-active animate-pulse" />
              <label className="text-xs font-semibold text-indigo-900">AI 一句话一秒极速填报：</label>
            </div>
 
            <textarea
              value={nlpInput}
              onChange={(e) => setNlpInput(e.target.value)}
              placeholder="例：我打算7月6号坐高铁回江苏南京江宁区家里，8月28号返校，我妈是紧急联系人，电话是 13951239876"
              className="w-full text-xs p-3 rounded-xl border border-indigo-100 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 transition-all text-gray-700 min-h-[75px]"
            />
 
            {/* Presets */}
            <div className="flex flex-wrap gap-2 mt-3 mb-4">
              {presets.map((preset, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => {
                    setNlpInput(preset.text);
                    handleNlpParse(preset.text);
                  }}
                  className="text-[10px] bg-white border border-indigo-100 text-indigo-600 hover:bg-indigo-50/50 px-2.5 py-1 rounded-full transition-all duration-200 cursor-pointer font-medium"
                >
                  试一试：{preset.label}
                </button>
              ))}
            </div>
 
            <button
              type="button"
              onClick={() => handleNlpParse(nlpInput)}
              disabled={isNlpLoading || !nlpInput.trim()}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium py-2.5 px-4 rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {isNlpLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> AI 语义解析整理中...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" /> 提炼语句自动填表
                </>
              )}
            </button>
 
            {parsedIndicator && (
              <div className="mt-3 bg-emerald-50/55 rounded-xl p-3 border border-emerald-100 flex items-start gap-2.5">
                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div className="text-[11px] text-emerald-800 leading-relaxed">
                  <strong>AI成功结构化解析：</strong>已精准判定情景情形（
                  <span className="font-semibold">{parsedIndicator.scenario === "home" ? "回家" : parsedIndicator.scenario === "internship" ? "实习" : parsedIndicator.scenario === "stay" ? "暑期留校" : "出国出境"}</span>
                  ）、离校出发期（{parsedIndicator.departureDate}）、返校期（{parsedIndicator.returnDate}）、目的地等，已自动匹配重置下方表单，请校验提交。
                </div>
              </div>
            )}
          </div>
 
          {/* Standard Form Panel */}
          <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-5">
            <h3 className="text-xs font-semibold text-gray-800 border-b border-gray-100 pb-3 flex items-center justify-between">
              <span>基本与去向定位详情</span>
              <span className="text-[10px] text-indigo-600 font-medium bg-indigo-50 px-2 py-0.5 rounded">学籍信息联动</span>
            </h3>
 
            {/* Static profile details (auto inherited from enrollment db) */}
            <div className="grid grid-cols-2 gap-4 bg-gray-50/50 p-4 rounded-xl text-[11px] text-gray-600 font-medium border border-gray-100/50">
              <div>姓 名：<span className="text-gray-800 font-semibold">{currentStudent.name}</span></div>
              <div>学 号：<span className="text-gray-800 font-semibold">{currentStudent.id}</span></div>
              <div>学 部：<span className="text-gray-800 font-semibold">计算机与控制学部</span></div>
              <div>本 人 手机：<span className="text-gray-800 font-semibold">{currentStudent.phone}</span></div>
            </div>
 
            {/* Scenario Choose Tabs */}
            <div className="space-y-2">
              <label className="text-[11px] font-semibold text-gray-700 block">放假去向主要情景模式 *</label>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { value: "home", label: "回老家" },
                  { value: "internship", label: "实习实训" },
                  { value: "stay", label: "在校留宿" },
                  { value: "abroad", label: "境外考察" }
                ].map(opt => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setScenario(opt.value as HolidayScenario)}
                    className={`py-2.5 rounded-xl border text-center text-xs font-medium transition-all cursor-pointer ${
                      scenario === opt.value
                        ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                        : "bg-gray-50 text-gray-600 border-gray-100 hover:bg-gray-100 hover:border-gray-200"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
 
            {/* Commond departure/return calendars */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-gray-600 block">预计离校/离沪日期 *</label>
                <input
                  type="date"
                  value={departureDate}
                  onChange={(e) => setDepartureDate(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-gray-600 block">预计秋季返校报到日期 *</label>
                <input
                  type="date"
                  value={returnDate}
                  onChange={(e) => setReturnDate(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400"
                />
              </div>
            </div>
 
            {/* Dynamic fields dependent on scenarios */}
            {scenario !== "stay" && (
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-gray-600 block">目的地所在省份 *</label>
                  <input
                    type="text"
                    value={province}
                    onChange={(e) => setProvince(e.target.value)}
                    placeholder="例如: 江苏省"
                    className="w-full text-xs p-2.5 rounded-xl border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-gray-600 block">城市 *</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="例如: 南京市"
                    className="w-full text-xs p-2.5 rounded-xl border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400"
                  />
                </div>
              </div>
            )}
 
            {/* Internship Extention */}
            {scenario === "internship" && (
              <div className="bg-amber-50/30 rounded-xl p-4 border border-amber-100 text-xs space-y-3">
                <p className="font-semibold text-amber-800 flex items-center gap-1">
                  <AlertCircle className="w-4 h-4 text-amber-600" /> 实习实训特殊加填字段 (符合学校学规管辖)：
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] text-gray-600 block font-medium">实习单位全称 *</label>
                    <input
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="公司企业名称"
                      className="w-full text-xs p-2.5 bg-white rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-gray-600 block font-medium">实习岗位名称 *</label>
                    <input
                      type="text"
                      value={jobRole}
                      onChange={(e) => setJobRole(e.target.value)}
                      placeholder="例：算法实习生"
                      className="w-full text-xs p-2.5 bg-white rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                    />
                  </div>
                  <div className="space-y-1 md:col-span-2">
                    <label className="text-[10px] text-gray-600 block font-medium">单位带教导师/联系人及其电话 *</label>
                    <input
                      type="text"
                      value={companyContact}
                      onChange={(e) => setCompanyContact(e.target.value)}
                      placeholder="姓名 手机号"
                      className="w-full text-xs p-2.5 bg-white rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                    />
                  </div>
                </div>
              </div>
            )}
 
            {/* Stay Extention */}
            {scenario === "stay" && (
              <div className="bg-amber-50/30 rounded-xl p-4 border border-amber-100 text-xs space-y-3">
                <p className="font-semibold text-amber-800 flex items-center gap-1">
                  <AlertCircle className="w-4 h-4 text-amber-600" /> 留校自修特殊加填字段 (符合安全检查要求)：
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] text-gray-600 block font-medium">假期留宿具体缘由 *</label>
                    <input
                      type="text"
                      value={stayReason}
                      onChange={(e) => setStayReason(e.target.value)}
                      placeholder="例如: 考研/科研/毕设/专业自学"
                      className="w-full text-xs p-2.5 bg-white rounded-lg border border-gray-200"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-gray-600 block font-medium">宿舍日常宿管/常驻教师热线 *</label>
                    <input
                      type="text"
                      value={dormContact}
                      onChange={(e) => setDormContact(e.target.value)}
                      placeholder="例如: 8舍宿管 021-392100"
                      className="w-full text-xs p-2.5 bg-white rounded-lg border border-gray-200"
                    />
                  </div>
                </div>
              </div>
            )}
 
            {/* Abroad Extention */}
            {scenario === "abroad" && (
              <div className="bg-amber-50/30 rounded-xl p-4 border border-amber-100 text-xs space-y-3">
                <p className="font-semibold text-amber-800 flex items-center gap-1">
                  <AlertCircle className="w-4 h-4 text-amber-600" /> 出境/出国事务加填申报 (需外事报备)：
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] text-gray-600 block font-medium">护照/通行证编号 *</label>
                    <input
                      type="text"
                      value={passportNo}
                      onChange={(e) => setPassportNo(e.target.value)}
                      placeholder="护照或港澳通行证号"
                      className="w-full text-xs p-2.5 bg-white rounded-lg border border-gray-200"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-gray-600 block font-medium">境外中方/邀请院校联络处 *</label>
                    <input
                      type="text"
                      value={abroadContact}
                      onChange={(e) => setAbroadContact(e.target.value)}
                      placeholder="外方导师或领队电话"
                      className="w-full text-xs p-2.5 bg-white rounded-lg border border-gray-200"
                    />
                  </div>
                </div>
              </div>
            )}
 
            {/* Transportation choice */}
            {scenario !== "stay" && (
              <div className="space-y-2">
                <label className="text-[10px] font-semibold text-gray-600 block">出行使用的首要交通工具 *</label>
                <div className="grid grid-cols-6 gap-2">
                  {["高铁", "飞机", "火车", "自驾", "大巴", "其他"].map(t => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTransportation(t)}
                      className={`py-2 px-1 rounded-xl border text-[11px] text-center transition-all cursor-pointer ${
                        transportation === t
                          ? "bg-gray-800 text-white border-gray-800 font-medium"
                          : "bg-gray-50 text-gray-650 border-gray-100 hover:bg-gray-100"
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            )}
 
            {/* Emergency Contacts */}
            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-100">
              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-gray-700 block">紧急联系人家长关系 *</label>
                <input
                  type="text"
                  value={contactRelation}
                  onChange={(e) => setContactRelation(e.target.value)}
                  placeholder="父子/母子/母女"
                  className="w-full text-xs p-2.5 rounded-xl border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-gray-700 block">联系电话手机号 *</label>
                <input
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="11位数字家长手机号"
                  className="w-full text-xs p-2.5 rounded-xl border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            </div>
 
            {/* Client validated errors message panel */}
            {validationErrors.length > 0 && (
              <div className="bg-red-50/70 p-4 rounded-xl border border-red-100/60 space-y-1.5 text-xs text-red-700 font-normal text-left">
                <div className="font-semibold flex items-center gap-1">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-650" /> 填报内容包含以下待更纠项：
                </div>
                <ul className="list-disc pl-5 space-y-1 text-xs text-red-600 font-normal">
                  {validationErrors.map((err, i) => <li key={i}>{err}</li>)}
                </ul>
              </div>
            )}
 
            {/* Submit progress buttons */}
            <button
              type="submit"
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold py-3 px-6 rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4" /> 确认如实核对并提交表单
            </button>
 
            {submitSuccess && (
              <div className="bg-emerald-50/75 text-emerald-800 p-4 rounded-xl border border-emerald-150/60 text-xs font-medium text-center flex items-center justify-center gap-2">
                <CheckCircle className="w-4 h-4" /> 表单已正式同步至辅导员学工台账中，一秒级闭环成功！
              </div>
            )}
          </form>
 
        </div>
 
        {/* Mock WeChat Mobile Bottom Navigation */}
        <div className="bg-white border-t border-gray-100 px-8 py-3.5 flex justify-around text-gray-400">
          <div className="flex flex-col items-center gap-1 text-indigo-600">
            <HeartHandshake className="w-5 h-5 text-indigo-600" />
            <span className="text-[9px] font-semibold">安全登记</span>
          </div>
          <div className="flex flex-col items-center gap-1 cursor-pointer hover:text-gray-600">
            <User className="w-5 h-5 text-gray-300" />
            <span className="text-[9px] font-medium">我 的</span>
          </div>
        </div>
 
      </div>
 
    </div>
  );
}
