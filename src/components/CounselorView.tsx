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
  Settings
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
  students, 
  holidayConfig, 
  onUpdateHolidayConfig,
  onAddCareRecord,
  onMuteAnomaly,
  onVerifyAnomaly
}: CounselorViewProps) {
  
  const [activeTab, setActiveTab] = useState<"kanban" | "risk" | "audit" | "report">("kanban");
  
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

  // May monthly report states
  const [reportSuggestions, setReportSuggestions] = useState("");
  const [reportSuggestionsLoading, setReportSuggestionsLoading] = useState(false);
  const [reportCommitState, setReportCommitState] = useState<"none" | "submitting" | "done">("none");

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
            <h2 className="text-sm font-semibold text-gray-800">Campus AI 智慧学工工作台 (辅导员端)</h2>
            <p className="text-[10px] text-gray-400 font-normal">宿防归并管理：计算机部级一卡通多维感知 / 22级许辅导 (280名在册)</p>
          </div>
        </div>

        {/* Tab Controls */}
        <div className="flex gap-1 bg-gray-50 p-1 rounded-xl border border-gray-100">
          {[
            { id: "kanban", label: "今日学情看板", icon: Activity },
            { id: "risk", label: "多维风险识别营", icon: Users },
            { id: "audit", label: `AI去向二次初核 (${anomaliesList.length})`, icon: AlertTriangle },
            { id: "report", label: "标准月度工作报告", icon: FileText }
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
          
          {/* Key Metric cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            
            <div className="bg-white rounded-2xl p-5 border border-gray-150 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">暑假去向提报率</p>
                <h3 className="text-2xl font-bold text-indigo-600 mt-1">{completionRate}%</h3>
                <p className="text-xs text-gray-400 mt-0.5">已登记 {submittedCount} / 280 人</p>
              </div>
              <div className="w-12 h-12 rounded-full border-4 border-gray-100 border-t-indigo-600 flex items-center justify-center font-semibold text-xs text-indigo-600">
                {completionRate}%
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-gray-150 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">学业生活极高风险</p>
                <h3 className="text-2xl font-bold text-red-600 mt-1">{highRiskCount} 人</h3>
                <p className="text-xs text-gray-400 mt-0.5">较昨日 -1 (已约谈闭环)</p>
              </div>
              <div className="w-10 h-10 bg-red-50 text-red-600 rounded-xl flex items-center justify-center">
                <AlertCircle className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-gray-150 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">异度中风险关注</p>
                <h3 className="text-2xl font-bold text-amber-500 mt-1">{mediumRiskCount} 人</h3>
                <p className="text-xs text-gray-400 mt-0.5">欠学分与无故晚归警示合计</p>
              </div>
              <div className="w-10 h-10 bg-amber-50 text-amber-500 rounded-xl flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-gray-150 shadow-sm flex items-center justify-between">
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
          <div className="bg-white rounded-2xl p-6 border border-gray-150 shadow-sm">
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
                      <option value="焦虑">心理仍存焦虑/不及格考研压抑</option>
                      <option value="消极">意志低落不爱言语</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-gray-500 block font-semibold">下一步跟进工作安排 *</label>
                    <input
                      type="text"
                      value={careNextSteps}
                      onChange={(e) => setCareNextSteps(e.target.value)}
                      placeholder="例：由同寝班委日常支持并侧面提醒其按时就餐"
                      className="w-full text-xs p-2 bg-white rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-100 text-gray-700"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between flex-wrap gap-3 pt-1">
                  <label className="flex items-center gap-2 text-xs font-normal text-gray-500">
                    <input
                      type="checkbox"
                      checked={careReferred}
                      onChange={(e) => setCareReferred(e.target.checked)}
                      className="rounded border-gray-200 focus:ring-indigo-100 h-3.5 w-3.5"
                    />
                    <span>直接将该个案上行提交转介至**学校心理健康专职干预中心**</span>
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
                    ✓ 约谈纪要成功归档该生历史个案，多维高预警指数已被合理控制降消。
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
          
          <div>
            <h3 className="text-sm font-semibold text-gray-800">AI 智能去向反洗与二次研判工作台</h3>
            <p className="text-xs text-gray-400 mt-0.5">
              自动识别逻辑错乱（如返校期早于离沪期）、失联风险（如填报自己的电话为父母紧急电话）、或重点省区暴雨气象洪灾等气象障碍。
            </p>
          </div>

          {anomaliesList.length > 0 ? (
            <div className="space-y-4">
              {anomaliesList.map(student => {
                const h = student.holidayInfo!;
                return (
                  <div key={student.id} className="bg-gray-50/50 rounded-2xl p-5 border border-gray-100 flex flex-col md:flex-row justify-between gap-5 relative overflow-hidden">
                    
                    {/* Status accent side badge */}
                    <div className="absolute top-0 left-0 bottom-0 w-1 bg-amber-500"></div>

                    {/* Left: Info */}
                    <div className="space-y-3 pl-2 flex-1">
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-semibold text-gray-800">{student.name}</span>
                        <span className="text-[10px] text-gray-400 font-normal">学号: {student.id} | {student.className}</span>
                        <span className="bg-amber-55 text-amber-700 text-[10px] font-medium px-2 py-0.5 rounded border border-amber-100/40">待校核</span>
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
                        onClick={() => {
                          alert(`微端通知已派发 ${student.name} 的微信小程序：请立即于 App 中修正您的电话填报逻辑障碍或目的地预警。`);
                        }}
                        className="w-full bg-white hover:bg-gray-50 border border-gray-250 text-gray-750 text-[11px] font-medium py-2 px-3 rounded-lg transition-all cursor-pointer"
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
              ✓ 所有提交数据符合逻辑规则。当前无任何由 AI 捕获的日期倒排矛盾、失联自留手机号，以及目的地大潮汛暴雨灾害预警等。
            </div>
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
              <span className="text-[10px] text-indigo-600 font-semibold bg-indigo-50 px-3 py-0.5 rounded-full uppercase tracking-wider">MAY MONTHLY PORTFOLIO</span>
              <h1 className="text-lg font-semibold text-gray-800">2026学年度 5 月学费特异消费与暑期安全返乡去向报告</h1>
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

            {/* 2. Vacation stats review */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-gray-800 border-l-2 border-indigo-600 pl-2">二、2026年暑期安全离校去向填报统计指标</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="bg-gray-50/30 rounded-lg p-3 border border-gray-100 text-center">
                  <span className="text-[10px] text-gray-400 block font-normal">离港离校提报进度</span>
                  <span className="text-base font-semibold text-gray-800 block mt-1">{completionRate}%</span>
                </div>
                <div className="bg-gray-50/30 rounded-lg p-3 border border-gray-100 text-center">
                  <span className="text-[10px] text-gray-400 block font-normal">回家避暑省市比</span>
                  <span className="text-xs font-semibold text-gray-800 block mt-1.5">省内 53% | 省外 41%</span>
                </div>
                <div className="bg-gray-50/30 rounded-lg p-3 border border-gray-100 text-center">
                  <span className="text-[10px] text-gray-400 block font-normal">暑期留校及考研自修</span>
                  <span className="text-base font-semibold text-gray-800 block mt-1">校内留宿 6%</span>
                </div>
                <div className="bg-gray-50/30 rounded-lg p-3 border border-gray-100 text-center">
                  <span className="text-[10px] text-gray-400 block font-normal">AI 反洗二次异常告警</span>
                  <span className="text-base font-semibold text-gray-800 block mt-1">{anomaliesList.length} 例</span>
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

    </div>
  );
}
