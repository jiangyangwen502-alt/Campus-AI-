import React, { useState, useEffect } from "react";
import { Student, HolidayInfo, HolidayReportConfig, CareRecord } from "./types";
import { initialStudents, initialHolidayConfig } from "./data";
import StudentView from "./components/StudentView";
import CounselorView from "./components/CounselorView";
import StudentAffairsView from "./components/StudentAffairsView";
import { 
  Sparkles, 
  SwitchCamera, 
  GraduationCap, 
  UserCheck, 
  HeartHandshake, 
  BadgeHelp, 
  AlertCircle,
  FileSpreadsheet,
  Building2
} from "lucide-react";

export default function App() {
  const [role, setRole] = useState<"student" | "counselor" | "student_affairs">("student_affairs");
  const [students, setStudents] = useState<Student[]>([]);
  const [holidayConfig, setHolidayConfig] = useState<HolidayReportConfig>(initialHolidayConfig);

  // Sync state with LocalStorage for durable persistence in AI Studio iframe
  useEffect(() => {
    const savedStudents = localStorage.getItem("campus_ai_students");
    const savedConfig = localStorage.getItem("campus_ai_holiday_config");
    
    if (savedStudents) {
      try {
        const parsed: Student[] = JSON.parse(savedStudents);
        // Automatically patch out-of-date logical errors in cache
        const patched = parsed.map(s => {
          if (s.id === "20240103" && s.holidayInfo?.departureDate === "2026-07-05") {
            const fresh = initialStudents.find(i => i.id === "20240103");
            return fresh ? { ...s, holidayInfo: fresh.holidayInfo } : s;
          }
          if (s.holidayInfo?.aiWarnings?.some(w => w.includes("早于或等同于") || w.includes("不能早于离校日期"))) {
            const fresh = initialStudents.find(i => i.id === s.id);
            return fresh ? { ...s, holidayInfo: fresh.holidayInfo } : s;
          }
          return s;
        });
        setStudents(patched);
        localStorage.setItem("campus_ai_students", JSON.stringify(patched));
      } catch (err) {
        setStudents(initialStudents);
      }
    } else {
      setStudents(initialStudents);
      localStorage.setItem("campus_ai_students", JSON.stringify(initialStudents));
    }

    if (savedConfig) {
      try {
        setHolidayConfig(JSON.parse(savedConfig));
      } catch (err) {
        setHolidayConfig(initialHolidayConfig);
      }
    } else {
      setHolidayConfig(initialHolidayConfig);
      localStorage.setItem("campus_ai_holiday_config", JSON.stringify(initialHolidayConfig));
    }
  }, []);

  const saveStudentsToLocalStorage = (updatedStudents: Student[]) => {
    setStudents(updatedStudents);
    localStorage.setItem("campus_ai_students", JSON.stringify(updatedStudents));
  };

  // Student action: Submit Holiday destinations
  const handleUpdateStudentHoliday = (studentId: string, holidayInfo: HolidayInfo) => {
    const updated = students.map(student => {
      if (student.id === studentId) {
        return {
          ...student,
          holidayReported: true,
          holidayInfo: holidayInfo
        };
      }
      return student;
    });
    saveStudentsToLocalStorage(updated);
  };

  // Counselor action: Update Campaign Config
  const handleUpdateHolidayConfig = (newConfig: HolidayReportConfig) => {
    setHolidayConfig(newConfig);
    localStorage.setItem("campus_ai_holiday_config", JSON.stringify(newConfig));
  };

  // Counselor action: Log interview care record
  const handleAddCareRecord = (studentId: string, record: CareRecord) => {
    const updated = students.map(student => {
      if (student.id === studentId) {
        const revisedLevel = student.riskLevel === "high" ? "medium" : student.riskLevel; // Counselling lowers risk level!
        const revisedReasons = student.riskReasons.filter(r => !r.includes("消费骤降") && !r.includes("不归")); // resolves Curfew or Food concern warning
        return {
          ...student,
          riskLevel: revisedLevel as "high" | "medium" | "low",
          riskReasons: revisedReasons.length > 0 ? revisedReasons : ["约谈已成功介入帮扶中"],
          careRecords: [record, ...student.careRecords]
        };
      }
      return student;
    });
    saveStudentsToLocalStorage(updated);
  };

  // Counselor action: Anomaly verified passing
  const handleVerifyAnomaly = (studentId: string) => {
    const updated = students.map(student => {
      if (student.id === studentId && student.holidayInfo) {
        return {
          ...student,
          holidayInfo: {
            ...student.holidayInfo,
            isAIVerified: true,
            aiWarnings: []
          }
        };
      }
      return student;
    });
    saveStudentsToLocalStorage(updated);
  };

  // Counselor action: Ignore or mute anomaly
  const handleMuteAnomaly = (studentId: string) => {
    const updated = students.map(student => {
      if (student.id === studentId && student.holidayInfo) {
        return {
          ...student,
          holidayInfo: {
            ...student.holidayInfo,
            isAIVerified: true,
            aiWarnings: ["【人工已备注忽略异样因素】"]
          }
        };
      }
      return student;
    });
    saveStudentsToLocalStorage(updated);
  };

  // Reset demo databases helper
  const handleResetDatabases = () => {
    if (window.confirm("确定要重置所有数据库数据，恢复到初始演示状态吗？")) {
      localStorage.removeItem("campus_ai_students");
      localStorage.removeItem("campus_ai_holiday_config");
      setStudents(initialStudents);
      setHolidayConfig(initialHolidayConfig);
      window.location.reload();
    }
  };

  if (students.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50 text-xs text-slate-400">
        <Loader2 className="w-5 h-5 animate-spin mr-2" />
        加载 Campus AI 学籍管理数据库中...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F9FAFB] flex flex-col justify-between font-sans text-gray-900">
      
      {/* Top Universal App Header */}
      <header className="bg-white border-b border-gray-100 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-100">
              <GraduationCap className="w-5.5 h-5.5 text-white" />
            </div>
            <div>
              <span className="font-semibold text-gray-800 tracking-tight text-base block">Campus AI 助学伴侣</span>
              <p className="text-xs text-gray-400 font-normal">高校智能温情育人学工系统平台</p>
            </div>
          </div>

          {/* Dual role tab trigger */}
          <div className="flex items-center gap-1.5 bg-gray-50 p-1.5 rounded-xl border border-gray-100">
            <button
              onClick={() => setRole("student")}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                role === "student"
                  ? "bg-white text-indigo-600 shadow-sm"
                  : "text-gray-450 hover:text-gray-700"
              }`}
            >
              <HeartHandshake className="w-4 h-4" /> 学生登提报端
            </button>
            <button
              onClick={() => setRole("counselor")}
              className={`flex items-center gap-1.5 px-4.5 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                role === "counselor"
                  ? "bg-white text-indigo-600 shadow-sm"
                  : "text-gray-450 hover:text-gray-700"
              }`}
            >
              <UserCheck className="w-4 h-4" /> 辅导员管理控制台
            </button>
            <button
              onClick={() => setRole("student_affairs")}
              className={`flex items-center gap-1.5 px-4.5 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                role === "student_affairs"
                  ? "bg-white text-indigo-600 shadow-sm"
                  : "text-gray-450 hover:text-gray-700"
              }`}
            >
              <Building2 className="w-4 h-4" /> 学工处汇总星盘
            </button>
          </div>

          {/* External Profile user name */}
          <div className="hidden md:flex items-center gap-3">
            <div className="text-right">
              <span className="text-sm font-semibold text-gray-800 block">
                {role === "student_affairs" ? "学校学工处主管" : role === "student" ? "张同学" : "许老师"}
              </span>
              <span className="text-xs text-gray-400 block max-w-[150px] truncate">
                {role === "student_affairs" ? "studentaffairs@university.edu" : role === "student" ? "student2024@university.edu" : "jiangyangwen502@gmail.com"}
              </span>
            </div>
            <div className="w-10 h-10 rounded-full bg-gray-50 border border-gray-200/65 flex items-center justify-center font-bold text-indigo-650 text-indigo-600 text-sm shadow-sm select-none">
              {role === "student_affairs" ? "学" : role === "student" ? "生" : "许"}
            </div>
          </div>

        </div>
      </header>

      {/* Main Workspace Frame container */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {role === "student" ? (
          <StudentView 
            students={students} 
            onUpdateStudentHoliday={handleUpdateStudentHoliday} 
          />
        ) : role === "counselor" ? (
          <CounselorView 
            students={students} 
            holidayConfig={holidayConfig}
            onUpdateHolidayConfig={handleUpdateHolidayConfig}
            onAddCareRecord={handleAddCareRecord}
            onMuteAnomaly={handleMuteAnomaly}
            onVerifyAnomaly={handleVerifyAnomaly}
          />
        ) : (
          <StudentAffairsView 
            students={students}
          />
        )}
      </main>

      {/* Footer and reset parameters trigger */}
      <footer className="bg-white border-t border-gray-100 py-6 text-xs text-gray-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 font-normal text-gray-500">
            <span className="font-semibold text-gray-700">Campus AI 智慧伴侣</span>
            <span>· 助力科学有温度的学生日常工作跟进系统 ·</span>
          </div>
          <div className="flex items-center gap-4 text-gray-400">
            <span>技术栈：FineDataLink + FineBI + Gemini 3.5 LLM</span>
            <button
              onClick={handleResetDatabases}
              className="text-xs text-gray-400 hover:text-red-500 underline transition cursor-pointer"
            >
              重置演示系统数据库
            </button>
          </div>
        </div>
      </footer>

    </div>
  );
}

// Simple loader helper to use inside initialization
function Loader2({ className, ...props }: any) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`animate-spin ${className}`}
      {...props}
    >
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  );
}
