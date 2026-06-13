export type RiskLevel = "high" | "medium" | "low";

export type HolidayScenario = "home" | "internship" | "stay" | "abroad";

export interface HolidayInfo {
  departureDate: string;
  returnDate: string;
  destinationProvince: string;
  destinationCity: string;
  transportation: string;
  emergencyContactRelation: string;
  emergencyContactPhone: string;
  scenario: HolidayScenario;
  // Dynamic fields
  companyName?: string;       // For internship
  companyContact?: string;     // For internship
  jobRole?: string;            // For internship
  stayReason?: string;         // For stay
  dormContact?: string;        // For stay
  passportNo?: string;         // For abroad
  abroadContact?: string;      // For abroad
  
  isAIVerified: boolean;
  aiWarnings: string[];         // AI marked doubts (e.g., date conflicts, suspicious geo, wrong phone format)
  submittedAt?: string;
}

export interface CareRecord {
  id: string;
  date: string;
  summary: string;
  evaluation: string; // e.g., "平稳", "焦虑", "消极", "好转"
  nextSteps: string;
  referred: boolean;  // 转介工单
}

export interface Student {
  id: string;
  name: string;
  gender: "男" | "女";
  className: string;
  dormitory: string; // e.g. "南区10舍302"
  phone: string;
  gpaLast: number;
  gpaPredicted: number;
  mathMidterm: number;
  canteenSpendRatio: number; // e.g., 0.4 (40%)
  canteenAvgMonthly: number; // e.g., 800
  nightCurfews: number; // Night curfew violations
  riskLevel: RiskLevel;
  riskReasons: string[];
  holidayReported: boolean;
  holidayInfo?: HolidayInfo;
  careRecords: CareRecord[];
}

export interface CounselorReminderRule {
  hoursBefore: number;
  channel: "wechat" | "sms";
  enabled: boolean;
}

export interface HolidayReportConfig {
  title: string;
  deadline: string;
  isCustomRemindEnabled: boolean;
  reminderRules: CounselorReminderRule[];
}
