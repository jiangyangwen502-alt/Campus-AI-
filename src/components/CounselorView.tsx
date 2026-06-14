import React, { useState } from "react";
import { Student, CareRecord, HolidayInfo, HolidayReportConfig } from "../types";
import { 
  Users, 
  AlertTriangle, 
  Heart, 
  Send, 
  CheckCircle, 
  FileText, 
  Sparkles, 
  Copy, 
  AlertCircle, 
  Activity, 
  ClipboardList, 
  Loader2, 
  Download, 
  Share2, 
  Settings,
  Plus,
  X,
  MapPin,
  Phone
} from "lucide-react";

interface CounselorViewProps {
  students: Student[];
  holidayConfig: HolidayReportConfig;
  onUpdateHolidayConfig: (config: HolidayReportConfig) => void;
  onAddCareRecord: (studentId: string, record: CareRecord) => void;
  onMuteAnomaly: (studentId: string) => void;
  onVerifyAnomaly: (studentId: string) => void;
}

export default function CounselorView({ 
  students: studentsProp, 
  holidayConfig, 
  onUpdateHolidayConfig,
  onAddCareRecord,
  onMuteAnomaly,
  onVerifyAnomaly
}: CounselorViewProps) {
  
  const [activeTab, setActiveTab] = useState<"kanban" | "risk" | "audit" | "report" | "holiday_stats">("kanban");

  // Configurable thresholds for dynamic risk assessment (loaded from localStorage / defaults)
  const [gpaDropThreshold, setGpaDropThreshold] = useState<number>(() => {
    const saved = localStorage.getItem("threshold_gpa_drop");
    return saved ? parseInt(saved, 10) : 15; // default 15%
  });
  const [canteenSpendThreshold, setCanteenSpendThreshold] = useState<number>(() => {
    const saved = localStorage.getItem("threshold_canteen_spend");
    return saved ? parseInt(saved, 10) : 50; // default 50% average
  });
  const [nightCurfewThreshold, setNightCurfewThreshold] = useState<number>(() => {
    const saved = localStorage.getItem("threshold_night_curfew");
    return saved ? parseInt(saved, 10) : 3; // default >= 3 times curfew violations
  });
  const [mathScoreThreshold, setMathScoreThreshold] = useState<number>(() => {
    const saved = localStorage.getItem("threshold_math_score");
    return saved ? parseInt(saved, 10) : 60; // default < 60 points
  });

  const [showRulesDialog, setShowRulesDialog] = useState(false);
  const [rulesSaveSuccess, setRulesSaveSuccess] = useState(false);
  const [morningReportExpanded, setMorningReportExpanded] = useState(true);

  // Dynamic Rule-based Calculation Engine (reasons explainable instead of black-box)
  const calculateStudentRiskAndReasons = (s: Student): Student => {
    const reasons: string[] = [];
    let triggeredCount = 0;

    // 1. GPA predict drop
    const dropPct = Math.round(((s.gpaLast - s.gpaPredicted) / s.gpaLast) * 100);
    if (s.gpaLast > s.gpaPredicted && dropPct >= gpaDropThreshold) {
      reasons.push(`触发规则：GPA 下滑 ${dropPct}%（上学期到本学期预测绩点下滑已触发警戒线 ${gpaDropThreshold}%）`);
      triggeredCount++;
    }

    // 2. Canteen spending drop ratio
    const spendPct = Math.round(s.canteenSpendRatio * 100);
    if (spendPct < canteenSpendThreshold) {
      reasons.push(`触发规则：一卡通食堂就餐偏离（本月消费仅为均值 ${spendPct}%，低于警戒线 ${canteenSpendThreshold}%）`);
      triggeredCount++;
    }

    // 3. Math midterm failures or high risk
    if (s.mathMidterm < mathScoreThreshold) {
      reasons.push(`触发规则：学术成绩不及格（常微分期中仅 ${s.mathMidterm} 分，低于及格参考分 ${mathScoreThreshold} 分）`);
      triggeredCount++;
    }

    // 4. Night Curfew violations
    if (s.nightCurfews >= nightCurfewThreshold) {
      reasons.push(`触发规则：物理网格深夜大门禁晚归限度（近期晚归次数 ${s.nightCurfews} 次，超出警戒数 ${nightCurfewThreshold} 次）`);
      triggeredCount++;
    }

    // Deduce riskLevel based on trigger counts (3+ high, 1-2 medium, 0 low)
    let calculatedLevel: "high" | "medium" | "low" = "low";
    if (triggeredCount >= 3) {
      calculatedLevel = "high";
    } else if (triggeredCount >= 1) {
      calculatedLevel = "medium";
    }

    return {
      ...s,
      riskLevel: calculatedLevel,
      riskReasons: reasons.length > 0 ? reasons : ["目前各项多维网格网点监测指标均处于常态范围。"]
    };
  };

  const calculatedStudents = studentsProp.map(calculateStudentRiskAndReasons);
  const students = calculatedStudents;

  const handleJumpToStudentRiskDetail = (studentId: string) => {
    setSelectedStudentId(studentId);
    setRiskFilter("all"); // clear filter to ensure the student is selectable
    setActiveTab("risk");
    // Scroll to container smoothly
    setTimeout(() => {
      document.getElementById("counselor_workspace")?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };
  
  // States of filter & selects
  const [riskFilter, setRiskFilter] = useState<"all" | "high" | "medium" | "low" | "completed">("all");
  const [selectedStudentId, setSelectedStudentId] = useState<string>("20240101");
  const currentStudent = students.find(s => s.id === selectedStudentId) || students[0];

  // Care Dialog Prompt Generator States
  const [careScript, setCareScript] = useState("");
  const [generateLoading, setGenerateLoading] = useState(false);
  const [copiedSuccess, setCopiedSuccess] = useState(false);

  // Add Care record form 
  const [careSummary, setCareSummary] = useState("");
  const [careEvaluation, setCareEvaluation] = useState("平稳");
  const [careNextSteps, setCareNextSteps] = useState("");
  const [careReferred, setCareReferred] = useState(false);
  const [recordSavedAlert, setRecordSavedAlert] = useState(false);

  // Automatic counselor smart reminder popup
  const [showReminderDialog, setShowReminderDialog] = useState(false);
  const [reminderLoading, setReminderLoading] = useState(false);
  const [reminderTargetCount, setReminderTargetCount] = useState(0);
  const [customReminderTopic, setCustomReminderTopic] = useState("【去向督促】2026暑期放假去向提报催促");
  const [customReminderWording, setCustomReminderWording] = useState("您好，同学！系统显示您仍未登记填报暑期放假去向。此去向采集是学校应急兜底及安全保障工作的必要台账，请配合在 3 分钟内登录小程序校核提报。若有留宿、实习更改等可直接一句话自动输入。");
  const [reminderSuccessInfo, setReminderSuccessInfo] = useState(false);

  // WeChat Direct Kickback Dialog States
  const [showKickbackDialog, setShowKickbackDialog] = useState(false);
  const [kickbackStudent, setKickbackStudent] = useState<any | null>(null);
  const [kickbackLoading, setKickbackLoading] = useState(false);
  const [kickbackWording, setKickbackWording] = useState("");
  const [kickbackDeadline, setKickbackDeadline] = useState("今日18:00前");
  const [kickbackSuccess, setKickbackSuccess] = useState(false);

  // May monthly report states
  const [reportSuggestions, setReportSuggestions] = useState("");
  const [reportSuggestionsLoading, setReportSuggestionsLoading] = useState(false);
  const [reportCommitState, setReportCommitState] = useState<"none" | "submitting" | "done">("none");

  // Holiday destination report states
  const [selectedHolidayReportId, setSelectedHolidayReportId] = useState<string>("active_2026_summer");
  const [semesterFilter, setSemesterFilter] = useState<string>("all");
  const [vacationTypeFilter, setVacationTypeFilter] = useState<string>("all");
  const [isGeneratingHolidayReport, setIsGeneratingHolidayReport] = useState(false);
  const [generatingProgress, setGeneratingProgress] = useState(0);
  const [generatingStepLabel, setGeneratingStepLabel] = useState("");
  const [hasGeneratedCurrentReport, setHasGeneratedCurrentReport] = useState(false);
  const [holidayReportCommitState, setHolidayReportCommitState] = useState<"none" | "submitting" | "done">("none");

  // Priority/Key Provinces states
  const [keyProvinces, setKeyProvinces] = useState<string[]>(["四川省", "浙江省", "福建省", "广东省"]);
  const [newProvinceInput, setNewProvinceInput] = useState("");
  const [auditFilter, setAuditFilter] = useState<"anomalies" | "priority_provinces">("anomalies");

  // WeChat Safety Broadcast and calling states
  const [showSafetyBroadcastDialog, setShowSafetyBroadcastDialog] = useState(false);
  const [safetyTargetStudent, setSafetyTargetStudent] = useState<any | null>(null);
  const [safetyWording, setSafetyWording] = useState("");
  const [safetySending, setSafetySending] = useState(false);
  const [safetySuccess, setSafetySuccess] = useState(false);

  const [showPhoneCallDialog, setShowPhoneCallDialog] = useState(false);
  const [phoneCallTargetStudent, setPhoneCallTargetStudent] = useState<any | null>(null);
  const [phoneCallTargetName, setPhoneCallTargetName] = useState("");
  const [phoneCallNumber, setPhoneCallNumber] = useState("");
  const [phoneDuration, setPhoneDuration] = useState(0);
  const [phoneStatus, setPhoneStatus] = useState<"ringing" | "connected" | "hungup">("ringing");
  const [phoneNotes, setPhoneNotes] = useState("");
  const [phoneSaveSuccess, setPhoneSaveSuccess] = useState(false);

  // Calculations for KPI Cards
  const totalStudents = 280; // Total cohort
  const submittedCount = students.filter(s => s.holidayReported).length + 236; // Seed plus simulated other 236 students
  const completionRate = Math.round((submittedCount / totalStudents) * 100);

  const highRiskCount = students.filter(s => s.riskLevel === "high").length + 3; // simulated additional 3 students
  const mediumRiskCount = students.filter(s => s.riskLevel === "medium").length + 9; // simulated additional 9 students
  
  // Count interviews completed in our session state
  const totalInterviewsCount = students.reduce((sum, s) => sum + s.careRecords.length, 0) + 5; // seed completed 5

  // Anomaly lists: Holiday info is submitted, but isAIVerified is false because of errors/warnings
  const anomaliesList = students.filter(s => s.holidayReported && s.holidayInfo && !s.holidayInfo.isAIVerified);

  // Match students going to priority provinces (keyProvinces filter)
  const priorityList = students.filter(s => {
    if (!s.holidayReported || !s.holidayInfo) return false;
    const dest = s.holidayInfo.destinationProvince || "";
    return keyProvinces.some(p => dest.includes(p) || p.includes(dest));
  });

  // Call Timer Effect
  React.useEffect(() => {
    let timer: any;
    if (showPhoneCallDialog && phoneStatus === "connected") {
      timer = setInterval(() => {
        setPhoneDuration(prev => prev + 1);
      }, 1000);
    } else {
      setPhoneDuration(0);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [showPhoneCallDialog, phoneStatus]);

  const handleTriggerPhoneCall = (student: Student, isParent: boolean) => {
    const contactName = isParent 
      ? `家长 (${student.holidayInfo?.emergencyContactRelation || "紧急联系人家长"})` 
      : `学生本人 (${student.name})`;
    const number = isParent 
      ? student.holidayInfo?.emergencyContactPhone || "" 
      : student.phone;

    setPhoneCallTargetStudent(student);
    setPhoneCallTargetName(contactName);
    setPhoneCallNumber(number);
    setPhoneStatus("ringing");
    setPhoneDuration(0);
    setPhoneNotes(isParent
      ? `针对 ${student.name} 前往防汛重点关注区（${student.holidayInfo?.destinationProvince || ""}${student.holidayInfo?.destinationCity || ""}），已成功连线家长配合做好学生在地洪涝地质避险防护。`
      : `针对 ${student.name} 的点对点安全避险连线。提醒其避开大暴雨滑坡山区、关注山洪，随时在微信端进行安全打卡。`
    );
    setShowPhoneCallDialog(true);
    setPhoneSaveSuccess(false);

    // Auto connect after 1.5s
    setTimeout(() => {
      setPhoneStatus("connected");
    }, 1500);
  };

  const handleSavePhoneCallRecord = () => {
    if (!phoneCallTargetStudent) return;
    setPhoneStatus("hungup");
    setPhoneSaveSuccess(true);

    // Register active care record to student Care logs!
    const newRecord: CareRecord = {
      id: "cr-phone-" + Date.now(),
      date: new Date().toISOString().split("T")[0],
      summary: `[防汛核实会商] 连线 ${phoneCallTargetName}。号码：${phoneCallNumber}。通联历时:${Math.floor(phoneDuration / 60)}分${phoneDuration % 60}秒。\n通话内容备案: ${phoneNotes}`,
      evaluation: "关注",
      nextSteps: "持续跟踪该生地质汛情气象，保持全校微信打卡态势监测。",
      referred: false
    };
    onAddCareRecord(phoneCallTargetStudent.id, newRecord);

    setTimeout(() => {
      setShowPhoneCallDialog(false);
      setPhoneSaveSuccess(false);
      setPhoneCallTargetStudent(null);
    }, 1500);
  };

  const handleTriggerSafetyBroadcast = (student: Student) => {
    setSafetyTargetStudent(student);
    const dest = student.holidayInfo?.destinationProvince || "";
    setSafetyWording(`【智辅去向安全告知】亲爱的${student.name}同学，系统显示你的暑期目的地（${dest}）近期处于国家重点地质灾害或气象汛期重点关注区。辅导员在此提醒你远离溪谷及山区，并请在接到此微信提示后立即进行微信“每日安全打卡”登记人身财产安全！祝假期平安愉悦。`);
    setShowSafetyBroadcastDialog(true);
    setSafetySending(false);
    setSafetySuccess(false);
  };

  const handleSendSafetyBroadcastSubmit = () => {
    setSafetySending(true);
    setTimeout(() => {
      setSafetySending(false);
      setSafetySuccess(true);
      setTimeout(() => {
        setShowSafetyBroadcastDialog(false);
        setSafetySuccess(false);
        setSafetyTargetStudent(null);
      }, 2000);
    }, 1200);
  };

  const handleGenerateHolidayReport = () => {
    setIsGeneratingHolidayReport(true);
    setGeneratingProgress(0);
    setGeneratingStepLabel("正在初始化去向统计编译引擎，读取班级 280 名在册学生基本数据库结构...");

    const steps = [
      { p: 15, label: "正在同步最新提报数据，拉取并去隐私化合并 280 名在册学生个人假期表单..." },
      { p: 40, label: "正在执行地理信息规范化清洗，矫正地名、省市文字偏差为部委一致名称与级别划分..." },
      { p: 65, label: "根据学工处硬性模板格式规范，统一出发、返校两项日期坐标格式为标准的（YYYY-MM-DD）..." },
      { p: 85, label: "去向类型匹配与分类：对分散的陈述流形式归集分类为标准（回家返乡、外地实习、本校留宿、出境考察等）..." },
      { p: 100, label: "✓ 去向大账统计规范校验 100% 通关！本学期报告已完成标准归档，支持导出、检索及直报。" }
    ];

    let currentStep = 0;
    const scrollTimer = setInterval(() => {
      setGeneratingProgress(prev => {
        const next = prev + 5;
        if (next >= 100) {
          clearInterval(scrollTimer);
          setIsGeneratingHolidayReport(false);
          setHasGeneratedCurrentReport(true);
          setSelectedHolidayReportId("active_2026_summer");
          return 100;
        }
        if (next >= steps[currentStep].p) {
          setGeneratingStepLabel(steps[currentStep].label);
          if (currentStep < steps.length - 1) {
            currentStep++;
          }
        }
        return next;
      });
    }, 100);
  };

  const testTriggerReminder = () => {
    // Collect count of unregistered students in our data bank
    const unsubmitted = students.filter(s => !s.holidayReported).length;
    setReminderTargetCount(unsubmitted);
    setReminderSuccessInfo(false);
    setShowReminderDialog(true);
  };

  const handleSendReminders = () => {
    setReminderLoading(true);
    setTimeout(() => {
      setReminderLoading(false);
      setReminderSuccessInfo(true);
      setTimeout(() => {
        setShowReminderDialog(false);
        setReminderSuccessInfo(false);
      }, 3000);
    }, 1500);
  };

  const handleTriggerKickback = async (student: any) => {
    setKickbackStudent(student);
    setShowKickbackDialog(true);
    setKickbackLoading(true);
    setKickbackWording("");
    setKickbackSuccess(false);

    try {
      const res = await fetch("/api/gemini/kickback-copy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentName: student.name,
          departureDate: student.holidayInfo?.departureDate || "",
          returnDate: student.holidayInfo?.returnDate || "",
          destinationProvince: student.holidayInfo?.destinationProvince || "",
          destinationCity: student.holidayInfo?.destinationCity || "",
          scenario: student.holidayInfo?.scenario || "home",
          aiWarnings: student.holidayInfo?.aiWarnings || []
        })
      });

      if (!res.ok) {
        throw new Error("HTTP error " + res.status);
      }

      const data = await res.json();
      setKickbackWording(data.text || "");
    } catch (e) {
      console.error("Failed to generate kickback with Gemini on server, fallback locally", e);
      // Fallback local rules-based string
      const studentName = student.name;
      const departureDate = student.holidayInfo?.departureDate || "";
      const returnDate = student.holidayInfo?.returnDate || "";
      const aiWarnings = student.holidayInfo?.aiWarnings || [];
      const warningsSummary = aiWarnings.length > 0 
        ? aiWarnings.join("；")
        : "存在出发和返校逻辑错乱、自留家长手机号或台账安全因子未校对";
      
      const fallbackText = `【智辅去向退回】亲爱的 ${studentName} 同学你好：

你在提报暑期假期去向时，系统自锁校验发现了以下硬伤阻碍或逻辑预警：
👉 ${warningsSummary}

这可能导致假期网格台账录入错误。请你在辅导员发起的整改期限内，直接在微信小程序“个人去向”端，重新核对出发时间（${departureDate}）、返校时间（${returnDate}）及预留的家长非同号电话。修正后再次提交。

假期安全是第一位，期待你顺利完成校对，并祝暑期愉快！`;
      setKickbackWording(fallbackText);
    } finally {
      setKickbackLoading(false);
    }
  };

  const handleConfirmKickbackSubmit = () => {
    setKickbackLoading(true);
    // Simulate Wechat push api
    setTimeout(() => {
      setKickbackLoading(false);
      setKickbackSuccess(true);
      // Wait and close
      setTimeout(() => {
        setShowKickbackDialog(false);
        setKickbackSuccess(false);
        setKickbackStudent(null);
      }, 2500);
    }, 1500);
  };

  // call server caring talk script API
  const handleGenerateCareScript = async (st: Student) => {
    setGenerateLoading(true);
    setCareScript("");
    try {
      const res = await fetch("/api/gemini/care", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentName: st.name,
          studentId: st.id,
          className: st.className,
          gpaChange: `${st.gpaLast} → ${st.gpaPredicted} (下滑${Math.round((st.gpaLast-st.gpaPredicted)/st.gpaLast*100)}%)`,
          midtermMath: st.mathMidterm,
          canteenSpendRatio: st.canteenSpendRatio,
          curfewsCount: st.nightCurfews,
          risks: st.riskReasons
        })
      });
      const data = await res.json();
      if (data && data.text) {
        setCareScript(data.text);
      }
    } catch (e) {
      console.error(e);
      setCareScript("生成失败，请检查网络接口或稍后再试。");
    } finally {
      setGenerateLoading(false);
    }
  };

  // Copy care script to clipboard
  const handleCopyScript = () => {
    navigator.clipboard.writeText(careScript);
    setCopiedSuccess(true);
    setTimeout(() => setCopiedSuccess(false), 2000);
  };

  // Submit Logger care record
  const handleSaveCareRecord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!careSummary.trim()) return;

    const newRecord: CareRecord = {
      id: "cr-" + Date.now(),
      date: new Date().toISOString().split("T")[0],
      summary: careSummary,
      evaluation: careEvaluation,
      nextSteps: careNextSteps,
      referred: careReferred
    };

    onAddCareRecord(selectedStudentId, newRecord);
    setCareSummary("");
    setCareNextSteps("");
    setCareReferred(false);
    
    setRecordSavedAlert(true);
    setTimeout(() => setRecordSavedAlert(false), 4000);
  };

  // call server generate report suggestions API
  const handleGenerateReportSuggestions = async () => {
    setReportSuggestionsLoading(true);
    try {
      const res = await fetch("/api/gemini/report-suggestions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          summary: {
            totalStudents: 280,
            completionRate: completionRate,
            totalHighRisk: highRiskCount,
            totalMediumRisk: mediumRiskCount,
            totalInterviews: totalInterviewsCount,
            aiPendingReview: anomaliesList.length
          }
        })
      });
      const data = await res.json();
      if (data && data.text) {
        setReportSuggestions(data.text);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setReportSuggestionsLoading(false);
    }
  };

  const handleUpdateReminderRule = (index: number, val: boolean) => {
    const updated = [...holidayConfig.reminderRules];
    updated[index].enabled = val;
    onUpdateHolidayConfig({
      ...holidayConfig,
      reminderRules: updated
    });
  };

  // Run initial call when entering "report" tab
  React.useEffect(() => {
    if (activeTab === "report" && !reportSuggestions) {
      handleGenerateReportSuggestions();
    }
  }, [activeTab]);

  return (
    <div className="space-y-6 text-gray-850 font-sans" id="counselor_workspace">
      
      {/* Top Professional Navigation for Counselors */}
      <div className="bg-white border border-gray-150 rounded-2xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-medium text-xs tracking-wider uppercase">
            Admin
          </div>
          <div>
            <h2 className="text-sm font-semibold text-gray-800 flex items-center gap-2">
              <span>Campus AI 智慧学工工作台 (辅导员端)</span>
              <button
                onClick={() => setShowRulesDialog(true)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[10px] font-bold bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 transition-all cursor-pointer shadow-sm shrink-0"
                title="点击调整学业等级偏离数、消费资助百分比及大门禁警戒指标值"
              >
                <Settings className="w-3.5 h-3.5 text-amber-600" />
                <span>校本规则网格参数配置</span>
              </button>
            </h2>
            <p className="text-[10px] text-gray-400 font-normal">宿防归并管理：计算机部级一卡通多维感知 / 22级许辅导 (280名在册)</p>
          </div>
        </div>

        {/* Tab Controls */}
        <div className="flex gap-1 bg-gray-50 p-1 rounded-xl border border-gray-100">
          {[
            { id: "kanban", label: "今日学情看板", icon: Activity },
            { id: "risk", label: "多维风险识别营", icon: Users },
            { id: "audit", label: `去向异常初核 (${anomaliesList.length})`, icon: AlertTriangle },
            { id: "report", label: "学情资助日常报告", icon: FileText },
            { id: "holiday_stats", label: "去向专项统计报告", icon: ClipboardList }
          ].map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  activeTab === tab.id
                    ? "bg-white text-indigo-600 shadow-sm font-semibold border border-gray-100"
                    : "text-gray-500 hover:text-gray-800"
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" /> {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TABS 1: KANBAN SCREEN */}
      {activeTab === "kanban" && (
        <div className="space-y-6">

          {/* MORNING WARNING DAILY ALERT BULLETIN */}
          <div className="bg-white rounded-2xl border border-indigo-150 shadow-sm overflow-hidden" id="morning_report_bulletin">
            <div className="bg-gradient-to-r from-indigo-50/70 to-indigo-50/20 px-6 py-4 border-b border-indigo-100 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-100 shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-bold text-gray-800">晨间预警日报</h3>
                    <span className="flex items-center gap-1 text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200/55 px-2 py-0.5 rounded-full font-semibold">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                      今日 08:00 已推送 (第112期)
                    </span>
                  </div>
                  <p className="text-[10px] text-gray-400 mt-0.5">每日由学工大脑全智能连通教务绩点、一卡通食堂及物理门禁设备，跑跑生成潜在关注与异常简报</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMorningReportExpanded(!morningReportExpanded)}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition-all cursor-pointer flex items-center gap-1 py-1 px-3 bg-indigo-50 hover:bg-indigo-100/60 rounded-xl"
              >
                {morningReportExpanded ? "收起简报" : "展开详细简报"}
              </button>
            </div>

            {morningReportExpanded && (
              <div className="p-6 space-y-6">
                
                {/* High Risk Cards (Show name, class, 2 signals, suggested operations) */}
                <div className="space-y-4">
                  <div className="pb-1 border-b border-dashed border-gray-150">
                    <span className="text-xs font-bold text-red-600 flex items-center gap-1">🔴 极高学情关怀与资助督促名单 ({students.filter(s => s.riskLevel === "high").length}人)</span>
                    <p className="text-[10px] text-gray-450 mt-0.5">高风险学生卡片展示：包含姓名、班级、核心异常信号（2条）与推荐建议操作</p>
                  </div>

                  {students.filter(s => s.riskLevel === "high").length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {students.filter(s => s.riskLevel === "high").map(student => {
                        const dropPct = Math.round(((student.gpaLast - student.gpaPredicted) / student.gpaLast) * 100);
                        const spendPct = Math.round(student.canteenSpendRatio * 100);
                        
                        // Exact Explainable Warning Reasons to display as core signals (Strictly 2 signals!)
                        const coreSignals = [];
                        if (dropPct >= gpaDropThreshold) {
                          coreSignals.push({
                            label: "GPA 骤降",
                            desc: `GPA 下滑度达 ${dropPct}%，当前学绩预测 ${student.gpaPredicted}（前学期 ${student.gpaLast}）`
                          });
                        }
                        if (spendPct < canteenSpendThreshold) {
                          coreSignals.push({
                            label: "伙食骤降",
                            desc: `就餐平均线偏离低达 ${spendPct}%，可能存在突发生活水平压力`
                          });
                        }
                        if (student.mathMidterm < mathScoreThreshold) {
                          coreSignals.push({
                            label: "挂科极危险",
                            desc: `核心必修常微分期中仅分值为 ${student.mathMidterm}分，期末挂科重修高危`
                          });
                        }
                        if (student.nightCurfews >= nightCurfewThreshold) {
                          coreSignals.push({
                            label: "深夜未归",
                            desc: `近期物理寝门刷卡晚归累计达 ${student.nightCurfews} 次，大门禁违归预警`
                          });
                        }

                        // Slice exactly 2 signals for user specification
                        const finalSignals = coreSignals.slice(0, 2);
                        if (finalSignals.length < 2) {
                          finalSignals.push({
                            label: "常态帮扶",
                            desc: `当前该生单项异常偏离在边缘波动，提示常态关注与谈心`
                          });
                        }

                        // Tailored Recommended Action
                        const actions = [];
                        if (dropPct >= gpaDropThreshold || student.mathMidterm < mathScoreThreshold) {
                          actions.push("联动数学任课教师或党员学霸开启1对1考前精准补差扶持");
                        }
                        if (spendPct < canteenSpendThreshold) {
                          actions.push("下发学校零点微爱餐饮隐形困难资助补贴(暖心汇卡)");
                        }
                        if (student.nightCurfews >= nightCurfewThreshold) {
                          actions.push("协同宿舍网宿管楼长、同层室长展开起居安全排查确认其身心波动");
                        }
                        const suggestedActionText = actions.length > 0 ? actions.join("；同时 ") : "深入引导至安全关怀档案中发起一对一眼对眼面谈";

                        return (
                          <div key={student.id} className="bg-red-50/5 hover:bg-red-50/10 transition-all rounded-2xl p-5 border border-red-150 flex flex-col justify-between gap-5 shadow-sm">
                            <div className="space-y-3.5">
                              {/* Student Identity and badge */}
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-gray-850 text-sm">{student.name}</span>
                                  <span className="text-[10px] bg-gray-100 text-gray-500 px-2 py-0.5 rounded border border-gray-200">{student.className}</span>
                                </div>
                                <span className="text-[10px] font-semibold text-red-600 bg-red-50 px-2.5 py-1 rounded-lg border border-red-200 flex items-center gap-1 select-none">
                                  <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping"></span>
                                  极高学情风险
                                </span>
                              </div>

                              {/* Signals segment: EXACTLY TWO LINES */}
                              <div className="space-y-2">
                                <span className="text-[10px] font-bold text-gray-400 block uppercase tracking-wider">晨间核心异常探针 (2条):</span>
                                <div className="space-y-2">
                                  {finalSignals.map((sig, sIdx) => (
                                    <div key={sIdx} className="flex gap-2.5 items-start text-xs bg-white p-2.5 rounded-xl border border-gray-100 shadow-3xs">
                                      <span className="bg-orange-50 text-orange-700 font-extrabold text-[9px] px-2 py-0.5 rounded border border-orange-200 shrink-0">
                                        {sig.label}
                                      </span>
                                      <span className="font-medium text-[11px] text-gray-600 leading-normal">{sig.desc}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>

                            {/* Recommendations block */}
                            <div className="bg-gray-50/50 p-4 rounded-xl border border-gray-100 flex flex-col gap-2">
                              <div className="flex items-center gap-1 text-indigo-700 font-bold text-xs select-none">
                                <Sparkles className="w-4 h-4 text-indigo-600" />
                                <span>建议处置操作行动：</span>
                              </div>
                              <p className="text-[11px] text-gray-600 font-semibold leading-relaxed">{suggestedActionText}</p>
                              
                              <div className="flex justify-end pt-2">
                                <button
                                  type="button"
                                  onClick={() => handleJumpToStudentRiskDetail(student.id)}
                                  className="text-[10.5px] font-bold bg-indigo-650 bg-indigo-600 hover:bg-indigo-700 hover:shadow-md hover:shadow-indigo-100 duration-150 text-white px-3.5 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1 shadow-sm"
                                >
                                  <span>立即一键谈心干预</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="bg-emerald-50/15 border border-dashed border-emerald-150 p-8 rounded-2xl text-center text-xs text-gray-400 font-medium">
                      🎉 恭喜！当前警戒指标规则下，没有任一学生触发高风险，各项指数一切运行优良。
                    </div>
                  )}
                </div>

                {/* Medium Risk tracking objects */}
                <div className="space-y-3 pt-2">
                  <div className="pb-1 border-b border-dashed border-gray-150">
                    <span className="text-xs font-bold text-amber-600 flex items-center gap-1">🟡 中度异常预警跟踪对象 ({students.filter(s => s.riskLevel === "medium").length}人)</span>
                    <p className="text-[10px] text-gray-450 mt-0.5">以紧凑列表形式呈现，支持一键查看详情，穿透精准导向个案谈话归档面板</p>
                  </div>

                  {students.filter(s => s.riskLevel === "medium").length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                      {students.filter(s => s.riskLevel === "medium").map(student => {
                        const dropPct = Math.round(((student.gpaLast - student.gpaPredicted) / student.gpaLast) * 100);
                        const spendPct = Math.round(student.canteenSpendRatio * 100);
                        
                        return (
                          <div key={student.id} className="bg-gray-50/50 hover:bg-gray-100 hover:border-gray-200 transition-all rounded-xl p-3.5 border border-gray-150 flex items-center justify-between gap-3 text-xs shadow-3xs">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-gray-800">{student.name}</span>
                                <span className="text-[9.5px] text-gray-450 font-normal">{student.className}</span>
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {dropPct >= gpaDropThreshold && <span className="text-[9px] bg-red-50 text-red-600 px-1.5 py-0.2 rounded border border-red-100">绩降</span>}
                                {spendPct < canteenSpendThreshold && <span className="text-[9px] bg-amber-50 text-amber-600 px-1.5 py-0.2 rounded border border-amber-100">餐低</span>}
                                {student.mathMidterm < mathScoreThreshold && <span className="text-[9px] bg-indigo-50 text-indigo-600 px-1.5 py-0.2 rounded border border-indigo-100">必挂</span>}
                                {student.nightCurfews >= nightCurfewThreshold && <span className="text-[9px] bg-slate-150 text-slate-600 px-1.5 py-0.2 rounded border border-slate-200">晚归</span>}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleJumpToStudentRiskDetail(student.id)}
                              className="bg-white hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-150 transition-all text-[10px] font-bold px-3 py-1.5 rounded-xl text-gray-500 cursor-pointer border border-gray-200 shadow-3xs"
                            >
                              一键查看详情
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="bg-gray-50/10 border border-dashed border-gray-150 p-6 rounded-2xl text-center text-xs text-gray-400 font-medium">
                      暂无需要跟踪的中水位风险学生。
                    </div>
                  )}
                </div>

              </div>
            )}
          </div>

          {/* Key Metric cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            
            <div 
              onClick={() => {
                document.getElementById("unsubmitted_list")?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              className="bg-white rounded-2xl p-5 border border-gray-150 shadow-sm flex items-center justify-between cursor-pointer hover:border-indigo-400 hover:shadow-md hover:-translate-y-0.5 active:scale-[0.99] transition-all duration-200"
              title="点击查看未填报学生名册"
            >
              <div>
                <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">暑假去向提报率</p>
                <h3 className="text-2xl font-bold text-indigo-600 mt-1">{completionRate}%</h3>
                <p className="text-xs text-gray-400 mt-0.5">已登记 {submittedCount} / 280 人</p>
              </div>
              <div className="w-12 h-12 rounded-full border-4 border-gray-100 border-t-indigo-600 flex items-center justify-center font-semibold text-xs text-indigo-600">
                {completionRate}%
              </div>
            </div>

            <div 
              onClick={() => {
                setActiveTab("risk");
                setRiskFilter("high");
                const firstHigh = students.find(s => s.riskLevel === "high");
                if (firstHigh) {
                  setSelectedStudentId(firstHigh.id);
                }
              }}
              className="bg-white rounded-2xl p-5 border border-gray-150 shadow-sm flex items-center justify-between cursor-pointer hover:border-red-400 hover:shadow-md hover:-translate-y-0.5 active:scale-[0.99] transition-all duration-200"
              title="点击跳转并筛选极高风险学生进行约谈关怀"
            >
              <div>
                <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">学业生活极高风险</p>
                <h3 className="text-2xl font-bold text-red-600 mt-1">{highRiskCount} 人</h3>
                <p className="text-xs text-gray-400 mt-0.5">较昨日 -1 (已约谈闭环)</p>
              </div>
              <div className="w-10 h-10 bg-red-50 text-red-600 rounded-xl flex items-center justify-center">
                <AlertCircle className="w-5 h-5" />
              </div>
            </div>

            <div 
              onClick={() => {
                setActiveTab("risk");
                setRiskFilter("medium");
                const firstMed = students.find(s => s.riskLevel === "medium");
                if (firstMed) {
                  setSelectedStudentId(firstMed.id);
                }
              }}
              className="bg-white rounded-2xl p-5 border border-gray-150 shadow-sm flex items-center justify-between cursor-pointer hover:border-amber-400 hover:shadow-md hover:-translate-y-0.5 active:scale-[0.99] transition-all duration-200"
              title="点击跳转并筛选中水位风险关注学生"
            >
              <div>
                <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">异度中风险关注</p>
                <h3 className="text-2xl font-bold text-amber-500 mt-1">{mediumRiskCount} 人</h3>
                <p className="text-xs text-gray-400 mt-0.5">欠学分与无故晚归警示合计</p>
              </div>
              <div className="w-10 h-10 bg-amber-50 text-amber-500 rounded-xl flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
            </div>

            <div 
              onClick={() => {
                setActiveTab("risk");
                setRiskFilter("completed");
                const firstComp = students.find(s => s.careRecords.length > 0);
                if (firstComp) {
                  setSelectedStudentId(firstComp.id);
                }
              }}
              className="bg-white rounded-2xl p-5 border border-gray-150 shadow-sm flex items-center justify-between cursor-pointer hover:border-emerald-400 hover:shadow-md hover:-translate-y-0.5 active:scale-[0.99] transition-all duration-200"
              title="点击跳转并筛选已开展关怀约谈记录名册"
            >
              <div>
                <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">温情干预约谈记录</p>
                <h3 className="text-2xl font-bold text-emerald-600 mt-1">{totalInterviewsCount} 人/次</h3>
                <p className="text-xs text-gray-400 mt-0.5">多维关怀本月 100% 达成</p>
              </div>
              <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center">
                <Heart className="w-5 h-5" />
              </div>
            </div>

          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Completion rates by academic class & dorm blocks */}
            <div className="lg:col-span-8 bg-white rounded-2xl p-6 border border-gray-150 shadow-sm space-y-6">
              <div>
                <h3 className="text-sm font-semibold text-gray-800">年级层班级去向完成进度监测</h3>
                <p className="text-xs text-gray-400 mt-0.5">精确定位未提报区间，辅助点对点校核工作进度</p>
              </div>

              {/* Progress bars */}
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs text-gray-600 font-medium mb-1">
                    <span>计算机 2202 班</span>
                    <span>94% (47/50人)</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                    <div className="bg-indigo-600 h-2 rounded-full" style={{ width: "94%" }}></div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs text-gray-600 font-medium mb-1">
                    <span>软件工程 2201 班</span>
                    <span>81% (39/48人)</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                    <div className="bg-indigo-600 h-2 rounded-full" style={{ width: "81%" }}></div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs text-gray-600 font-medium mb-1">
                    <span>网络工程 2201 班</span>
                    <span>85% (41/48人)</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                    <div className="bg-indigo-600 h-2 rounded-full" style={{ width: "85%" }}></div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs text-gray-600 font-medium mb-1">
                    <span>物联网工程 2202 班</span>
                    <span>72% (36/50人)</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                    <div className="bg-amber-500 h-2 rounded-full" style={{ width: "72%" }}></div>
                  </div>
                </div>
              </div>

              {/* Dormitory completion status */}
              <div className="pt-4 border-t border-gray-100 grid grid-cols-2 gap-4">
                <div className="bg-gray-50/50 rounded-xl p-4 border border-gray-100">
                  <h4 className="text-[11px] font-semibold text-gray-600 mb-1.5">南区高层宿舍完成状态</h4>
                  <div className="flex items-center gap-3">
                    <span className="text-lg font-bold text-gray-800">89%</span>
                    <span className="text-[10px] bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded font-medium border border-indigo-100/30">11舍及12舍良好</span>
                  </div>
                </div>
                <div className="bg-gray-50/50 rounded-xl p-4 border border-gray-100">
                  <h4 className="text-[11px] font-semibold text-gray-600 mb-1.5">北区常态楼宇女生楼完成状态</h4>
                  <div className="flex items-center gap-3">
                    <span className="text-lg font-bold text-gray-800">92%</span>
                    <span className="text-[10px] bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded font-medium border border-emerald-100/30">5舍已解决所有预警</span>
                  </div>
                </div>
              </div>

            </div>

            {/* Smart Reminder / Automatic rules Panel */}
            <div className="lg:col-span-4 bg-white rounded-2xl p-6 border border-gray-150 shadow-sm flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-sm font-semibold text-gray-800">智能催填与提醒规则设置</h3>
                    <p className="text-xs text-gray-400 mt-0.5">全天候机器人守护，减轻人工督促精力</p>
                  </div>
                  <Sparkles className="w-4 h-4 text-indigo-600" />
                </div>

                {/* Automation Rules */}
                <div className="space-y-3 pt-1">
                  {holidayConfig.reminderRules.map((rule, idx) => (
                    <div key={idx} className="flex items-center justify-between bg-gray-50/50 p-3 rounded-xl border border-gray-100">
                      <div className="text-xs text-gray-700">
                        <span className="font-semibold block text-gray-800">截止前 {rule.hoursBefore} 小时</span>
                        <span className="text-[9px] text-gray-400 block mt-0.5">推送渠道: {rule.channel === "wechat" ? "小程序订阅推送" : "短信保障"}</span>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input 
                          type="checkbox" 
                          checked={rule.enabled} 
                          onChange={(e) => handleUpdateReminderRule(idx, e.target.checked)}
                          className="sr-only peer animate-none cursor-pointer" 
                        />
                        <div className="w-8 h-4 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-indigo-600"></div>
                      </label>
                    </div>
                  ))}
                </div>
              </div>

              {/* Unregistered students action list */}
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={testTriggerReminder}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold py-2.5 px-4 rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4" /> 一键智能群发催填 (未提报者)
                </button>
                <p className="text-[10px] text-gray-400 text-center leading-relaxed">
                  系统过滤已填报或实习免审名册，精准向少数人投递，保障学生自尊心。
                </p>
              </div>

            </div>

          </div>

          {/* List of outstanding unsubmitted students */}
          <div className="bg-white rounded-2xl p-6 border border-gray-150 shadow-sm" id="unsubmitted_list">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-4">待完报离校去向学生名录 ({students.filter(s => !s.holidayReported).length}人)</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {students.filter(s => !s.holidayReported).map(student => (
                <div key={student.id} className="bg-gray-50/55 rounded-xl p-4 border border-gray-100 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold text-gray-850 block">{student.name}</span>
                    <span className="text-[10px] text-gray-400 block mt-0.5">{student.className}</span>
                  </div>
                  <button 
                    onClick={() => {
                      setReminderTargetCount(1);
                      setShowReminderDialog(true);
                    }}
                    className="text-[10px] bg-white border border-gray-200 hover:bg-indigo-50/50 hover:text-indigo-600 hover:border-indigo-150 font-medium px-2 py-1 rounded-lg transition-all text-gray-500 cursor-pointer"
                  >
                    叮嘱
                  </button>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

      {/* TABS 2: MULTI-DIMENSIONAL RISK EXPLORER & COUNSELING DESK */}
      {activeTab === "risk" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left panel: student crisis list with filters */}
          <div className="lg:col-span-4 bg-white rounded-2xl p-6 border border-gray-155 shadow-sm space-y-4">
            <div>
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-widest">学生综合安全档案系统</h3>
              <p className="text-[11px] text-gray-400 mt-0.5">跨教务一卡通门禁的多源风险主动挖掘</p>
            </div>

            {/* Filter tags (High, Medium, Low, Completed) */}
            <div className="grid grid-cols-2 gap-2 text-xs font-normal">
              {[
                { id: "all", label: "全部", count: students.length },
                { id: "high", label: "🔴 高预警", count: students.filter(s => s.riskLevel === "high").length },
                { id: "medium", label: "🟡 中预警", count: students.filter(s => s.riskLevel === "medium").length },
                { id: "completed", label: "🟢 已约谈干预", count: students.filter(s => s.careRecords.length > 0).length }
              ].map(opt => (
                <button
                  key={opt.id}
                  onClick={() => setRiskFilter(opt.id as any)}
                  className={`py-2 px-3 rounded-xl border text-left flex justify-between items-center transition-all cursor-pointer font-medium ${
                    riskFilter === opt.id
                      ? "bg-gray-900 text-white border-gray-900"
                      : "bg-gray-50 text-gray-600 border-gray-100 hover:bg-gray-100"
                  }`}
                >
                  <span>{opt.label}</span>
                  <span className={`text-[9px] px-1.5 py-0.5 rounded-full ${
                    riskFilter === opt.id ? "bg-gray-800 text-gray-200" : "bg-gray-200/60 text-gray-500"
                  }`}>{opt.count}</span>
                </button>
              ))}
            </div>

            {/* Student crisis cards selection */}
            <div className="space-y-2.5 overflow-y-auto max-h-[460px] pt-1">
              {students
                .filter(student => {
                  if (riskFilter === "all") return true;
                  if (riskFilter === "completed") return student.careRecords.length > 0;
                  return student.riskLevel === riskFilter;
                })
                .map(student => {
                  const isSelected = selectedStudentId === student.id;
                  return (
                    <button
                      key={student.id}
                      onClick={() => {
                        setSelectedStudentId(student.id);
                        setCareScript(""); // Clean script state so they can generate new for another student
                      }}
                      className={`w-full text-left p-3.5 rounded-xl border transition-all flex flex-col gap-1 cursor-pointer ${
                        isSelected
                          ? "bg-indigo-50/30 border-indigo-200 ring-2 ring-indigo-50"
                          : "bg-gray-50/40 border-gray-100 hover:bg-gray-50 hover:border-gray-250"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-xs text-gray-800">{student.name}</span>
                        <span className={`text-[9px] font-medium px-2 py-0.5 rounded ${
                          student.riskLevel === "high"
                            ? "bg-red-50 text-red-600 border border-red-100/50"
                            : student.riskLevel === "medium"
                            ? "bg-amber-50 text-amber-600 border border-amber-100/50"
                            : "bg-emerald-50 text-emerald-800 border border-emerald-100/50"
                        }`}>
                          {student.riskLevel === "high" ? "高预警" : student.riskLevel === "medium" ? "中预警" : "良好"}
                        </span>
                      </div>
                      <p className="text-[10px] text-gray-500 flex justify-between mt-1">
                        <span>{student.className}</span>
                        <span>一卡通餐降: {Math.round(student.canteenSpendRatio * 100)}%</span>
                      </p>
                    </button>
                  );
                })}
            </div>
          </div>

          {/* Right panel: Deep profile + AI caretalk generation + logs */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* Multi-Dimensional academic/consumption student canvas */}
            <div className="bg-white rounded-2xl p-6 border border-gray-155 shadow-sm space-y-6">
              
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-gray-100 text-indigo-600 flex items-center justify-center font-semibold text-base">
                    {currentStudent.name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-gray-850 flex items-center gap-2">
                      <span>{currentStudent.name}</span>
                      <span className="text-[10px] font-normal text-gray-400 bg-gray-50 px-2 py-0.5 rounded border border-gray-100">学号: {currentStudent.id}</span>
                    </h3>
                    <p className="text-[11px] text-gray-400 font-normal">本科学部班级：{currentStudent.className} · 宿舍寝室：{currentStudent.dormitory}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-xs font-medium text-gray-500">
                  <span>干预状态:</span>
                  <span className={`px-2 py-0.5 rounded font-medium text-[11px] ${
                    currentStudent.careRecords.length > 0 
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-100" 
                      : "bg-amber-50 text-amber-700 border border-amber-100"
                  }`}>
                    {currentStudent.careRecords.length > 0 ? "已记录谈心" : "待开展约谈关怀"}
                  </span>
                </div>
              </div>

              {/* Metrics grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                
                <div className="bg-gray-50/50 p-4 rounded-xl border border-gray-100">
                  <span className="text-[10px] text-gray-400 font-semibold block uppercase">排中绩点下滑预测</span>
                  <p className="text-base font-bold text-gray-800 mt-1">
                    {currentStudent.gpaLast} → <span className="text-red-500">{currentStudent.gpaPredicted}</span>
                  </p>
                  <span className="text-[9px] text-gray-400 block mt-1">幅度高位：{Math.round((currentStudent.gpaLast-currentStudent.gpaPredicted)/currentStudent.gpaLast*100)}%</span>
                </div>

                <div className="bg-gray-50/50 p-4 rounded-xl border border-gray-100">
                  <span className="text-[10px] text-gray-400 font-semibold block uppercase">常微分期中表现</span>
                  <p className={`text-base font-bold mt-1 ${currentStudent.mathMidterm < 60 ? "text-red-500" : "text-amber-500"}`}>
                    {currentStudent.mathMidterm} 分
                  </p>
                  <span className="text-[9px] text-gray-400 block mt-1">{currentStudent.mathMidterm < 60 ? "不及格, 期末挂科预警" : "过线及格边缘"}</span>
                </div>

                <div className="bg-gray-50/50 p-4 rounded-xl border border-gray-100">
                  <span className="text-[10px] text-gray-400 font-semibold block uppercase">一卡通校餐频度</span>
                  <p className="text-base font-bold text-gray-800 mt-1">
                    {Math.round(currentStudent.canteenSpendRatio * 100)}%
                  </p>
                  <span className="text-[9px] text-gray-400 block mt-1">餐饮月均: {Math.round(currentStudent.canteenAvgMonthly * currentStudent.canteenSpendRatio)}元</span>
                </div>

                <div className="bg-gray-50/50 p-4 rounded-xl border border-gray-100">
                  <span className="text-[10px] text-gray-400 font-semibold block uppercase">门禁晚归/未归累计</span>
                  <p className={`text-base font-bold mt-1 ${currentStudent.nightCurfews > 3 ? "text-red-500" : "text-gray-750"}`}>
                    {currentStudent.nightCurfews} 次
                  </p>
                  <span className="text-[9px] text-gray-400 block mt-1">最近15天内晚归频段</span>
                </div>

              </div>

              {/* Explicit triggers explanations */}
              <div className="bg-red-50/20 p-4 rounded-xl border border-red-100/60 space-y-1.5 text-left">
                <span className="text-xs font-semibold text-red-900 flex items-center gap-1">
                  <AlertTriangle className="w-4 h-4 text-red-650" /> 多源多维异常识别因子研判：
                </span>
                <ul className="list-disc pl-5 text-[11px] text-gray-600 space-y-1">
                  {currentStudent.riskReasons.length > 0 ? (
                    currentStudent.riskReasons.map((reason, idx) => (
                      <li key={idx} className="font-normal leading-relaxed">{reason}</li>
                    ))
                  ) : (
                    <li className="text-gray-400">目前该生多维探测指标良好，属日常帮扶关注区间。</li>
                  )}
                </ul>
              </div>

            </div>

            {/* AI Custom dialogue generator */}
            <div className="bg-white rounded-2xl p-6 border border-gray-155 shadow-sm space-y-4">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="text-sm font-semibold text-gray-850">AI 育人关怀谈心话术引导</h3>
                  <p className="text-xs text-gray-400 mt-0.5">从一卡通与学业压力切入，在不伤及学生自尊前提下温和深入沟通</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleGenerateCareScript(currentStudent)}
                  disabled={generateLoading}
                  className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-medium py-2 px-4 rounded-xl transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
                >
                  {generateLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> AI 构建关怀策略...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 text-indigo-200" /> 智能生成暖心词
                    </>
                  )}
                </button>
              </div>

              {/* Show care suggestion */}
              {careScript ? (
                <div className="bg-indigo-50/25 rounded-2xl p-5 border border-indigo-100 relative space-y-4">
                  
                  {/* Markdown container */}
                  <div className="text-xs text-indigo-950 font-normal whitespace-pre-wrap leading-relaxed max-h-[300px] overflow-y-auto">
                    {careScript}
                  </div>

                  <div className="flex items-center justify-between border-t border-indigo-100/50 pt-3">
                    <span className="text-[10px] text-gray-400">策略基于该生餐饮月支变动、晚归情况、考研期望、学籍情况自动生成。</span>
                    <button
                      type="button"
                      onClick={handleCopyScript}
                      className="text-xs text-indigo-600 font-medium hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" /> {copiedSuccess ? "已拷贝到剪贴板!" : "复制该约谈模板"}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="border border-dashed border-gray-100 rounded-xl p-8 text-center text-xs text-gray-400 bg-gray-50/20">
                  点击右上方“智能生成暖心词”按钮。小工具将利用 Gemini 模型与多维数据，提供一份保障隐私和德育科学要求的谈心指引与微爱资助方案。
                </div>
              )}
            </div>

            {/* Care counseling history logs list */}
            <div className="bg-white rounded-2xl p-6 border border-gray-155 shadow-sm space-y-4">
              <h3 className="text-xs font-semibold text-gray-800 uppercase tracking-widest pb-2 border-b border-gray-100">历次沟通记录与本次干预归档</h3>
              
              {currentStudent.careRecords.length > 0 ? (
                <div className="space-y-3">
                  {currentStudent.careRecords.map((record) => (
                    <div key={record.id} className="bg-gray-50/50 rounded-xl p-4 border border-gray-100 text-xs">
                      <div className="flex flex-wrap justify-between items-center gap-2 mb-2">
                        <span className="font-semibold text-gray-700 bg-white px-2 py-0.5 rounded border border-gray-100 text-[11px]">建档日期: {record.date}</span>
                        <div className="flex gap-2">
                          <span className="bg-indigo-50/60 text-indigo-700 border border-indigo-150/40 px-2 py-0.5 rounded font-semibold text-[10px]">心理及状态: {record.evaluation}</span>
                          {record.referred && <span className="bg-red-50 text-red-700 border border-red-100 px-2 py-0.5 rounded font-semibold text-[10px]">已发出转介中心协调单</span>}
                        </div>
                      </div>
                      <p className="text-gray-600 font-normal leading-relaxed">{record.summary}</p>
                      <div className="mt-2 text-[10px] text-gray-400">
                        <span className="font-semibold text-gray-500">下一步干预安排：</span>{record.nextSteps}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-gray-400 text-center py-4">未见历史约谈登记。辅导谈心支持全场景育人，帮助每一粒种子发芽成长。</p>
              )}

              {/* Log new Interview card */}
              <form onSubmit={handleSaveCareRecord} className="p-4 bg-gray-50/45 rounded-xl border border-gray-100 space-y-4">
                <h4 className="text-[11px] font-semibold text-gray-700">✍️ 登记本次线下约谈情况：</h4>
                
                <div className="space-y-1">
                  <label className="text-[10px] text-gray-500 block font-semibold">约谈纪要与资助要点 *</label>
                  <textarea
                    value={careSummary}
                    onChange={(e) => setCareSummary(e.target.value)}
                    placeholder="例如：在线下高教楼与该生谈心，确认期中失利系有些高数气馁。近期一卡通消费偏低是因为母亲周转不便，已当即开通学部零点爱心餐补并联系了挂科党员结对帮扶..."
                    className="w-full text-xs p-2.5 bg-white rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-100 min-h-[75px] text-gray-700"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] text-gray-500 block font-semibold">学生目前身心及精神状态评估 *</label>
                    <select
                      value={careEvaluation}
                      onChange={(e) => setCareEvaluation(e.target.value)}
                      className="w-full text-xs p-2 bg-white rounded-lg border border-gray-200 font-medium"
                    >
                      <option value="平稳">平稳状态</option>
                      <option value="好转">情绪有所好转</option>
                      <option value="焦虑">心理仍存焦虑/考研就业压抑</option>
                      <option value="消极">意志低落不爱言语</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-gray-500 block font-semibold">下一步跟进工作安排 *</label>
                    <input
                      type="text"
                      value={careNextSteps}
                      onChange={(e) => setCareNextSteps(e.target.value)}
                      placeholder="例：由同宿班委日常支持并侧面提醒其按时就餐"
                      className="w-full text-xs p-2 bg-white rounded-lg border border-gray-200 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between flex-wrap gap-3 pt-1">
                  <label className="flex items-center gap-2 text-xs font-normal text-gray-500">
                    <input
                      type="checkbox"
                      checked={careReferred}
                      onChange={(e) => setCareReferred(e.target.checked)}
                      className="rounded border-gray-200 h-3.5 w-3.5"
                    />
                    <span>直接将该个案上报学校心理干预中心评估转介</span>
                  </label>

                  <button
                    type="submit"
                    className="bg-gray-900 hover:bg-gray-800 text-white text-[11px] font-medium py-2 px-4 rounded-xl transition-all cursor-pointer"
                  >
                    保存并归档
                  </button>
                </div>

                {recordSavedAlert && (
                  <div className="bg-emerald-50 text-emerald-800 p-3 rounded-lg border border-emerald-100 text-xs font-medium text-center">
                    ✓ 约谈纪要成功归档该生历史个案。
                  </div>
                )}
              </form>
            </div>

          </div>

         </div>
       )}

      {/* TABS 3: AI HOLIDAY ANOMALY SECONDARY CHECK WORKSPACE */}
      {activeTab === "audit" && (
        <div className="bg-white rounded-2xl p-6 border border-gray-155 shadow-sm space-y-6">
          
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-gray-100">
            <div>
              <h3 className="text-sm font-semibold text-gray-800">AI 智能去向反洗与二次研判工作台</h3>
              <p className="text-xs text-gray-400 mt-0.5">
                结合自锁限制拦截与二次多维核验。支持辅导员预置防灾重点防范省区，突发天气时间点按图索骥，秒级定位关联学生派发防灾提示。
              </p>
            </div>
            
            <button
              type="button"
              onClick={() => {
                alert(`✓ 成功导出 [${auditFilter === "anomalies" ? "AI 研判待处理异常" : "重点关注省区离校去向"}] 紧急联络花名册 Excel 共计 ${
                  auditFilter === "anomalies" ? anomaliesList.length : priorityList.length
                } 名学生记录。`);
              }}
              className="bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 text-xs font-semibold py-2 px-3 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-gray-500" />
              <span>导出当前关联名单</span>
            </button>
          </div>

          {/* Configuration of Priority Provinces */}
          <div className="bg-slate-55/40 rounded-xl p-4 border border-slate-100/60 space-y-3">
            <div className="flex justify-between items-center flex-wrap gap-2">
              <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                <Settings className="w-4 h-4 text-indigo-600" />
                <span>辅导员突发事件管制：防汛/防灾「重点监测省区」配置</span>
              </span>
              <span className="text-[10px] text-gray-400 font-normal">用于台风、暴雨、地震发生时快速定位并在微端一对一通知</span>
            </div>

            {/* Tag lists */}
            <div className="flex flex-wrap items-center gap-2">
              {keyProvinces.map(prov => (
                <span
                  key={prov}
                  className="inline-flex items-center gap-1 bg-white border border-gray-200 text-xs text-gray-750 px-2.5 py-1 rounded-lg"
                >
                  <MapPin className="w-3 h-3 text-red-500" />
                  <span>{prov}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setKeyProvinces(keyProvinces.filter(p => p !== prov));
                    }}
                    className="text-gray-400 hover:text-red-500 ml-1 cursor-pointer"
                    title={`移除 ${prov}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}

              {/* Form to add tag */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const trimmed = newProvinceInput.trim();
                  if (!trimmed) return;
                  if (keyProvinces.includes(trimmed)) {
                    alert("该省份已在监测名单中");
                    setNewProvinceInput("");
                    return;
                  }
                  setKeyProvinces([...keyProvinces, trimmed]);
                  setNewProvinceInput("");
                }}
                className="flex items-center gap-1.5 ml-2"
              >
                <input
                  type="text"
                  value={newProvinceInput}
                  onChange={(e) => setNewProvinceInput(e.target.value)}
                  placeholder="加配省份，如: 云南省"
                  className="text-xs px-2.5 py-1 rounded-lg border border-gray-200 bg-white focus:outline-none focus:ring-1 focus:ring-indigo-200 w-36"
                />
                <button
                  type="submit"
                  className="bg-gray-800 hover:bg-gray-950 text-white p-1 rounded-lg transition-all cursor-pointer"
                  title="确认添加"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          </div>

          {/* Filtering Shifter Tab style */}
          <div className="flex border-b border-gray-100 gap-2">
            <button
              onClick={() => setAuditFilter("anomalies")}
              className={`pb-2.5 px-4 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
                auditFilter === "anomalies"
                  ? "border-indigo-600 text-indigo-600"
                  : "border-transparent text-gray-400 hover:text-gray-600"
              }`}
            >
              ⚠️ 待审核逻辑异常件 ({anomaliesList.length})
            </button>
            <button
              onClick={() => setAuditFilter("priority_provinces")}
              className={`pb-2.5 px-4 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
                auditFilter === "priority_provinces"
                  ? "border-indigo-600 text-indigo-600"
                  : "border-transparent text-gray-400 hover:text-gray-600"
              }`}
            >
              📍 重点关注省区去向名单 ({priorityList.length})
            </button>
          </div>

          {/* Render List based on filter */}
          {auditFilter === "anomalies" ? (
            anomaliesList.length > 0 ? (
              <div className="space-y-4">
                {anomaliesList.map(student => {
                  const h = student.holidayInfo!;
                  return (
                    <div key={student.id} className="bg-gray-50/50 rounded-2xl p-5 border border-gray-100 flex flex-col md:flex-row justify-between gap-5 relative overflow-hidden text-left">
                      
                      {/* Status accent side badge */}
                      <div className="absolute top-0 left-0 bottom-0 w-1 bg-amber-500"></div>

                      {/* Left: Info */}
                      <div className="space-y-3 pl-2 flex-1">
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-semibold text-gray-800">{student.name}</span>
                          <span className="text-[10px] text-gray-400 font-normal">学号: {student.id} | {student.className}</span>
                          <span className="bg-amber-50 text-amber-700 text-[10px] font-medium px-2 py-0.5 rounded border border-amber-100/40">待校核</span>
                        </div>

                        {/* Submitted detailed info */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-[11px] leading-relaxed text-gray-600">
                          <div>离校出发：<span className="font-medium text-gray-800">{h.departureDate}</span></div>
                          <div>返校报到：<span className="font-medium text-gray-800">{h.returnDate}</span></div>
                          <div>去向类型：<span className="font-medium text-gray-800">{h.scenario === "home" ? "回家" : h.scenario === "internship" ? "实习" : h.scenario === "stay" ? "在校留宿" : "出境考察"}</span></div>
                          <div>交通网络：<span className="font-medium text-gray-800">{h.transportation}</span></div>
                          {h.scenario !== "stay" && <div className="col-span-2">去向地址：<span className="font-medium text-gray-800">{h.destinationProvince} {h.destinationCity}</span></div>}
                          <div className="col-span-2">家长家庭电话：<span className="font-medium text-gray-800">{h.emergencyContactRelation || "亲属"} ({h.emergencyContactPhone})</span></div>
                        </div>

                        {/* Warnings explanation */}
                        <div className="p-3 bg-amber-50/40 rounded-xl border border-amber-100 text-[11px] text-amber-900 space-y-1 text-left">
                          <strong className="font-semibold flex items-center gap-1">
                            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 animate-bounce" /> AI 联动多源数据筛查告警因子：
                          </strong>
                          <ul className="list-disc pl-5 space-y-1 text-amber-850">
                            {h.aiWarnings.map((warn, wIdx) => <li key={wIdx} className="font-normal">{warn}</li>)}
                          </ul>
                        </div>
                      </div>

                      {/* Right: Actions */}
                      <div className="flex flex-row md:flex-col justify-end gap-2 shrink-0 md:w-36">
                        <button
                          onClick={() => onVerifyAnomaly(student.id)}
                          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-medium py-2 px-3 rounded-lg transition-all cursor-pointer"
                        >
                          已联系人工核准通过
                        </button>
                        <button
                          onClick={() => handleTriggerKickback(student)}
                          className="w-full bg-white hover:bg-gray-50 border border-gray-250 text-gray-750 text-[11px] font-medium py-2 px-3 rounded-lg transition-all cursor-pointer hover:border-indigo-400 hover:text-indigo-600 focus:outline-none"
                        >
                          微信一键打回限期改
                        </button>
                        <button
                          onClick={() => onMuteAnomaly(student.id)}
                          className="w-full bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-400 text-[11px] font-normal py-2 px-3 rounded-lg transition-all cursor-pointer"
                        >
                          备注免审核
                        </button>
                      </div>

                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="border border-dashed border-gray-100 rounded-xl p-12 text-center text-xs text-gray-400 bg-gray-50/20">
                ✓ 所有提交数据符合逻辑规则。当前无任何由 AI 捕获的日期倒排矛盾、失联自留手机号。
              </div>
            )
          ) : (
            priorityList.length > 0 ? (
              <div className="space-y-4">
                {priorityList.map(student => {
                  const h = student.holidayInfo!;
                  const isMatchInWarnings = h.aiWarnings.some(w => w.includes("防范") || w.includes("重点"));
                  return (
                    <div key={student.id} className="bg-gray-50/50 rounded-2xl p-5 border border-gray-100 flex flex-col md:flex-row justify-between gap-5 relative overflow-hidden text-left animate-fade-in">
                      
                      {/* Status accent side badge */}
                      <div className="absolute top-0 left-0 bottom-0 w-1 bg-red-400"></div>

                      {/* Left: Info */}
                      <div className="space-y-3 pl-2 flex-1">
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-semibold text-gray-800">{student.name}</span>
                          <span className="text-[10px] text-gray-400 font-normal">学号: {student.id} | {student.className}</span>
                          <span className="bg-red-50 text-red-700 text-[10px] font-semibold px-2 py-0.5 rounded border border-red-100/40">重点防汛关注</span>
                        </div>

                        {/* Submitted detailed info */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-[11px] leading-relaxed text-gray-600">
                          <div>离校出发：<span className="font-medium text-gray-800">{h.departureDate}</span></div>
                          <div>返校报到：<span className="font-medium text-gray-800">{h.returnDate}</span></div>
                          <div>去向类型：<span className="font-medium text-gray-800">{h.scenario === "home" ? "回家" : h.scenario === "internship" ? "实习" : h.scenario === "stay" ? "在校留宿" : "出境考察"}</span></div>
                          <div>交通网络：<span className="font-medium text-gray-800">{h.transportation}</span></div>
                          {h.scenario !== "stay" && (
                            <div className="col-span-2">
                              去向地址：
                              <span className="font-bold text-red-650 bg-red-55 px-1.5 py-0.5 rounded mr-1">
                                {h.destinationProvince}
                              </span>{" "}
                              <span className="font-medium text-gray-800">{h.destinationCity}</span>
                            </div>
                          )}
                          <div className="col-span-2">家长家庭电话：<span className="font-medium text-gray-800">{h.emergencyContactRelation || "亲属"} ({h.emergencyContactPhone})</span></div>
                        </div>

                        {/* Emergency context warning boxes */}
                        <div className="p-3 bg-red-50/20 rounded-xl border border-red-100 text-[11px] text-red-900 space-y-1">
                          <strong className="font-semibold flex items-center gap-1 text-red-750">
                            <AlertCircle className="w-4 h-4 shrink-0 text-red-600" /> 特急防汛防洪气象灾害监测预警：
                          </strong>
                          <p className="text-gray-600 font-normal leading-relaxed">
                            由于该生前去省份（<span className="font-semibold text-red-650">{h.destinationProvince}</span>）近期被辅导员配置在重点气象事件关注区，建议即刻发放防震、避雨避灾生存指引并在返校系统登记安全状态。
                          </p>
                        </div>
                      </div>

                      {/* Right: Actions */}
                      <div className="flex flex-row md:flex-col justify-end gap-2 shrink-0 md:w-36 text-center">
                        <button
                          type="button"
                          onClick={() => handleTriggerSafetyBroadcast(student)}
                          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-medium py-2 px-3 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 focus:outline-none"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>微信通知报安全</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTriggerPhoneCall(student, false)}
                          className="w-full bg-white hover:bg-gray-50 border border-gray-250 text-gray-750 text-[11px] font-medium py-2 px-3 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 focus:outline-none hover:border-indigo-400 hover:text-indigo-600"
                        >
                          <Phone className="w-3.5 h-3.5 text-indigo-500 animate-pulse" />
                          <span>连线学生本人</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTriggerPhoneCall(student, true)}
                          className="w-full bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-650 text-[11px] font-normal py-2 px-3 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 focus:outline-none hover:border-amber-400 hover:text-amber-700"
                        >
                          <Phone className="w-3.5 h-3.5 text-amber-500" />
                          <span>连线紧急联系人</span>
                        </button>
                      </div>

                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="border border-dashed border-gray-100 rounded-xl p-12 text-center text-xs text-gray-400 bg-gray-50/20">
                ✓ 暂无登记学生前往当前配置的重点监测省省份（{keyProvinces.join("、")}）。
              </div>
            )
          )}

        </div>
      )}

      {/* TABS 4: STANDARDIZED MONTHLY REPORT GENERATOR */}
      {activeTab === "report" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* Report visual sheet (like printed paper A4) */}
          <div className="lg:col-span-8 bg-white border border-gray-200 rounded-2xl shadow-sm p-8 relative space-y-6 max-h-[800px] overflow-y-auto">
            
            {/* Header watermarks */}
            <div className="absolute top-4 right-4 text-[9px] text-gray-300 font-normal border border-gray-100 px-2 py-0.5 tracking-wider leading-none">
              REPORT_REVISION_v11
            </div>

            {/* Simulated report header decor */}
            <div className="text-center space-y-2 border-b border-gray-100 pb-5">
              <span className="text-[10px] text-indigo-600 font-semibold bg-indigo-50 px-3 py-0.5 rounded-full uppercase tracking-wider">MONTHLY SCHOLASTIC REVIEW</span>
              <h1 className="text-lg font-semibold text-gray-800">2026学年度第二学期 班级学情诊断与困难生隐形帮扶报告</h1>
              <p className="text-[10px] text-gray-400 mt-1">呈送部门：省计算学部学工协调中心 · 统计基数：280 名在册学籍</p>
            </div>

            {/* 1. Overall stats review */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-gray-800 border-l-2 border-indigo-600 pl-2">一、整体在校异动水位与困难资助</h3>
              <div className="grid grid-cols-3 gap-2 bg-gray-50/50 p-4 rounded-xl text-xs text-gray-600 font-medium border border-gray-100">
                <div>日常在册学生：<span className="font-semibold text-gray-800">280 人 (100.0%)</span></div>
                <div>本月绩点下滑预测在册：<span className="font-semibold text-red-650">{highRiskCount} 人</span></div>
                <div>约谈闭环干预总率：<span className="font-semibold text-emerald-600">{totalInterviewsCount} 人/次</span></div>
              </div>
              <p className="text-[11px] text-gray-500 leading-relaxed font-normal">
                本月部级学情大局稳定。引入常微分偏科、晚未归门禁和一卡通月平均消耗偏离模型检测，共甄选出高预警学生 {highRiskCount} 人，中关注 {mediumRiskCount} 人。期中红线挂科学生多维辅导记录登记率一触达成。
              </p>
            </div>

            {/* 2. Scholastic care stats review */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-gray-800 border-l-2 border-indigo-600 pl-2">二、日常行为网格波动与一卡通暖心帮扶监视指标</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="bg-gray-50/30 rounded-lg p-3 border border-gray-100 text-center">
                  <span className="text-[10px] text-gray-400 block font-normal">日常宿舍网格点验率</span>
                  <span className="font-mono text-base font-semibold text-gray-800 block mt-1">99.4%</span>
                </div>
                <div className="bg-gray-50/30 rounded-lg p-3 border border-gray-100 text-center">
                  <span className="text-[10px] text-gray-400 block font-normal">餐饮水平中度偏离人数</span>
                  <span className="font-mono text-base font-semibold text-gray-800 block mt-1">2 人</span>
                </div>
                <div className="bg-gray-50/30 rounded-lg p-3 border border-gray-100 text-center">
                  <span className="text-[10px] text-gray-400 block font-normal">深夜未归门禁警告</span>
                  <span className="font-mono text-base font-semibold text-rose-500 block mt-1">{students.filter(s => s.nightCurfews > 3).length} 例 (中高度)</span>
                </div>
                <div className="bg-gray-50/30 rounded-lg p-3 border border-gray-100 text-center">
                  <span className="text-[10px] text-gray-400 block font-normal">心理健康排摸闭环率</span>
                  <span className="font-mono text-base font-semibold text-emerald-600 block mt-1">100%</span>
                </div>
              </div>
            </div>

            {/* 3. Crisis lists */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-gray-800 border-l-2 border-indigo-600 pl-2">三、高风险核心预警个案及重点谈心名单</h3>
              <div className="space-y-2">
                {students.filter(s => s.riskLevel === "high").map(st => (
                  <div key={st.id} className="border border-red-100/50 bg-red-50/20 rounded-xl p-3 text-[11px] text-gray-600 flex justify-between items-start gap-4">
                    <div className="space-y-1">
                      <span className="font-semibold text-gray-800 block">学生名: {st.name} ({st.id} · {st.className})</span>
                      <p className="leading-relaxed text-gray-500">【主要风险研判析要素】：{st.riskReasons.join("；")}</p>
                    </div>
                    <span className="bg-red-50 text-red-600 border border-red-100 text-[9px] px-2 py-0.5 rounded font-semibold shrink-0">多维叠加高预警</span>
                  </div>
                ))}
              </div>
            </div>

            {/* 4. Counselor highlights */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-gray-800 border-l-2 border-indigo-600 pl-2">四、育人辅导工作成效与温心方案亮点</h3>
              <div className="space-y-2 text-[11px] leading-relaxed text-gray-500 font-normal">
                <p>
                  1. **约谈按图索骥**：依托一卡通消费微降捕捉、常微分不及格不及格触发规则模型，本月精准温心约谈共 {totalInterviewsCount} 人次。
                </p>
                <p>
                  2. **零干扰隐形餐补**：对月均消费明显偏低困难生侧面细节关爱沟通，无感开通“常青藤隐形免费就餐卷”爱心资助，让每个孩子体面过冬避暑。
                </p>
              </div>
            </div>

            {/* 5. AI Generated dynamic counselor advice */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-gray-800 border-l-2 border-indigo-600 pl-2 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-indigo-600 animate-pulse" />
                <span>五、AI 基于本月综合学情推荐的下期辅导施策决策预判</span>
              </h3>

              {reportSuggestionsLoading ? (
                <div className="flex flex-col items-center justify-center py-10 space-y-2 text-xs text-gray-400">
                  <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                  <span>正在精准解析本月学生高风险多维数据，为您即刻制订对应管理方案策略...</span>
                </div>
              ) : (
                <div className="text-xs text-indigo-950 font-normal bg-indigo-50/20 rounded-xl p-5 border border-indigo-100/60 whitespace-pre-wrap leading-relaxed max-h-[300px] overflow-y-auto">
                  {reportSuggestions || "暂无建议。请切换别处再归。"}
                </div>
              )}
            </div>

          </div>

          {/* May Monthly Report action pane */}
          <div className="lg:col-span-4 bg-white rounded-2xl p-6 border border-gray-150 shadow-sm flex flex-col justify-between gap-8 h-fit">
            
            <div className="space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
                <ClipboardList className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-semibold text-gray-800">月度学情导出中心</h3>
              </div>

              <p className="text-xs text-gray-400 leading-relaxed font-normal">
                本报告内容结构完全贴合我校学工管理中心与辅导教务督办的工作模板。
              </p>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => alert("✓ 已顺利渲染符合部委与学院标准化精校排版的 Monthly_Care_Report.docx！保存于 Downloads 目下")}
                  className="w-full bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 text-xs font-medium py-2.5 px-4 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4 text-gray-500" /> 导出排盘 Word 文档
                </button>

                <button
                  type="button"
                  onClick={() => alert("✓ 已智能合并本班280名学生多重轨迹并去隐私化，保存为 Excel 表格。保存于 Downloads 目下")}
                  className="w-full bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 text-xs font-medium py-2.5 px-4 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4 text-gray-500" /> 导出全班多轨台账
                </button>
              </div>
            </div>

            <div className="space-y-3 pt-6 border-t border-gray-100">
              <button
                type="button"
                onClick={() => {
                  setReportCommitState("submitting");
                  setTimeout(() => {
                    setReportCommitState("done");
                  }, 2000);
                }}
                disabled={reportCommitState === "submitting"}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold py-3 px-4 rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                {reportCommitState === "submitting" ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> 正在向学院数据库中央大厅直报...
                  </>
                ) : reportCommitState === "done" ? (
                  <>
                    <CheckCircle className="w-4 h-4" /> 校委上报直报完成!
                  </>
                ) : (
                  <>
                    <Share2 className="w-4 h-4" /> 一键直报学校党委学工系统
                  </>
                )}
              </button>
              <p className="text-[10px] text-gray-450 text-center leading-relaxed">
                直报上行通过国密及防修篡改验证保护，符合校园教务管理红线标准。
              </p>
            </div>

          </div>

        </div>
      )}

      {/* TABS 5: STANDARDIZED HOLIDAY DEPARTURE & DESTINATION STATISTICS REPORT */}
      {activeTab === "holiday_stats" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-in">
          
          {/* LEFT OPTION BAR: RETROACTIVE SEARCH, PARAMETERS & ARCHIVAL LIST */}
          <div className="lg:col-span-4 bg-white rounded-2xl p-5 border border-gray-150 shadow-sm space-y-5 h-fit text-left">
            <div className="space-y-1.5 pb-3 border-b border-gray-100">
              <h3 className="text-sm font-semibold text-gray-800 flex items-center gap-1.5">
                <ClipboardList className="w-4.5 h-4.5 text-indigo-600 font-bold" />
                <span>去向统计历史归档检索</span>
              </h3>
              <p className="text-[11px] text-gray-400 leading-normal font-normal">
                检索并追溯任一学期在校生的放假安全离校、返乡、返校去向明细台账与直报存根。
              </p>
            </div>

            {/* Retroactive Search Filters */}
            <div className="space-y-3">
              <div className="space-y-1 text-left">
                <label className="text-[10px] font-bold text-gray-500 block uppercase tracking-wider">学期/学年度检索</label>
                <select
                  value={semesterFilter}
                  onChange={(e) => setSemesterFilter(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-150 text-gray-700 bg-white"
                >
                  <option value="all">显示全部学年度</option>
                  <option value="2026">2026学年度 (当前暑期)</option>
                  <option value="2025">2025学年度</option>
                </select>
              </div>

              <div className="space-y-1 text-left">
                <label className="text-[10px] font-bold text-gray-500 block uppercase tracking-wider">假期类型</label>
                <select
                  value={vacationTypeFilter}
                  onChange={(e) => setVacationTypeFilter(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-150 text-gray-700 bg-white"
                >
                  <option value="all">全部假期形式</option>
                  <option value="summer">暑假/暑期离校</option>
                  <option value="winter">寒假/春运返乡</option>
                </select>
              </div>
            </div>

            {/* Archive list cards */}
            <div className="space-y-2.5 pt-2">
              <label className="text-[10px] font-bold text-gray-500 block uppercase tracking-wider">归档报告选择列表 *</label>
              
              <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                {/* Active/Current Report Option */}
                {("2026".includes(semesterFilter === "all" ? "2026" : semesterFilter) && ("summer".includes(vacationTypeFilter === "all" ? "summer" : vacationTypeFilter))) && (
                  <button
                    type="button"
                    onClick={() => setSelectedHolidayReportId("active_2026_summer")}
                    className={`w-full text-left p-3 rounded-xl border transition-all flex items-start gap-2.5 cursor-pointer focus:outline-none ${
                      selectedHolidayReportId === "active_2026_summer"
                        ? "bg-indigo-50/50 border-indigo-200 shadow-sm"
                        : "bg-white border-gray-150 hover:bg-gray-50"
                    }`}
                  >
                    <div className={`p-2 rounded-xl mt-0.5 ${selectedHolidayReportId === "active_2026_summer" ? "bg-indigo-600 text-white animate-pulse" : "bg-gray-100 text-gray-500"}`}>
                      <ClipboardList className="w-4 h-4" />
                    </div>
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-bold text-gray-800">2026年暑期安全去向统计</span>
                        {!hasGeneratedCurrentReport ? (
                          <span className="text-[9px] bg-amber-50 text-amber-600 border border-amber-100 px-1.5 py-0.2 rounded font-semibold shrink-0">待生成</span>
                        ) : (
                          <span className="text-[9px] bg-emerald-50 text-emerald-600 border border-emerald-100 px-1.5 py-0.2 rounded font-semibold shrink-0">已归档</span>
                        )}
                      </div>
                      <p className="text-[10px] text-gray-450">学期: 2026学年度第二学期</p>
                      <p className="text-[9px] text-indigo-500 font-bold font-mono">基数: 280 在册 | 5大统计口径</p>
                    </div>
                  </button>
                )}

                {/* Prepopulated Archives */}
                {[
                  {
                    id: "archive_2025_winter",
                    semester: "2025",
                    type: "winter",
                    title: "2025年寒假返乡排查统计报告",
                    period: "2025学年度第一学期",
                    desc: "寒假/春运去向大账统计 (历史已归档)"
                  },
                  {
                    id: "archive_2025_summer",
                    semester: "2025",
                    type: "summer",
                    title: "2025年暑期离校去向统计报告",
                    period: "2024学年度第二学期",
                    desc: "暑假暑期去向大账统计 (历史已归档)"
                  }
                ]
                  .filter(item => {
                    const matchSem = semesterFilter === "all" || item.semester === semesterFilter;
                    const matchVac = vacationTypeFilter === "all" || item.type === vacationTypeFilter;
                    return matchSem && matchVac;
                  })
                  .map(item => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedHolidayReportId(item.id)}
                      className={`w-full text-left p-3 rounded-xl border transition-all flex items-start gap-2.5 cursor-pointer focus:outline-none ${
                        selectedHolidayReportId === item.id
                          ? "bg-gray-50 border-gray-350 shadow-sm"
                          : "bg-white border-gray-150 hover:bg-gray-50"
                      }`}
                    >
                      <div className={`p-2 rounded-xl mt-0.5 ${selectedHolidayReportId === item.id ? "bg-gray-700 text-white" : "bg-gray-100 text-gray-400"}`}>
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="space-y-0.5 text-left">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-bold text-gray-800">{item.title}</span>
                          <span className="text-[9px] bg-gray-100 text-gray-500 border border-gray-200 px-1.5 py-0.2 rounded font-normal font-mono">历史</span>
                        </div>
                        <p className="text-[10px] text-gray-450">学期: {item.period}</p>
                        <p className="text-[9px] text-gray-400 font-mono italic">{item.desc}</p>
                      </div>
                    </button>
                  ))}
              </div>
            </div>

            <div className="bg-amber-50/30 p-3 rounded-xl border border-amber-100/50 text-[10px] text-amber-900 leading-relaxed font-normal">
              <strong>💡 归档口径规范：</strong>根据学工规程，所有学生去向分类已被严格转为：回家返乡、外地专业实习、假期在校留宿、出境考察留学、其他变动等。地名一律经过省市二级清洗以消除口径差。
            </div>
          </div>

          {/* MAIN COLUMN: STATISTICS REPORT DISPLAY CONTAINER */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* 1. If currently showing generation button */}
            {selectedHolidayReportId === "active_2026_summer" && !hasGeneratedCurrentReport && (
              <div className="bg-white border border-gray-150 rounded-2xl p-10 text-center space-y-6 shadow-sm">
                
                {isGeneratingHolidayReport ? (
                  /* Loading / Generating Simulation State */
                  <div className="py-12 space-y-6 max-w-md mx-auto text-center">
                    <div className="relative inline-block">
                      <div className="w-20 h-20 rounded-full border-4 border-indigo-100 border-t-indigo-600 animate-spin flex items-center justify-center">
                        <span className="text-sm font-mono font-bold text-indigo-600">
                          {generatingProgress}%
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-sm font-bold text-gray-800 animate-pulse">
                        正在极速清洗并汇编假期去向统计报告...
                      </h4>
                      <p className="text-[11px] text-indigo-600 font-normal leading-relaxed min-h-[48px] px-4 font-mono select-none">
                        {generatingStepLabel}
                      </p>
                    </div>

                    {/* Progress tracking line */}
                    <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
                      <div 
                        className="bg-indigo-600 h-1.5 rounded-full transition-all duration-100" 
                        style={{ width: `${generatingProgress}%` }}
                      ></div>
                    </div>
                  </div>
                ) : (
                  /* Standard initial trigger state */
                  <div className="py-8 space-y-5 max-w-xl mx-auto text-center">
                    <div className="w-14 h-14 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto shadow-sm">
                      <Sparkles className="w-7 h-7" />
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-base font-bold text-gray-850">生成 2026学年度第二学期暑假学生暑期去向标准统计报告</h3>
                      <p className="text-xs text-gray-500 leading-relaxed max-w-sm mx-auto font-normal">
                        自动汇聚全班 280 名在册学籍的微端小程序报备、一卡通出校消费以及物理设备对齐结果，执行地名与日期的一键格式规范化并归档。
                      </p>
                    </div>

                    {/* Features checklist */}
                    <div className="grid grid-cols-3 gap-3 max-w-md mx-auto text-left text-[11px] font-medium text-gray-600 bg-gray-50 p-4 rounded-xl border border-gray-150">
                      <div className="flex items-center gap-1.5">
                        <CheckCircle className="w-4 h-4 text-indigo-600 shrink-0" />
                        <span>自动清洗拼写偏差</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <CheckCircle className="w-4 h-4 text-indigo-600 shrink-0" />
                        <span>日期 YYYY-MM-DD 规范</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <CheckCircle className="w-4 h-4 text-indigo-600 shrink-0" />
                        <span>去向自动分层对齐</span>
                      </div>
                    </div>

                    <div className="pt-4">
                      <button
                        type="button"
                        onClick={handleGenerateHolidayReport}
                        className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold cursor-pointer shadow-sm hover:shadow active:scale-98 transition-all flex items-center gap-2 mx-auto focus:outline-none"
                      >
                        <ClipboardList className="w-4.5 h-4.5" />
                        <span>一键生成学工处标准格式报告</span>
                      </button>
                      <p className="text-[10px] text-gray-400 mt-2.5">
                        无需任何手动填写，30秒内自动校准转换，消除辅导员口径差异。
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 2. Show Report Content if it is generated or selected */}
            {((selectedHolidayReportId === "active_2026_summer" && hasGeneratedCurrentReport) || selectedHolidayReportId !== "active_2026_summer") && (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 text-left">
                
                {/* Simulated A4 Paper Report Card */}
                <div className="md:col-span-8 bg-white border border-gray-200 rounded-2xl shadow-sm p-6 relative space-y-6 max-h-[850px] overflow-y-auto">
                  
                  {/* Watermark badge */}
                  <div className="absolute top-4 right-4 text-[9px] text-gray-300 font-mono tracking-wider border border-gray-100 px-2.5 py-0.5 leading-none">
                    STANDARD_FORM_v26_APPROVED
                  </div>

                  {/* Header Title Sheet */}
                  <div className="text-center space-y-2 border-b-2 border-red-200 pb-5 pt-2 text-center flex flex-col items-center">
                    <span className="text-[10px] font-bold text-red-650 bg-red-50 border border-red-200/50 px-3 py-0.5 rounded-full uppercase tracking-widest block w-fit">
                      学工部学生假期去向专项统计报告公卷
                    </span>
                    <h2 className="text-[15px] font-bold text-red-700 leading-normal tracking-tight text-center max-w-md mt-2">
                      {selectedHolidayReportId === "active_2026_summer" 
                        ? "2026年暑期计算学部学生离校安全与去向大账统计归类报告"
                        : selectedHolidayReportId === "archive_2025_winter"
                        ? "2025年寒假计算学部学生离校安全与去向大账统计归类报告"
                        : "2025年暑期计算学部学生离校安全与去向大账统计归类报告"}
                    </h2>
                    <p className="text-[10px] text-gray-450 font-normal leading-relaxed text-center block mt-1">
                      编制单位：计算学部学生事务中心 &nbsp;|&nbsp; 编制审核人：许辅导（280 名在册学籍基数）
                    </p>
                    <p className="text-[9px] text-gray-400">
                      数据清洗封存归档期: {selectedHolidayReportId === "active_2026_summer" ? "2026-06-13 23:59" : "历史密封归档"}
                    </p>
                  </div>

                  {/* Section 1: Metrics Overall */}
                  <div className="space-y-2.5 text-left">
                    <h3 className="text-xs font-bold text-gray-800 border-l-2 border-red-650 pl-2">
                      一、整体提报进度与学生假期核心去向分类归属指标（精密度对齐）
                    </h3>
                    
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                      <div className="bg-gray-50/50 p-2.5 rounded-xl border border-gray-100 text-center">
                        <span className="text-[9px] text-gray-400 block font-normal">在册填报完成率</span>
                        <span className="font-mono text-xs font-bold text-gray-800 block mt-0.5">
                          {selectedHolidayReportId === "active_2026_summer" 
                            ? `${(( (students.filter(s => s.holidayReported).length + 236) / 280) * 100).toFixed(1)}%`
                            : selectedHolidayReportId === "archive_2025_winter" ? "100.0%" : "99.2%"}
                        </span>
                        <span className="text-[8px] text-gray-300 block mt-0.5 font-normal">无任何统计口径漏洞</span>
                      </div>

                      <div className="bg-gray-50/50 p-2.5 rounded-xl border border-gray-100 text-center">
                        <span className="text-[9px] text-gray-400 block font-normal">回家返乡避暑人数</span>
                        <span className="font-mono text-xs font-bold text-gray-800 block mt-0.5">
                          {selectedHolidayReportId === "active_2026_summer"
                            ? `${students.filter(s => s.holidayReported && s.holidayInfo?.scenario === "home").length + 190}人`
                            : selectedHolidayReportId === "archive_2025_winter" ? "242人" : "220人"}
                        </span>
                        <span className="text-[8px] text-indigo-500 block">占比: {selectedHolidayReportId === "active_2026_summer" ? "~75%" : "86%"}</span>
                      </div>

                      <div className="bg-gray-50/50 p-2.5 rounded-xl border border-gray-100 text-center">
                        <span className="text-[9px] text-gray-400 block font-normal">宿防校内留自修数</span>
                        <span className="font-mono text-xs font-bold text-gray-800 block mt-0.5">
                          {selectedHolidayReportId === "active_2026_summer"
                            ? `${students.filter(s => s.holidayReported && s.holidayInfo?.scenario === "stay").length + 11}人`
                            : selectedHolidayReportId === "archive_2025_winter" ? "18人" : "15人"}
                        </span>
                        <span className="text-[8px] text-gray-400 block mt-0.5 font-normal">含假期网格自修备案</span>
                      </div>

                      <div className="bg-gray-50/50 p-2.5 rounded-xl border border-gray-100 text-center">
                        <span className="text-[9px] text-gray-400 block font-normal">预警极值安全干预</span>
                        <span className="font-mono text-xs font-bold text-rose-500 block mt-0.5 animate-pulse">
                          {selectedHolidayReportId === "active_2026_summer"
                            ? `${students.filter(s => s.holidayReported && s.holidayInfo?.aiWarnings && s.holidayInfo.aiWarnings.length > 0).length}人`
                            : "0人"}
                        </span>
                        <span className="text-[8px] text-rose-500 block">微信通知全部送达确认</span>
                      </div>
                    </div>

                    <p className="text-[11px] text-gray-500 leading-relaxed font-normal">
                      本级统计表格已依据学校学工处返乡辅导大账对齐。针对地理去向不合常理、回执前后自洽逻辑障碍等陈述进行了一揽子对点打回及重新填实（共转换消除不合口径字词 52 例，清零手动误录空白段 8 例）。
                    </p>
                  </div>

                  {/* Section 2: Standard Destination Geography lists */}
                  <div className="space-y-2.5 text-left">
                    <h3 className="text-xs font-bold text-gray-800 border-l-2 border-red-650 pl-2">
                      二、规范化地名去向列表统计底账（精细到省区及下属核心枢纽）
                    </h3>

                    <div className="bg-gray-50/30 p-3 rounded-xl border border-gray-100">
                      <table className="w-full text-xs text-left">
                        <thead>
                          <tr className="border-b border-gray-200 text-gray-400 text-[10px] font-bold">
                            <th className="pb-1.5 font-bold">目的地省级行政区</th>
                            <th className="pb-1.5 font-bold">已纠偏标准流向城市</th>
                            <th className="pb-1.5 text-right font-bold">标准分类归集数</th>
                            <th className="pb-1.5 text-right font-bold">去向占比 (%)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 text-gray-700">
                          {selectedHolidayReportId === "active_2026_summer" ? (
                            <>
                              <tr className="hover:bg-gray-50/45 text-[11px]">
                                <td className="py-2.5 font-semibold text-gray-900">浙江省</td>
                                <td className="py-2.5 text-gray-500">杭州市、宁波市、温州市、金华市</td>
                                <td className="py-2.5 text-right font-bold font-mono">132 人</td>
                                <td className="py-2.5 text-right font-mono text-gray-500">47.1%</td>
                              </tr>
                              <tr className="hover:bg-gray-50/45 text-[11px]">
                                <td className="py-2.5 font-semibold text-gray-900">江苏省</td>
                                <td className="py-2.5 text-gray-500">南京市、苏州市、无锡市、常州市</td>
                                <td className="py-2.5 text-right font-bold font-mono">75 人</td>
                                <td className="py-2.5 text-right font-mono text-gray-500">26.8%</td>
                              </tr>
                              <tr className="hover:bg-gray-50/45 text-[11px]">
                                <td className="py-2.5 font-semibold text-gray-900">四川省</td>
                                <td className="py-2.5 text-gray-500">成都市、阿坝藏族羌族自治州、绵阳市</td>
                                <td className="py-2.5 text-right font-bold font-mono">28 人</td>
                                <td className="py-2.5 text-right font-mono text-gray-500">10.0%</td>
                              </tr>
                              <tr className="hover:bg-gray-50/45 text-[11px]">
                                <td className="py-2.5 font-semibold text-gray-900">安徽省</td>
                                <td className="py-2.5 text-gray-500">合肥市、芜湖市、安庆市</td>
                                <td className="py-2.5 text-right font-bold font-mono">21 人</td>
                                <td className="py-2.5 text-right font-mono text-gray-500">7.5%</td>
                              </tr>
                            </>
                          ) : (
                            <>
                              <tr className="hover:bg-gray-50/45 text-[11px]">
                                <td className="py-2.5 font-semibold text-gray-900">浙江省</td>
                                <td className="py-2.5 text-gray-500">杭州市、嘉兴市、温州市</td>
                                <td className="py-2.5 text-right font-bold font-mono">124 人</td>
                                <td className="py-2.5 text-right font-mono text-gray-500">44.3%</td>
                              </tr>
                              <tr className="hover:bg-gray-50/45 text-[11px]">
                                <td className="py-2.5 font-semibold text-gray-900">江苏省</td>
                                <td className="py-2.5 text-gray-500">南京市、苏州市</td>
                                <td className="py-2.5 text-right font-bold font-mono">72 人</td>
                                <td className="py-2.5 text-right font-mono text-gray-500">25.7%</td>
                              </tr>
                            </>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Section 3: Appendix listing detailed standard itineraries */}
                  <div className="space-y-2.5 text-left">
                    <div className="flex justify-between items-center pb-1">
                      <h3 className="text-xs font-bold text-gray-800 border-l-2 border-red-650 pl-2">
                        三、2026年安全去向统一明细附表（按学工处标准格式统一排盘）
                      </h3>
                      <span className="text-[9px] bg-red-50 text-red-700 font-bold border border-red-100 px-2 py-0.5 rounded font-mono">
                        在册附表样例
                      </span>
                    </div>

                    <div className="bg-gray-50/30 border border-gray-150 rounded-xl overflow-hidden">
                      <div className="max-h-[350px] overflow-y-auto">
                        <table className="w-full text-[10px] text-left">
                          <thead className="bg-gray-50 text-gray-500 border-b border-gray-200 select-none">
                            <tr>
                              <th className="p-2.5 font-bold">学号</th>
                              <th className="p-2.5 font-bold">学生姓名</th>
                              <th className="p-2.5 font-bold">班级班组</th>
                              <th className="p-2.5 font-bold">标准分类去向</th>
                              <th className="p-2.5 font-bold">清洗后规范目的地</th>
                              <th className="p-2.5 font-mono font-bold">统一离校 / 返校区间</th>
                              <th className="p-2.5 text-center font-bold">业务状态</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100 text-gray-650 bg-white">
                            {selectedHolidayReportId === "active_2026_summer" ? (
                              students.map(s => {
                                const info = s.holidayInfo;
                                const isRep = s.holidayReported && info;
                                return (
                                  <tr key={s.id} className="hover:bg-slate-50/40 text-[11px]">
                                    <td className="p-2.5 font-mono text-gray-450">{s.id}</td>
                                    <td className="p-2.5 font-semibold text-gray-900">{s.name}</td>
                                    <td className="p-2.5 text-gray-500">{s.className}</td>
                                    <td className="p-2.5">
                                      {isRep ? (
                                        info.scenario === "home" ? (
                                          <span className="text-indigo-650 font-bold">回家返乡</span>
                                        ) : info.scenario === "internship" ? (
                                          <span className="text-emerald-700 font-bold font-medium">外地专业实习</span>
                                        ) : info.scenario === "stay" ? (
                                          <span className="text-amber-700 font-bold font-medium">假期留宿考研</span>
                                        ) : (
                                          <span className="text-purple-650 font-bold font-medium">出境考察留学</span>
                                        )
                                      ) : (
                                        <span className="text-gray-400">未提报</span>
                                      )}
                                    </td>
                                    <td className="p-2.5 text-gray-600 font-medium">
                                      {isRep ? `${info.destinationProvince} ${info.destinationCity}` : "—"}
                                    </td>
                                    <td className="p-2.5 font-mono text-[10px] text-gray-500">
                                      {isRep ? `${info.departureDate} 至 ${info.returnDate}` : "待呼叫登记"}
                                    </td>
                                    <td className="p-2.5 text-center">
                                      <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold ${
                                        isRep ? "bg-emerald-50 text-emerald-700 border border-emerald-150" : "bg-gray-100 text-gray-400 border border-gray-200"
                                      }`}>
                                        {isRep ? "清洗已审" : "待提报"}
                                      </span>
                                    </td>
                                  </tr>
                                );
                              })
                            ) : (
                              /* Historical Appendix rows */
                              [
                                { id: "20240101", name: "张伟", class: "计算机2202班", type: "回家返乡", dest: "浙江省 杭州市", date: "2025-01-15 至 2025-02-18", status: "标准归档" },
                                { id: "20240102", name: "王丽华", class: "计算机2202班", type: "回家返乡", dest: "江苏省 南京市", date: "2025-01-16 至 2025-02-19", status: "标准归档" },
                                { id: "20240103", name: "李明辉", class: "软件工程2201班", type: "外地专业实习", dest: "浙江省 宁波市", date: "2025-01-15 至 2025-02-20", status: "标准归档" },
                                { id: "20240104", name: "赵婧", class: "计算机2202班", type: "假期在校留宿", dest: "留在校内宿舍", date: "2025-01-17 至 2025-02-19", status: "标准归档" },
                              ].map((item, idx) => (
                                <tr key={idx} className="hover:bg-slate-50/40 text-[11px]">
                                  <td className="p-2.5 font-mono text-gray-400">{item.id}</td>
                                  <td className="p-2.5 font-semibold text-gray-800">{item.name}</td>
                                  <td className="p-2.5 text-gray-500">{item.class}</td>
                                  <td className="p-2.5 text-gray-650 font-bold">{item.type}</td>
                                  <td className="p-2.5 text-gray-600 font-medium">{item.dest}</td>
                                  <td className="p-2.5 font-mono text-[9px] text-gray-500">{item.date}</td>
                                  <td className="p-2.5 text-center">
                                    <span className="px-1.5 py-0.5 rounded text-[8px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                                      {item.status}
                                    </span>
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>

                </div>

                {/* RIGHT SIDEBAR ACTIONS PANEL FOR HOLIDAY STATS */}
                <div className="md:col-span-4 bg-white rounded-2xl p-5 border border-gray-150 shadow-sm flex flex-col justify-between gap-6 h-fit text-left">
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
                      <ClipboardList className="w-4 h-4 text-indigo-600" />
                      <h3 className="text-sm font-semibold text-gray-850">统计报告导出中心</h3>
                    </div>

                    <p className="text-xs text-gray-400 leading-relaxed font-normal">
                      本级假期大账已同步对存。报告样式完全通过学校党委学生工作部标准模板校准。
                    </p>

                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() => alert(`✓ 【格式规范化】成功导出符合教育部和学工处最高排盘标准 Word 的《${selectedHolidayReportId === "active_2026_summer" ? "2026年暑期" : "历史学期"}去向大账统计归类报告存根.docx》！`)}
                        className="w-full bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 text-xs font-semibold py-2.5 px-4 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer focus:outline-none hover:border-indigo-300 hover:text-indigo-600"
                      >
                        <Download className="w-4 h-4 text-gray-400 shrink-0" /> 导出排盘 Word 存根主档
                      </button>

                      <button
                        type="button"
                        onClick={() => alert(`✓ 【格式规范化】全量班级 280 名学籍假期去向标准表 Excel 格式对齐输出，所有空缺、地名拼法差异已被清洗规整。`)}
                        className="w-full bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 text-xs font-semibold py-2.5 px-4 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer focus:outline-none hover:border-indigo-300 hover:text-indigo-600"
                      >
                        <Download className="w-4 h-4 text-gray-400 shrink-0" /> 导出去向清洗大账 Excel
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3 pt-6 border-t border-gray-100">
                    <button
                      type="button"
                      onClick={() => {
                        setHolidayReportCommitState("submitting");
                        setTimeout(() => {
                          setHolidayReportCommitState("done");
                          alert("✓ 校委备案成功！安全去向大账报告已向省学委和学校党委直报归档。");
                        }, 1200);
                      }}
                      disabled={holidayReportCommitState === "submitting"}
                      className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-3.5 px-4 rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer focus:outline-none disabled:opacity-50"
                    >
                      {holidayReportCommitState === "submitting" ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" /> 数据同步安全直报中...
                        </>
                      ) : holidayReportCommitState === "done" ? (
                        <>
                          <CheckCircle className="w-4 h-4" /> 党委学工直报完成!
                        </>
                      ) : (
                        <>
                          <Share2 className="w-4 h-4" /> 直报学校党委学工大系统
                        </>
                      )}
                    </button>
                    <p className="text-[9px] text-gray-450 text-center leading-relaxed font-normal">
                      直报上行动作代表报告永久性归档，其内容将被自动锁定防止反复修改，符合教育部安全台账归档合规性。
                    </p>
                  </div>

                </div>

              </div>
            )}

          </div>

        </div>
      )}

      {/* POPUP: AUTOMATED REMINDER DIALOG */}
      {showReminderDialog && (
        <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white rounded-2xl border border-gray-150 max-w-lg w-full p-6 shadow-md space-y-4">
            
            <div>
              <h3 className="text-sm font-semibold text-gray-800 flex items-center gap-2">
                <Sparkles className="w-4.5 h-4.5 text-indigo-600" />
                <span>发出 AI 微信小程序点对点订阅群催</span>
              </h3>
              <p className="text-xs text-gray-400 mt-1">
                统计分析得出当下班级共有 <span className="text-indigo-600 font-semibold">{reminderTargetCount}</span> 位在册学生仍处于待登记状态。
              </p>
            </div>

            <div className="space-y-3 font-normal">
              <div className="space-y-1">
                <label className="text-[10px] text-gray-500 block font-semibold">微信卡片横幅醒目标题 *</label>
                <input
                  type="text"
                  value={customReminderTopic}
                  onChange={(e) => setCustomReminderTopic(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 text-gray-800 font-medium"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-gray-500 block font-semibold">微信推送消息文案话词句 (支持个人防误扰拦截) *</label>
                <textarea
                  value={customReminderWording}
                  onChange={(e) => setCustomReminderWording(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 min-h-[90px] text-gray-700 leading-relaxed"
                />
              </div>
            </div>

            {reminderSuccessInfo && (
              <div className="bg-emerald-50 text-emerald-800 p-3 rounded-lg border border-emerald-100 text-xs font-medium text-center">
                ✓ 微信微端消息已精准派送投教完毕！在港离校未报数将实时拉取变化。
              </div>
            )}

            <div className="flex md:justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowReminderDialog(false)}
                className="px-4 py-2 bg-gray-50 text-gray-600 border border-gray-200 text-xs font-semibold rounded-xl hover:bg-gray-100 cursor-pointer"
              >
                取消
              </button>

              <button
                type="button"
                onClick={handleSendReminders}
                disabled={reminderLoading || !customReminderWording.trim()}
                className="px-5 py-2 bg-indigo-600 text-white border border-indigo-600 text-xs font-semibold rounded-xl hover:bg-indigo-750 shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {reminderLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> 小程序网关投送中...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" /> 确认微信分发群催
                  </>
                )}
              </button>
            </div>

          </div>
        </div>
      )}

      {/* POPUP: AUTOMATED KICKBACK DIALOG */}
      {showKickbackDialog && kickbackStudent && (
        <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in animate-duration-200">
          <div className="bg-white rounded-2xl border border-gray-150 max-w-xl w-full p-6 shadow-xl space-y-4 relative overflow-hidden text-left">
            {/* Top Close Button */}
            <button
              onClick={() => {
                if (!kickbackLoading) {
                  setShowKickbackDialog(false);
                  setKickbackStudent(null);
                }
              }}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
              disabled={kickbackLoading}
            >
              <X className="w-5 h-5" />
            </button>

            {/* Header */}
            <div className="flex items-center gap-2.5 pb-2 border-b border-gray-100 text-left">
              <div className="p-2 bg-indigo-50 rounded-xl">
                <Sparkles className="w-5 h-5 text-indigo-600 animate-pulse" />
              </div>
              <div className="text-left">
                <h3 className="text-sm font-bold text-gray-800">智能 AI 去向错误驳回与限期整改文案</h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  学生填报不实/逻辑错乱：一键打回至学生微端，由 AI 生成兼具人文关怀与严肃整改话术的提醒。
                </p>
              </div>
            </div>

            {/* Student metadata snippet */}
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 bg-gray-50/70 p-3 rounded-xl border border-gray-100 text-xs text-left">
              <div className="text-left">
                <span className="text-gray-400 font-medium">受领学生名：</span>
                <span className="font-semibold text-gray-800">{kickbackStudent.name} ({kickbackStudent.className})</span>
              </div>
              <div className="text-left">
                <span className="text-gray-400 font-medium">目前去向类型：</span>
                <span className="font-semibold text-gray-800">
                  {kickbackStudent.holidayInfo?.scenario === "home" ? "回家" : kickbackStudent.holidayInfo?.scenario === "internship" ? "实习" : kickbackStudent.holidayInfo?.scenario === "stay" ? "暑期留校" : "出国/境"}
                </span>
              </div>
              <div className="col-span-2 text-left">
                <span className="text-gray-400 font-semibold block mb-0.5 text-amber-800">❌ AI 检测到的系统逻辑障碍或警告：</span>
                <ul className="list-disc pl-5 text-amber-900 leading-relaxed space-y-0.5">
                  {(kickbackStudent.holidayInfo?.aiWarnings || []).map((warn: string, idx: number) => (
                    <li key={idx} className="font-normal">{warn}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Configurations: Deadline and custom inputs */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
              <div className="space-y-1 text-left">
                <label className="text-[10px] text-gray-500 block font-bold uppercase tracking-wider">限期整改截至时间 *</label>
                <div className="flex gap-2.5">
                  <select
                    value={kickbackDeadline}
                    onChange={(e) => setKickbackDeadline(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-gray-200 bg-white font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-105 text-gray-800"
                  >
                    <option value="今日18:00前">今日 18:00 前</option>
                    <option value="今日22:00前">今日 22:00 前</option>
                    <option value="24小时内(明日此时前)">24 小时内 (明日此时前)</option>
                    <option value="48小时内后核销">48 小时内</option>
                    <option value="放假本周结束前完成补录">本周结束前完成</option>
                  </select>
                </div>
              </div>
              
              <div className="space-y-1 text-left">
                <label className="text-[10px] text-gray-500 block font-bold uppercase tracking-wider">快捷时间预订</label>
                <div className="flex gap-1.5 flex-wrap pt-0.5">
                  {["今日18:00前", "今日22:00前", "24小时内(明日此时前)"].map((dl) => (
                    <button
                      key={dl}
                      type="button"
                      onClick={() => setKickbackDeadline(dl)}
                      className={`text-[10px] px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                        kickbackDeadline === dl
                          ? "bg-indigo-50 border-indigo-200 text-indigo-700 font-semibold"
                          : "bg-white border-gray-200 text-gray-500 hover:bg-gray-50"
                      }`}
                    >
                      {dl === "24小时内(明日此时前)" ? "24小时" : dl.replace("前", "")}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* AI Generated text preview */}
            <div className="space-y-1 bg-white text-left">
              <div className="flex justify-between items-center">
                <label className="text-[10px] text-gray-500 block font-bold uppercase tracking-wider">
                  AI 生成的个人微端通知提醒话术 (辅导员可自由修改二次润色) *
                </label>
                {!kickbackWording && kickbackLoading && (
                  <span className="text-[10px] text-indigo-600 animate-pulse font-semibold flex items-center gap-1">
                    <Loader2 className="w-3 h-3 animate-spin" /> Gemini 大模型解析撰写中...
                  </span>
                )}
              </div>

              {kickbackLoading && !kickbackWording ? (
                <div className="w-full h-32 bg-slate-50/50 rounded-xl border border-dashed border-slate-100 flex items-center justify-center flex-col gap-2 p-4 text-center">
                  <Loader2 className="w-6 h-6 text-indigo-600 animate-spin" />
                  <p className="text-[11px] text-gray-400 font-sans">正在调用云端大语言模型，深度匹配学生问题编撰微端催改提示词...</p>
                </div>
              ) : (
                <textarea
                  value={kickbackWording}
                  onChange={(e) => setKickbackWording(e.target.value)}
                  placeholder="请输入通知话术或等待 AI 载入..."
                  className="w-full text-xs p-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 min-h-[140px] text-gray-700 leading-relaxed font-sans"
                />
              )}
            </div>

            {/* Success Prompt inside Modal */}
            {kickbackSuccess && (
              <div className="bg-emerald-50 text-emerald-800 p-3 rounded-xl border border-emerald-100 text-xs font-semibold text-left animate-fade-in flex items-center justify-center gap-1.5 shadow-sm">
                <span>✓ 微信打回提醒已成功一键分发投送！学生端系统已自动开启限期锁定编辑修改锁。期限为: <strong>{kickbackDeadline}</strong></span>
              </div>
            )}

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowKickbackDialog(false);
                  setKickbackStudent(null);
                }}
                disabled={kickbackLoading && !kickbackWording}
                className="px-4 py-2 bg-gray-50 text-gray-600 border border-gray-200 text-xs font-semibold rounded-xl hover:bg-gray-100 transition-all cursor-pointer disabled:opacity-50 font-sans"
              >
                取消
              </button>

              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(kickbackWording);
                  alert("AI 驳回文案已复制至剪贴板，您可以手动微信通知该同学。");
                }}
                disabled={!kickbackWording}
                className="px-4 py-2 bg-white text-gray-700 border border-gray-250 text-xs font-semibold rounded-xl hover:bg-gray-50 transition-all cursor-pointer disabled:opacity-50 font-sans"
              >
                仅复制文案
              </button>

              <button
                type="button"
                onClick={handleConfirmKickbackSubmit}
                disabled={kickbackLoading || !kickbackWording.trim() || kickbackSuccess}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-750 text-white text-xs font-semibold rounded-xl transition-all shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-50 font-sans"
              >
                {kickbackLoading && kickbackWording ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> 小程序分发中...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" /> 确认一键打回并微信推送
                  </>
                )}
              </button>
            </div>

          </div>
        </div>
      )}

      {/* POPUP: INTERACTIVE SAFETY BROADCAST DIALOG */}
      {showSafetyBroadcastDialog && safetyTargetStudent && (
        <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in animate-duration-200">
          <div className="bg-white rounded-2xl border border-gray-150 max-w-lg w-full p-6 shadow-xl space-y-4 relative text-left">
            {/* Close Button */}
            <button
              onClick={() => {
                if (!safetySending) {
                  setShowSafetyBroadcastDialog(false);
                  setSafetyTargetStudent(null);
                }
              }}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 cursor-pointer"
              disabled={safetySending}
            >
              <X className="w-5 h-5" />
            </button>

            {/* Header */}
            <div className="flex items-center gap-2.5 pb-2 border-b border-gray-100 text-left">
              <div className="p-2 bg-indigo-50 rounded-xl">
                <Send className="w-5 h-5 text-indigo-600" />
              </div>
              <div className="text-left">
                <h3 className="text-sm font-bold text-gray-800">微端防汛防洪安全气象提示推送</h3>
                <p className="text-xs text-gray-400 mt-0.5">针对重点关切省份气象警示区学生进行精准微信通知包安全提醒。</p>
              </div>
            </div>

            {/* Metadata Display */}
            <div className="bg-amber-50/20 p-3 rounded-xl border border-amber-100/50 text-xs text-amber-900 leading-relaxed text-left">
              <strong>🔔 汛情靶向提醒：</strong>学生 <span className="font-semibold text-gray-900">{safetyTargetStudent.name} ({safetyTargetStudent.className})</span> 登记前往江苏/浙江/阿坝等重点关注省区，当前处于汛期重点警戒级别。
            </div>

            {/* Safety Advisor Textarea */}
            <div className="space-y-1.5 text-left">
              <label className="text-[10px] text-gray-500 block font-bold uppercase tracking-wider">微信通知主体文案(可随意定制更改) *</label>
              <textarea
                value={safetyWording}
                onChange={(e) => setSafetyWording(e.target.value)}
                className="w-full text-xs p-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-450 min-h-[120px] text-gray-700 leading-relaxed font-sans"
                disabled={safetySending}
              />
            </div>

            {/* Success Prompt */}
            {safetySuccess && (
              <div className="bg-emerald-50 text-emerald-800 p-3 rounded-xl border border-emerald-100 text-xs font-semibold text-left flex items-center gap-1.5 animate-fade-in shadow-sm">
                <span>✓ 微信气象特急通知已秒级送击投递！已联动开启学生微端“每日一秒核验报安全”专项浮窗。</span>
              </div>
            )}

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  setShowSafetyBroadcastDialog(false);
                  setSafetyTargetStudent(null);
                }}
                disabled={safetySending}
                className="px-4 py-2 bg-gray-50 text-gray-600 border border-gray-200 text-xs font-semibold rounded-xl hover:bg-gray-100 cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleSendSafetyBroadcastSubmit}
                disabled={safetySending || !safetyWording.trim() || safetySuccess}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer shadow-sm disabled:opacity-50"
              >
                {safetySending ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> 安全广播发送中...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" /> 确认一键送达学生微端
                  </>
                )}
              </button>
            </div>

          </div>
        </div>
      )}

      {/* POPUP: INTERACTIVE SIMULATED MOBILE CALL OVERLAY */}
      {showPhoneCallDialog && phoneCallTargetStudent && (
        <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-slate-900 text-white rounded-3xl max-w-sm w-full p-6 shadow-2xl relative overflow-hidden border border-slate-800 text-center flex flex-col items-center space-y-6">
            
            {/* Top cell signal simulation bar */}
            <div className="w-full flex justify-between items-center text-slate-500 text-[10px] px-2 font-mono">
              <span>中国移动 5G</span>
              <span>100% 🔋</span>
            </div>

            {/* Call title header */}
            <div className="space-y-1">
              <span className="text-[10px] text-indigo-400 bg-indigo-950/80 px-2.5 py-1 rounded-full uppercase tracking-widest font-semibold border border-indigo-900">
                学工专线安全会商
              </span>
              <h4 className="text-lg font-bold tracking-tight text-white pt-2">正在通话联络中</h4>
            </div>

            {/* High-quality Caller Avatar Simulation */}
            <div className="relative">
              <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg relative z-10 animate-pulse border-4 border-slate-800">
                <Phone className="w-10 h-10 text-white animate-bounce" />
              </div>
              <div className="absolute inset-0 bg-indigo-500/20 rounded-full animate-ping scale-110"></div>
            </div>

            {/* Subscriber caller info */}
            <div className="space-y-1">
              <h3 className="text-base font-bold text-white">{phoneCallTargetName}</h3>
              <p className="text-xs text-slate-400 font-mono tracking-wider">{phoneCallNumber}</p>
              
              {/* Connected details ticker */}
              {phoneStatus === "ringing" && (
                <span className="text-xs text-amber-400 font-medium animate-pulse block">
                  🔔 正在外呼拨号呼叫中...
                </span>
              )}
              {phoneStatus === "connected" && (
                <div className="flex flex-col items-center gap-1 mt-1">
                  <span className="text-xs text-emerald-400 font-bold flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                    已接通 (会话安全通话中)
                  </span>
                  <span className="text-2xl font-mono font-semibold tracking-wider text-slate-200 mt-0.5">
                    {Math.floor(phoneDuration / 60).toString().padStart(2, "0")}:{(phoneDuration % 60).toString().padStart(2, "0")}
                  </span>
                </div>
              )}
              {phoneStatus === "hungup" && (
                <span className="text-xs text-red-400 font-semibold block">
                  📵 通话已挂断中...
                </span>
              )}
            </div>

            {/* Interactive Caller Notes Notebook */}
            <div className="w-full text-left space-y-1.5 bg-slate-950 p-4 rounded-2xl border border-slate-800">
              <label className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider flex items-center justify-between">
                <span>实时录入学工通话备忘笔记:</span>
                <span className="text-indigo-400 text-[9px] font-normal">保存后自动计入关怀台账</span>
              </label>
              <textarea
                value={phoneNotes}
                onChange={(e) => setPhoneNotes(e.target.value)}
                placeholder="请在此记录通话内容，如学生答复情况、紧急预备动作等..."
                className="w-full bg-slate-900 border border-slate-800 text-xs p-2.5 rounded-xl text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500 min-h-[90px] leading-relaxed resize-none"
              />
            </div>

            {/* Dynamic Success Tip */}
            {phoneSaveSuccess && (
              <div className="bg-emerald-900/50 p-3 rounded-xl border border-emerald-800/80 text-xs text-emerald-200 leading-normal text-left animate-fade-in w-full text-center font-medium">
                ✓ 通话记录已成功同步归档至学辅关怀随手记台账！
              </div>
            )}

            {/* Dial Control Buttons */}
            <div className="flex items-center gap-6 pt-2">
              {/* Red Hangup button */}
              <button
                type="button"
                onClick={() => {
                  setShowPhoneCallDialog(false);
                  setPhoneCallTargetStudent(null);
                }}
                className="w-14 h-14 bg-red-600 hover:bg-red-700 duration-200 rounded-full flex items-center justify-center cursor-pointer shadow-lg hover:scale-105 active:scale-95 transition-all text-white border border-red-500/30"
                title="关闭且不保存"
              >
                <X className="w-6 h-6" />
              </button>

              {/* Green Confirm Record Save button */}
              {phoneStatus === "connected" && (
                <button
                  type="button"
                  onClick={handleSavePhoneCallRecord}
                  disabled={phoneSaveSuccess}
                  className="px-6 py-3.5 bg-emerald-600 hover:bg-emerald-700 duration-200 rounded-full flex items-center gap-2 cursor-pointer shadow-lg hover:scale-105 active:scale-95 transition-all text-white text-xs font-bold border border-emerald-500/30"
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>挂断并保存台账记录</span>
                </button>
              )}
            </div>

          </div>
        </div>
      )}

      {/* POPUP: RULE THRESHOLD SETTINGS DIALOG */}
      {showRulesDialog && (
        <div className="fixed inset-0 bg-gray-950/40 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fade-in" id="rule_thresholds_modal">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-gray-150 flex flex-col space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div className="flex items-center gap-2">
                <Settings className="w-5 h-5 text-indigo-600" />
                <div>
                  <h4 className="text-sm font-bold text-gray-800">校本多维预警判定规则参数微调</h4>
                  <p className="text-[10px] text-gray-400">学工处/学辅可随学校德育、资助、考研管理政策灵活调整各项传感器预警阈值</p>
                </div>
              </div>
              <button 
                onClick={() => setShowRulesDialog(false)}
                className="w-7 h-7 rounded-full text-gray-400 hover:bg-gray-100 hover:text-gray-750 flex items-center justify-center transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Rule Sliders / Inputs */}
            <div className="space-y-4 py-2 text-left">
              
              {/* Rules 1: GPA Predict Drop */}
              <div className="space-y-1.5 bg-gray-50/50 p-3.5 rounded-xl border border-gray-100">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-gray-700">1. 学期绩点预测下滑阈值 (%)</label>
                  <span className="text-xs font-mono font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">{gpaDropThreshold}%</span>
                </div>
                <p className="text-[10px] text-gray-400 leading-normal">当预测绩点较上学期实际绩点下滑幅度达到此百分比时，系统标定并输出「绩点下滑」异常预警判定，而非黑盒输出。</p>
                <div className="flex items-center gap-3 pt-1">
                  <span className="text-[10px] text-gray-400">5%</span>
                  <input 
                    type="range" 
                    min="5" 
                    max="30" 
                    value={gpaDropThreshold}
                    onChange={(e) => setGpaDropThreshold(parseInt(e.target.value, 10))}
                    className="flex-1 accent-indigo-600 h-1 bg-gray-200 rounded-lg cursor-pointer animate-none"
                  />
                  <span className="text-[10px] text-gray-400">30%</span>
                </div>
              </div>

              {/* Rules 2: Canteen Spend Ratio */}
              <div className="space-y-1.5 bg-gray-50/50 p-3.5 rounded-xl border border-gray-100">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-gray-700">2. 一卡通食堂就餐偏离警戒值 (%)</label>
                  <span className="text-xs font-mono font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded border border-amber-100">{canteenSpendThreshold}%</span>
                </div>
                <p className="text-[10px] text-gray-400 leading-normal">就餐偏向总额低于历史常态均值的该百分比，说明有隐性贫困、校外兼职或社交受挫异样，智能触发学校资助预警。</p>
                <div className="flex items-center gap-3 pt-1">
                  <span className="text-[10px] text-gray-400">20%</span>
                  <input 
                    type="range" 
                    min="20" 
                    max="80" 
                    value={canteenSpendThreshold}
                    onChange={(e) => setCanteenSpendThreshold(parseInt(e.target.value, 10))}
                    className="flex-1 accent-amber-500 h-1 bg-gray-200 rounded-lg cursor-pointer animate-none"
                  />
                  <span className="text-[10px] text-gray-400">80%</span>
                </div>
              </div>

              {/* Rules 3: Math Midterm Fail Line */}
              <div className="space-y-1.5 bg-gray-50/50 p-3.5 rounded-xl border border-gray-100">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-gray-700">3. 高等数学等核心挂科警告分数线 (分)</label>
                  <span className="text-xs font-mono font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded border border-red-100">{mathScoreThreshold} 分</span>
                </div>
                <p className="text-[10px] text-gray-400 leading-normal">高等数学期中或专业高落差分数。低于此界值时，视为学术濒危，提示极高期末挂科补考重修风险。</p>
                <div className="flex items-center gap-3 pt-1">
                  <span className="text-[10px] text-gray-400">50分</span>
                  <input 
                    type="range" 
                    min="50" 
                    max="90" 
                    value={mathScoreThreshold}
                    onChange={(e) => setMathScoreThreshold(parseInt(e.target.value, 10))}
                    className="flex-1 accent-red-600 h-1 bg-gray-200 rounded-lg cursor-pointer animate-none"
                  />
                  <span className="text-[10px] text-gray-400">90分</span>
                </div>
              </div>

              {/* Rules 4: Night Curfews number */}
              <div className="space-y-1.5 bg-gray-50/50 p-3.5 rounded-xl border border-gray-100">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-gray-700">4. 深归宿舍门禁计次警告线 (次)</label>
                  <span className="text-xs font-mono font-bold text-slate-700 bg-gray-100 px-2 py-0.5 rounded border border-gray-250">{nightCurfewThreshold} 次</span>
                </div>
                <p className="text-[10px] text-gray-400 leading-normal">深夜23:30后大门禁回宿舍报警触发。在册近期累计晚归次数上限，超限说明作息或身心波动巨大。</p>
                <div className="flex items-center gap-3 pt-1">
                  <span className="text-[10px] text-gray-400">1次</span>
                  <input 
                    type="range" 
                    min="1" 
                    max="10" 
                    value={nightCurfewThreshold}
                    onChange={(e) => setNightCurfewThreshold(parseInt(e.target.value, 10))}
                    className="flex-1 accent-slate-700 h-1 bg-gray-200 rounded-lg cursor-pointer animate-none"
                  />
                  <span className="text-[10px] text-gray-400">10次</span>
                </div>
              </div>

            </div>

            {/* Success Prompt Toast */}
            {rulesSaveSuccess && (
              <div className="bg-emerald-50 text-emerald-800 p-2.5 rounded-lg border border-emerald-150 text-[11px] text-center font-medium animate-fade-in select-none">
                ✓ 完报重新对齐：已计算全班280名在校学生，态势指标、预警卡片与说明原因已实时更新！
              </div>
            )}

            {/* Footer Buttons */}
            <div className="flex items-center justify-between pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={() => {
                  setGpaDropThreshold(15);
                  setCanteenSpendThreshold(50);
                  setMathScoreThreshold(60);
                  setNightCurfewThreshold(3);
                  setRulesSaveSuccess(true);
                  setTimeout(() => setRulesSaveSuccess(false), 2000);
                }}
                className="text-xs text-gray-500 hover:text-red-500 underline transition cursor-pointer"
              >
                默认出厂判定值
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowRulesDialog(false)}
                  className="px-4 py-2 bg-gray-50 text-gray-600 border border-gray-200 text-xs font-semibold rounded-xl hover:bg-gray-100 cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={() => {
                    localStorage.setItem("threshold_gpa_drop", gpaDropThreshold.toString());
                    localStorage.setItem("threshold_canteen_spend", canteenSpendThreshold.toString());
                    localStorage.setItem("threshold_night_curfew", nightCurfewThreshold.toString());
                    localStorage.setItem("threshold_math_score", mathScoreThreshold.toString());
                    setRulesSaveSuccess(true);
                    setTimeout(() => {
                      setRulesSaveSuccess(false);
                      setShowRulesDialog(false);
                    }, 1000);
                  }}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1 cursor-pointer shadow-sm shadow-indigo-100/40"
                >
                  确认微调并重跑应用
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
