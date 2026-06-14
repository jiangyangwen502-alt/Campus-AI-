import { Student, HolidayReportConfig } from "./types";

export const initialStudents: Student[] = [
  {
    id: "20240101",
    name: "张伟",
    gender: "男",
    className: "计算机2202班",
    dormitory: "南区10舍302",
    phone: "13511112222",
    gpaLast: 3.2,
    gpaPredicted: 2.7,
    mathMidterm: 61,
    canteenSpendRatio: 0.4,
    canteenAvgMonthly: 900,
    nightCurfews: 4,
    riskLevel: "high",
    riskReasons: [
      "高数期中成绩(61分)偏低，期末挂科风险极高",
      "学期绩点预测滑阶幅度达16% (3.2 → 2.7)",
      "一卡通餐饮消费骤降至均值40%，疑似突发性经济苦难",
      "近期宿舍深夜未归或异常晚归累计4次"
    ],
    holidayReported: false,
    careRecords: [
      {
        id: "cr-1",
        date: "2026-05-18",
        summary: "高数期中后简短交流。学生反馈确实在算法和微分上有盲点，最近有点自暴自弃。未谈及家庭和消费情况。",
        evaluation: "焦虑",
        nextSteps: "安排班级数学学霸对点帮扶；持续关注其食堂消费频率。",
        referred: false
      }
    ]
  },
  {
    id: "20240102",
    name: "王丽华",
    gender: "女",
    className: "计算机2202班",
    dormitory: "北区5舍402",
    phone: "13922223333",
    gpaLast: 3.8,
    gpaPredicted: 3.75,
    mathMidterm: 92,
    canteenSpendRatio: 0.95,
    canteenAvgMonthly: 1200,
    nightCurfews: 0,
    riskLevel: "low",
    riskReasons: [],
    holidayReported: true,
    holidayInfo: {
      departureDate: "2026-07-06",
      returnDate: "2026-07-29",
      destinationProvince: "江苏省",
      destinationCity: "南京市",
      transportation: "高铁",
      emergencyContactRelation: "母亲",
      emergencyContactPhone: "13911110000",
      scenario: "home",
      isAIVerified: true,
      aiWarnings: [],
      submittedAt: "2026-06-12 14:32"
    },
    careRecords: []
  },
  {
    id: "20240103",
    name: "李明辉",
    gender: "男",
    className: "软件工程2201班",
    dormitory: "南区8舍102",
    phone: "15833334444",
    gpaLast: 2.8,
    gpaPredicted: 2.2,
    mathMidterm: 52,
    canteenSpendRatio: 0.85,
    canteenAvgMonthly: 1000,
    nightCurfews: 2,
    riskLevel: "medium",
    riskReasons: [
      "高数期中挂科 (52分)",
      "绩点下滑趋势明显 (2.8 → 2.2)"
    ],
    holidayReported: true,
    holidayInfo: {
      departureDate: "2026-06-05",
      returnDate: "2026-06-11", // Past date to trigger return date arrived but no gate records!
      destinationProvince: "浙江省",
      destinationCity: "杭州市",
      transportation: "火车",
      emergencyContactRelation: "父亲",
      emergencyContactPhone: "13855556666",
      scenario: "home",
      isAIVerified: false,
      aiWarnings: ["【门禁预警】系统检测到该生预计返校报到日期（2026-06-11）已到，但校区/宿舍物理网格门禁设备中仍未检测到任何进出刷卡数据，提示失联或逾期未归异态"],
      submittedAt: "2026-06-13 09:20"
    },
    careRecords: []
  },
  {
    id: "20240104",
    name: "赵婧",
    gender: "女",
    className: "计算机2202班",
    dormitory: "北区5舍410",
    phone: "13144445555",
    gpaLast: 3.5,
    gpaPredicted: 3.4,
    mathMidterm: 80,
    canteenSpendRatio: 1.05,
    canteenAvgMonthly: 1100,
    nightCurfews: 8, // Dorm curfew anomaly
    riskLevel: "medium",
    riskReasons: ["晚上未归或门禁迟归多达8次，存在作息不律或安全隐患"],
    holidayReported: true,
    holidayInfo: {
      departureDate: "2026-07-10",
      returnDate: "2026-08-15",
      destinationProvince: "四川省",
      destinationCity: "阿坝藏族羌族自治州",
      transportation: "飞机",
      emergencyContactRelation: "本人", // Safety warn: emergency contact should not be yourself!
      emergencyContactPhone: "13144445555", // Same number!
      scenario: "internship",
      companyName: "阿坝野生自然保护区志愿者协作体",
      companyContact: "王经理 15599990000",
      jobRole: "巡护考察助理",
      isAIVerified: false,
      aiWarnings: [
        "紧急联系人未提供有效监护人或亲属，填写了“本人”，遇到紧急事件将无法取得有效家庭联络",
        "阿坝地区处于暑季汛期地质灾害多发段，去向具有地质气候安全预警"
      ],
      submittedAt: "2026-06-12 11:05"
    },
    careRecords: []
  },
  {
    id: "20240105",
    name: "钱进",
    gender: "男",
    className: "软件工程2201班",
    dormitory: "南区8舍108",
    phone: "18655556666",
    gpaLast: 2.1,
    gpaPredicted: 1.9,
    mathMidterm: 45,
    canteenSpendRatio: 0.9,
    canteenAvgMonthly: 1100,
    nightCurfews: 0,
    riskLevel: "medium",
    riskReasons: ["绩点低于临界值2.0，面临留级警告风险"],
    holidayReported: true,
    holidayInfo: {
      departureDate: "2026-07-05",
      returnDate: "2026-09-08", // logical anomaly: school semester starts on Sep 1st, returning on Sep 8th!
      destinationProvince: "广东省",
      destinationCity: "广州市",
      transportation: "飞机",
      emergencyContactRelation: "小姨",
      emergencyContactPhone: "18266667777",
      scenario: "home",
      isAIVerified: false,
      aiWarnings: ["【延退预警】返校日期（2026-09-08）晚于学校秋季开学日（2026-09-01）达7天（超过3天），且学工管理系统后台未检索到任何提交并获批的缓注册或假期延期请假单"],
      submittedAt: "2026-06-13 08:30"
    },
    careRecords: []
  },
  {
    id: "20240106",
    name: "周豪",
    gender: "男",
    className: "网络工程2201班",
    dormitory: "南区9舍222",
    phone: "17766667777",
    gpaLast: 3.4,
    gpaPredicted: 3.35,
    mathMidterm: 88,
    canteenSpendRatio: 1.0,
    canteenAvgMonthly: 1250,
    nightCurfews: 1,
    riskLevel: "low",
    riskReasons: [],
    holidayReported: false,
    careRecords: []
  },
  {
    id: "20240107",
    name: "吴芳",
    gender: "女",
    className: "网络工程2201班",
    dormitory: "北区6舍211",
    phone: "18977778888",
    gpaLast: 3.1,
    gpaPredicted: 3.0,
    mathMidterm: 71,
    canteenSpendRatio: 0.35, // low spending but not labeled as high risk yet, maybe on border?
    canteenAvgMonthly: 850,
    nightCurfews: 0,
    riskLevel: "low",
    riskReasons: [],
    holidayReported: true,
    holidayInfo: {
      departureDate: "2026-07-04",
      returnDate: "2026-08-28",
      destinationProvince: "福建省",
      destinationCity: "福州市",
      transportation: "高铁",
      emergencyContactRelation: "母亲",
      emergencyContactPhone: "18977771122",
      scenario: "stay",
      stayReason: "备考国家研究生统一考试（暑期自修课程）",
      dormContact: "楼栋阿姨 025-5801234",
      isAIVerified: true,
      aiWarnings: [],
      submittedAt: "2026-06-11 16:50"
    },
    careRecords: []
  },
  {
    id: "20240108",
    name: "孙凯",
    gender: "男",
    className: "物联网2202班",
    dormitory: "南区12舍411",
    phone: "13088889999",
    gpaLast: 2.9,
    gpaPredicted: 2.95,
    mathMidterm: 75,
    canteenSpendRatio: 0.95,
    canteenAvgMonthly: 1300,
    nightCurfews: 1,
    riskLevel: "low",
    riskReasons: [],
    holidayReported: false,
    careRecords: []
  }
];

export const initialHolidayConfig: HolidayReportConfig = {
  title: "2026年暑期离校去向与安全调查统计",
  deadline: "2026-06-25 23:59",
  isCustomRemindEnabled: true,
  reminderRules: [
    { hoursBefore: 48, channel: "wechat", enabled: true },
    { hoursBefore: 24, channel: "wechat", enabled: true },
    { hoursBefore: 12, channel: "sms", enabled: false }
  ]
};

export const provincesList = [
  "北京市", "天津市", "河北省", "山西省", "内蒙古自治区", "辽宁省", "吉林省", "黑龙江省",
  "上海市", "江苏省", "浙江省", "安徽省", "福建省", "江西省", "山东省", "河南省",
  "湖北省", "湖南省", "广东省", "广西壮族自治区", "海南省", "重庆市", "四川省", "贵州省",
  "云南省", "西藏自治区", "陕西省", "甘肃省", "青海省", "宁夏回族自治区", "新疆维吾尔自治区",
  "香港特别行政区", "澳门特别行政区", "台湾省"
];
export const transportationsList = ["高铁", "飞机", "火车", "自驾", "大巴", "其他"];
