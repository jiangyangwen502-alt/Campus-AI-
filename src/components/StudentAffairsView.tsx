import React, { useState } from "react";
import { Student } from "../types";
import { 
  Building, 
  Users, 
  Award, 
  Clock, 
  CheckCircle2, 
  AlertTriangle, 
  TrendingDown, 
  Utensils, 
  Moon, 
  BookOpen, 
  ChevronRight, 
  Download, 
  ChevronDown, 
  Filter, 
  RefreshCw,
  Bell,
  Check,
  Search,
  MessageSquare,
  FileSpreadsheet,
  ArrowUpDown,
  Sparkles,
  ShieldCheck,
  Building2,
  FileText,
  UserCheck
} from "lucide-react";

interface StudentAffairsViewProps {
  students: Student[];
}

// College / Department mock metadata structure
interface CounselorData {
  name: string;
  classesCount: number;
  studentsCount: number;
  unreportedCount: number;
  highRiskCount: number;
  mediumRiskCount: number;
  closedLoopCount: number; // interviews recorded
  canteenAnomalies: number;
  curfewAnomalies: number;
  academicAnomalies: number;
}

interface DepartmentData {
  id: string;
  name: string;
  deanName: string;
  studentsCount: number;
  counselors: CounselorData[];
  monthlyReports: {
    [month: string]: {
      submitted: boolean;
      submittedAt: string;
      counselorReviewer: string;
      closingSummary: string;
      keyAnomaliesFound: string[];
      careActionHighlight: string;
      auditFileName: string;
    }
  };
}

export default function StudentAffairsView({ students: initialStudents }: StudentAffairsViewProps) {
  const [selectedMonth, setSelectedMonth] = useState<string>("2026年06月");
  const [activeRightTab, setActiveRightTab] = useState<"reports" | "dispatch">("reports");
  const [selectedDeptId, setSelectedDeptId] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sortField, setSortField] = useState<"reporting" | "highRisk" | "closing">("reporting");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  // Notifications and actions simulation
  const [notifiedCounselors, setNotifiedCounselors] = useState<string[]>([]);
  const [notifyingAll, setNotifyingAll] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  
  // Static Month options
  const months = ["2026年06月", "2026年05月", "2026年04月"];

  // Pre-configured consistent data across departments (Consistent parameters for horizontal logic)
  const departments: DepartmentData[] = [
    {
      id: "cs",
      name: "计算机与软件学院",
      deanName: "林国华 教授",
      studentsCount: 520,
      counselors: [
        {
          name: "许静 (许老师)",
          classesCount: 8,
          studentsCount: 280,
          unreportedCount: 4, // Live calculation reference
          highRiskCount: 1,
          mediumRiskCount: 3,
          closedLoopCount: 4,
          canteenAnomalies: 2,
          curfewAnomalies: 6,
          academicAnomalies: 3
        },
        {
          name: "张明 (张老师)",
          classesCount: 7,
          studentsCount: 240,
          unreportedCount: 12,
          highRiskCount: 2,
          mediumRiskCount: 5,
          closedLoopCount: 5,
          canteenAnomalies: 1,
          curfewAnomalies: 4,
          academicAnomalies: 4
        }
      ],
      monthlyReports: {
        "2026年06月": {
          submitted: true,
          submittedAt: "2026-06-13 18:40",
          counselorReviewer: "许静 / 张明",
          closingSummary: "本月面对2026毕业毕业去向及暑假离校安全统计工作，学院离校去向报备工作已完成。截止目前，许老师辅导辖区学生暑假去向填报数达276人 (280在册)，张老师辖区完成度为228人 (240在册)。本月对多维网格判定判定出的3名高风险学生、8名中风险学生展开1对1深度谈心。对于特困低就餐度学生及深夜门禁违归学生，均已建档立卡，协同宿舍长、专任教师完成闭环安抚。",
          keyAnomaliesFound: [
            "一卡通就餐低生活异常偏离者2人，已全额对接学校「零点微爱」隐形餐饮补贴",
            "南区10舍大门禁晚归累次异常4人，已责令班委及寝室长每日定点汇报记录",
            "软件工程级常微分期中等必考不达线者挂科高危7人，成立互助帮扶志愿班"
          ],
          careActionHighlight: "对近期因家庭受挫导致伙食消费偏低的特困生张伟一键下发「暖心饭卡」300元补贴，使其食堂月就餐消费率好转偏高；对备战国考自修的宋静完成北区宿舍防汛防火安全协议签定。",
          auditFileName: "2026_Jun_ComputerScience_StudentAffairs_Report.pdf"
        },
        "2026年05月": {
          submitted: true,
          submittedAt: "2026-05-31 17:15",
          counselorReviewer: "许静 / 张明",
          closingSummary: "五月日常教学及五一小长假去向提报审核工作，离校归家提报率为100%，无失联不归。完成心理健康排查，高挂科边缘、经济受挫共12人，均由辅导员落实一帮一结对子。",
          keyAnomaliesFound: [
            "一卡通食堂未充值异常3人（已排查：学生在校外金工实习，正常就餐）",
            "深夜门禁异常5次，约谈后确认其因机房比赛练习超时，已补齐假条"
          ],
          careActionHighlight: "协助2名家境突发重大变故的学生紧急申报临时困难补助各1500元并足额到账。",
          auditFileName: "2026_May_ComputerScience_StudentAffairs_Report.pdf"
        },
        "2026年04月": {
          submitted: true,
          submittedAt: "2026-04-30 16:30",
          counselorReviewer: "许静",
          closingSummary: "四月份春季传染性流感防控及清明离校统计。整体状态平稳，针对极少数网络依赖、缺课学警人员由网协及德育导师入驻寝室疏导。",
          keyAnomaliesFound: [
            "学术不及格偏离度较高者1人，已联动家长做休学复读劝导"
          ],
          careActionHighlight: "对1名深夜频繁外宿不归学生做出纪律处分，班委会后续定点追踪并建立面谈日志。",
          auditFileName: "2026_Apr_ComputerScience_StudentAffairs_Report.pdf"
        }
      }
    },
    {
      id: "ee",
      name: "电子与信息工程学院",
      deanName: "曹振民 教授",
      studentsCount: 505,
      counselors: [
        {
          name: "李伟民 (李老师)",
          classesCount: 9,
          studentsCount: 295,
          unreportedCount: 16,
          highRiskCount: 3,
          mediumRiskCount: 6,
          closedLoopCount: 8,
          canteenAnomalies: 4,
          curfewAnomalies: 8,
          academicAnomalies: 5
        },
        {
          name: "宋倩 (宋老师)",
          classesCount: 6,
          studentsCount: 210,
          unreportedCount: 8,
          highRiskCount: 1,
          mediumRiskCount: 4,
          closedLoopCount: 4,
          canteenAnomalies: 2,
          curfewAnomalies: 3,
          academicAnomalies: 2
        }
      ],
      monthlyReports: {
        "2026年06月": {
          submitted: true,
          submittedAt: "2026-06-12 11:20",
          counselorReviewer: "李伟民",
          closingSummary: "本月电子学院针对微电子等专业离校提报完成率为95.2%。全院存在4名高风险预警生，均由李老师及宋老师入舍同吃同宿，排查其物理归家实际行程。全院建立学术补弱群2个，高数及模电任课老师线上解惑共计12学时。晚归情况因为备考周在图书馆复习略有上升，辅导员已督促楼长顺延宵禁考勤登记至24:00。",
          keyAnomaliesFound: [
            "学术模拟电路期中不及格2人，已挂牌专业导师特训",
            "深夜在北区宿舍自修迟归累计14人次，均已按规范在宿管系统完成刷卡追查"
          ],
          careActionHighlight: "李老师成功解决1名因欠贷受催产生严重心理危机的学生情况，已争取家长配合并办理生源地信贷贴息减缓。",
          auditFileName: "2026_Jun_ElectronicInfo_StudentAffairs_Report.pdf"
        },
        "2026年05月": {
          submitted: true,
          submittedAt: "2026-05-29 15:40",
          counselorReviewer: "李伟民 / 宋倩",
          closingSummary: "日常安全台账申报合格。重点高危5人，属于单亲异样及成绩挂科压力，均启动学院二级关心心理帮扶，辅导员周度探底。",
          keyAnomaliesFound: [
            "物理门禁晚归3人，均属勤工俭学岗位回寝偏晚"
          ],
          careActionHighlight: "针对深夜违规兼职回寝较晚的学生调整校内教学助理岗，解决安全与学步困难双隐患。",
          auditFileName: "2026_May_ElectronicInfo_StudentAffairs_Report.pdf"
        },
        "2026年04月": {
          submitted: false,
          submittedAt: "—",
          counselorReviewer: "—",
          closingSummary: "考核周延误未完全提交。日常台账显示3名心理危机重点学生服药遵医嘱状态平稳。一卡通就餐及出入记录正常。",
          keyAnomaliesFound: [
            "门禁预警存在2名校外无轨租房行为学生，当月已约谈纠正并搬回校园宿舍"
          ],
          careActionHighlight: "追回并查处2起非法网贷高危行为学生并组织防诈骗安全知识主题通报班会。",
          auditFileName: "—"
        }
      }
    },
    {
      id: "bus",
      name: "商学院 & 经济管理学院",
      deanName: "孙黎 教授",
      studentsCount: 600,
      counselors: [
        {
          name: "赵婷 (赵老师)",
          classesCount: 9,
          studentsCount: 310,
          unreportedCount: 32,
          highRiskCount: 4,
          mediumRiskCount: 8,
          closedLoopCount: 10,
          canteenAnomalies: 5,
          curfewAnomalies: 12,
          academicAnomalies: 1
        },
        {
          name: "王建 (王老师)",
          classesCount: 8,
          studentsCount: 290,
          unreportedCount: 25,
          highRiskCount: 2,
          mediumRiskCount: 7,
          closedLoopCount: 6,
          canteenAnomalies: 3,
          curfewAnomalies: 8,
          academicAnomalies: 2
        }
      ],
      monthlyReports: {
        "2026年06月": {
          submitted: true,
          submittedAt: "2026-06-14 07:15",
          counselorReviewer: "赵婷 / 王建",
          closingSummary: "商学院在册生600名。由于毕业季经管类大四校外求职或长租散布多地，暑期离校提报进度相较计算机及电子学院偏落后，填报完成率仅为90.5%。全院本月共查出高风险信号5起，其中经济学籍警示2人，因网贷兼职出现晚归行为3人，均已一对谈论完毕。协同教研室在端午节开展校企宣讲会协助消化毕业季恐慌情绪。",
          keyAnomaliesFound: [
            "低伙食消费偏离5人（2人已确认为校外电商带货就餐，3人已落实入校级助学库）",
            "深夜门禁刷卡失灵异常17人次，已对接后勤基建修缮刷脸传感器"
          ],
          careActionHighlight: "协助1名因父亲病重、母亲残重突遭变故的藏籍学生王杰（化名）下发绿色困难通道助学金3000元，并在寒暑假往返票价全额由学院预拨付。",
          auditFileName: "2026_Jun_BusinessMgmt_StudentAffairs_Report.pdf"
        },
        "2026年05月": {
          submitted: true,
          submittedAt: "2026-05-30 14:10",
          counselorReviewer: "赵婷",
          closingSummary: "学院学风良好。月度经济关注及夜修归宿排查，共21名学生轻度中度晚归，由于社团晚会排练所致。完成各系困难生考评工作。",
          keyAnomaliesFound: [
            "门禁异常警告3人，实干家兼职网约配送迟归"
          ],
          careActionHighlight: "发放端午爱心端午大礼盒230份至全体在校建档立卡建档特困生，舒缓备考焦虑。",
          auditFileName: "2026_May_BusinessMgmt_StudentAffairs_Report.pdf"
        },
        "2026年04月": {
          submitted: true,
          submittedAt: "2026-04-28 11:20",
          counselorReviewer: "王建",
          closingSummary: "本月学工管理有序。查处网络刷单等负面预兆，对25个非法群租或代理群退群撤清，确保本院安全底线稳如磐石。",
          keyAnomaliesFound: [
            "学绩预警触发3人，主要是大学英语四级累计三次不过，提供四级精准微课辅导"
          ],
          careActionHighlight: "联络保卫处阻拦一起特大网络境外电诈杀猪盘，保住学生卡内8万余元学费本金。",
          auditFileName: "2026_Apr_BusinessMgmt_StudentAffairs_Report.pdf"
        }
      }
    },
    {
      id: "des",
      name: "艺术与设计学院",
      deanName: "徐文杰 教授",
      studentsCount: 260,
      counselors: [
        {
          name: "陈思思 (陈老师)",
          classesCount: 10,
          studentsCount: 260,
          unreportedCount: 15,
          highRiskCount: 2,
          mediumRiskCount: 6,
          closedLoopCount: 8,
          canteenAnomalies: 6,
          curfewAnomalies: 15,
          academicAnomalies: 0
        }
      ],
      monthlyReports: {
        "2026年06月": {
          submitted: true,
          submittedAt: "2026-06-13 14:02",
          counselorReviewer: "陈思思",
          closingSummary: "艺术学院在册260人，离校申报率达94.2%。针对艺术学费支出庞大导致的伙食费暴跌开展了专项生活补贴发放，本月就餐偏低偏低预警达6人，均发放200元超市暖心券。大门禁违归主要是由于艺术生经常在写生楼熬夜画稿通宵，陈老师已向学工处呈折申请写生画室夜战专项通假许可证，确保管理不漏一人。",
          keyAnomaliesFound: [
            "一卡通非餐刷饭低消费极度贫偏6人，均已辅导谈话排排除",
            "极高写生迟归不息寝通宵违归15人次（写生大赛备战），已协助补办通宵签批"
          ],
          careActionHighlight: "帮扶1名遭遇毕业抑郁、作品成展受挫的多重思想波动极危艺术特困生，多次在心理健康中心协同医生监护面谈，状态转平稳。",
          auditFileName: "2026_Jun_ArtDesign_StudentAffairs_Report.pdf"
        },
        "2026年05月": {
          submitted: true,
          submittedAt: "2026-05-28 09:30",
          counselorReviewer: "陈思思",
          closingSummary: "本月日常审核通畅。写生户外安全协议审核共260人次。针对3名多动或旷课倾向严重学生，约谈其同宿好友，采取互助盯守。",
          keyAnomaliesFound: [
            "流向异常1人，自行去外省看展未返校，已协同保卫处在第24小时内追踪平安归校"
          ],
          careActionHighlight: "在写生基地防雨防泥沙大排查中，成功规避山体滑塌预兆并安全有序劝离帐篷扎营生15人。",
          auditFileName: "2026_May_ArtDesign_StudentAffairs_Report.pdf"
        },
        "2026年04月": {
          submitted: true,
          submittedAt: "2026-04-27 15:50",
          counselorReviewer: "陈思思",
          closingSummary: "学情本月无较大偏离。艺术生外出社团兼职或画室助教较频繁，陈老师开展守校自修主题，强调校纪底线不通融。",
          keyAnomaliesFound: [
            "晚归大门禁警告8人次，均谈话通报"
          ],
          careActionHighlight: "协同后勤为夜宿画廊画室备考的学生装设自动消防消火栓，防患未然。",
          auditFileName: "2026_Apr_ArtDesign_StudentAffairs_Report.pdf"
        }
      }
    },
    {
      id: "bio",
      name: "生命科学与技术学院",
      deanName: "韩雪莹 教授",
      studentsCount: 220,
      counselors: [
        {
          name: "刘海涛 (刘老师)",
          classesCount: 8,
          studentsCount: 220,
          unreportedCount: 5,
          highRiskCount: 1,
          mediumRiskCount: 3,
          closedLoopCount: 4,
          canteenAnomalies: 1,
          curfewAnomalies: 2,
          academicAnomalies: 1
        }
      ],
      monthlyReports: {
        "2026年06月": {
          submitted: true,
          submittedAt: "2026-06-12 16:45",
          counselorReviewer: "刘海涛",
          closingSummary: "生命科学学院本月安全状况卓越居全校第一。离校暑假去向提报比例达97.7%。韩院长亲自挂帅在实验室开展师生消防通训演习。极高异常仅1例为刘老师辖区学生，涉一卡通低食堂消费问题，经排查为学生节食瘦身而非经济致困，已纠正其偏激生食观念，引导科学生理饮食。门禁晚归保持常年卓越优秀，无任何人宿访不检。",
          keyAnomaliesFound: [
            "一卡通偏离1人（属于节食偏激，已联合班委安排辅食）",
            "学术困难1人，由刘老师主导，安排其研究生学长直连对点突击分析实验课基础"
          ],
          careActionHighlight: "帮助1名野发生药科考采集被蛇虫叮叮惊吓过度突发休克的学生争取校内快速医疗免费报销通道。",
          auditFileName: "2026_Jun_LifeScience_StudentAffairs_Report.pdf"
        },
        "2026年05月": {
          submitted: true,
          submittedAt: "2026-05-27 11:30",
          counselorReviewer: "刘海涛",
          closingSummary: "五月生科院日常平稳。2例多重网点轻微震荡，为恋爱纠葛情绪，已由博雅书院心测组介入辅导缓解，效果颇佳。",
          keyAnomaliesFound: [
            "绩点偏低警告1人，已指导其进行选修刷分"
          ],
          careActionHighlight: "联合学院专业教师，邀请顶尖博后为大二提供三场前言生化科研大讲堂强化求知心气。",
          auditFileName: "2026_May_LifeScience_StudentAffairs_Report.pdf"
        },
        "2026年04月": {
          submitted: true,
          submittedAt: "2026-04-25 10:10",
          counselorReviewer: "刘海涛",
          closingSummary: "四月工作正常申报。查出一名非本宿舍借宿行为，已立即处理和对家属取得联系，当天令其退屋归心入格。",
          keyAnomaliesFound: [
            "违纪非寝违居晚归1人"
          ],
          careActionHighlight: "协助班级退还1250元被诈骗充值学卡，对无实退退行为联合网警彻底剿清。",
          auditFileName: "2026_Apr_LifeScience_StudentAffairs_Report.pdf"
        }
      }
    }
  ];

  // Helper calculation metrics
  const getDeptCalculatedMetrics = (dept: DepartmentData) => {
    let totalUnreported = 0;
    let totalStudents = dept.studentsCount;
    let totalHigh = 0;
    let totalMed = 0;
    let totalClosed = 0;
    let canteenAnoms = 0;
    let curfewAnoms = 0;
    let academicAnoms = 0;

    dept.counselors.forEach(c => {
      totalUnreported += c.unreportedCount;
      totalHigh += c.highRiskCount;
      totalMed += c.mediumRiskCount;
      totalClosed += c.closedLoopCount;
      canteenAnoms += c.canteenAnomalies;
      curfewAnoms += c.curfewAnomalies;
      academicAnoms += c.academicAnomalies;
    });

    const reportedRate = ((totalStudents - totalUnreported) / totalStudents) * 100;
    const highRiskRate = (totalHigh / totalStudents) * 100;
    const closedLoopPercentage = totalHigh + totalMed > 0 ? (totalClosed / (totalHigh + totalMed)) * 100 : 100;

    return {
      reportedRate,
      highRiskRate,
      closedLoopPercentage,
      totalUnreported,
      totalHigh,
      totalMed,
      totalClosed,
      canteenAnoms,
      curfewAnoms,
      academicAnoms
    };
  };

  // Filter and sort departments
  const filteredDepts = departments.filter(d => {
    if (selectedDeptId !== "all" && d.id !== selectedDeptId) return false;
    if (searchTerm) {
      return (
        d.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        d.deanName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        d.counselors.some(c => c.name.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }
    return true;
  });

  const sortedDepts = [...filteredDepts].sort((a, b) => {
    const metricsA = getDeptCalculatedMetrics(a);
    const metricsB = getDeptCalculatedMetrics(b);

    let valA = 0;
    let valB = 0;

    if (sortField === "reporting") {
      valA = metricsA.reportedRate;
      valB = metricsB.reportedRate;
    } else if (sortField === "highRisk") {
      valA = metricsA.highRiskRate;
      valB = metricsB.highRiskRate;
    } else if (sortField === "closing") {
      valA = metricsA.closedLoopPercentage;
      valB = metricsB.closedLoopPercentage;
    }

    if (sortOrder === "asc") return valA - valB;
    return valB - valA;
  });

  // Aggregated School-wide statistics
  const schoolTotalStudents = departments.reduce((sum, d) => sum + d.studentsCount, 0);
  const schoolTotalUnreported = departments.reduce((sum, d) => sum + d.counselors.reduce((s, c) => s + c.unreportedCount, 0), 0);
  const schoolTotalHigh = departments.reduce((sum, d) => sum + d.counselors.reduce((s, c) => s + c.highRiskCount, 0), 0);
  const schoolTotalMed = departments.reduce((sum, d) => sum + d.counselors.reduce((s, c) => s + c.mediumRiskCount, 0), 0);
  const schoolTotalClosed = departments.reduce((sum, d) => sum + d.counselors.reduce((s, c) => s + c.closedLoopCount, 0), 0);
  
  const schoolReportingRate = ((schoolTotalStudents - schoolTotalUnreported) / schoolTotalStudents) * 100;
  const schoolHighRiskRate = (schoolTotalHigh / schoolTotalStudents) * 100;
  const schoolClosedLoopRate = (schoolTotalClosed / (schoolTotalHigh + schoolTotalMed)) * 100;

  // Simulate pushing a message/notification to a counselor
  const handleNotifyCounselor = (counselorName: string) => {
    if (notifiedCounselors.includes(counselorName)) return;
    setNotifiedCounselors([...notifiedCounselors, counselorName]);
    // Display sweet alert simulation
  };

  const handleNotifyAllUnfinished = () => {
    setNotifyingAll(true);
    setTimeout(() => {
      const allNames = departments.flatMap(d => d.counselors.map(c => c.name));
      setNotifiedCounselors(allNames);
      setNotifyingAll(false);
      alert("📣 [一键提速指令已发]：已向全校 5 个学院中的全体在册辅导员，在企业微信端一键推送「月度提报待办与未完报生源催缴指令」，数据规则标准全面对齐！");
    }, 800);
  };

  const toggleSort = (field: "reporting" | "highRisk" | "closing") => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("desc");
    }
  };

  return (
    <div className="space-y-6" id="student_affairs_dashboard">
      
      {/* 🚀 STICKY BANNER & CONTROL BAR */}
      <div className="bg-white rounded-2xl border border-gray-150 p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-1 px-2 text-[10px] font-extrabold bg-gradient-to-r from-indigo-600 to-indigo-700 text-white rounded-md tracking-wider">学工处管理端</span>
              <h1 className="text-lg font-bold text-gray-805">全校月度育人报告与横向对比系统</h1>
            </div>
            <p className="text-xs text-gray-400">
              数据审核口径一致（采用本校统一微调规则）。支持横向对比 5 大院系及全体辅导员月度带班情况、异常感知闭环指标及离校去向填报报告。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
            {/* Month Filter Selector */}
            <div className="flex items-center gap-1.5 bg-gray-50 border border-gray-150 px-3 py-2 rounded-xl text-xs font-semibold focus-within:ring-2 focus-within:ring-indigo-500 shadow-3xs">
              <span className="text-gray-400">报表账期:</span>
              <select 
                value={selectedMonth} 
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="bg-transparent border-none outline-none text-gray-700 font-bold pr-4 cursor-pointer focus:ring-0"
              >
                {months.map(m => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>

            {/* Department Filter Dropdown */}
            <div className="flex items-center gap-1.5 bg-gray-50 border border-gray-150 px-3 py-2 rounded-xl text-xs font-semibold focus-within:ring-2 focus-within:ring-indigo-500 shadow-3xs">
              <span className="text-gray-400">院系筛选:</span>
              <select 
                value={selectedDeptId} 
                onChange={(e) => setSelectedDeptId(e.target.value)}
                className="bg-transparent border-none outline-none text-gray-700 font-normal pr-4 cursor-pointer"
              >
                <option value="all">显示全部学院 (5个)</option>
                {departments.map(d => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>

            {/* One-click notify slow reporters */}
            <button
              onClick={handleNotifyAllUnfinished}
              disabled={notifyingAll}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-all focus:ring-2 focus:ring-indigo-200 cursor-pointer disabled:opacity-50 shrink-0"
            >
              <Bell className="w-3.5 h-3.5 animate-bounce" />
              <span>{notifyingAll ? "推送指令中..." : "企业微信一键督办催缴"}</span>
            </button>
          </div>
        </div>

        {/* Unified Rule Standards Header display (数据标准一致 - 辅导员清楚系统依据，而非黑盒输出) */}
        <div className="mt-5 bg-indigo-50/20 border border-indigo-100 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex gap-3 items-start md:items-center">
            <div className="w-9 h-9 bg-indigo-50 text-indigo-700 rounded-lg flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-extrabold text-indigo-900 block flex items-center gap-1">
                本校统一育人评价异常感知判定规则「数据标准一致性」备案说明
              </span>
              <p className="text-[11px] text-gray-500 leading-normal">
                以下 4 维异常特征采集阈值由学工管理系统校本大盘统一计算。无差别、同标准交叉过滤教务绩点、一卡通食堂消费及宿舍智能中控物理硬件，防止个案误判。
              </p>
            </div>
          </div>
          
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 text-[10.5px] border-t md:border-t-0 md:border-l border-indigo-100 pt-3 md:pt-0 md:pl-5 shrink-0">
            <div className="space-y-0.5">
              <span className="text-gray-450 block font-normal">① GPA 预测偏离:</span>
              <span className="font-mono text-gray-750 font-bold bg-white px-1.5 py-0.5 border border-indigo-50 rounded">下滑 &ge; 15%</span>
            </div>
            <div className="space-y-0.5">
              <span className="text-gray-450 block font-normal">② 食堂伙食微爱线:</span>
              <span className="font-mono text-gray-750 font-bold bg-white px-1.5 py-0.5 border border-indigo-50 rounded">月均值 &lt; 50%</span>
            </div>
            <div className="space-y-0.5">
              <span className="text-gray-450 block font-normal">③ 学术期中期末危爆:</span>
              <span className="font-mono text-gray-750 font-bold bg-white px-1.5 py-0.5 border border-indigo-50 rounded">高数不及格 &lt; 60分</span>
            </div>
            <div className="space-y-0.5">
              <span className="text-gray-450 block font-normal">④ 深归或外宿违规计次:</span>
              <span className="font-mono text-gray-750 font-bold bg-white px-1.5 py-0.5 border border-indigo-50 rounded">累计达 &ge; 3次</span>
            </div>
          </div>
        </div>
      </div>

      {/* 📊 TOTAL SCHOOL-WIDE METRIC SUMMARY CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        {/* Metric 1: Reporting percentage */}
        <div className="bg-white rounded-2xl p-5 border border-gray-150 shadow-3xs flex items-center justify-between">
          <div className="space-y-2">
            <span className="text-xs text-gray-450 font-bold block uppercase tracking-wider">全校暑期离校去向提报率</span>
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-2xl font-black text-indigo-600">{schoolReportingRate.toFixed(1)}%</span>
              <span className="text-[10px] text-gray-400">目标完成人次 {schoolTotalStudents - schoolTotalUnreported} / {schoolTotalStudents}</span>
            </div>
            {/* Visual Mini Progress Bar */}
            <div className="w-44 h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <div 
                className="h-full bg-indigo-600 transition-all duration-500"
                style={{ width: `${schoolReportingRate}%` }}
              ></div>
            </div>
          </div>
          <div className="w-12 h-12 bg-indigo-50 text-indigo-700 rounded-xl flex items-center justify-center">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
        </div>

        {/* Metric 2: Alert high-risk percentage */}
        <div className="bg-white rounded-2xl p-5 border border-gray-150 shadow-3xs flex items-center justify-between">
          <div className="space-y-2">
            <span className="text-xs text-gray-450 font-bold block uppercase tracking-wider">大盘在册极高风险预警占比</span>
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-2xl font-black text-red-650 text-red-600">{schoolHighRiskRate.toFixed(1)}%</span>
              <span className="text-[10px] text-gray-400">统标红线预警学生: {schoolTotalHigh}例在册 (中度: {schoolTotalMed}例)</span>
            </div>
            {/* Visual Mini Progress Bar */}
            <div className="w-44 h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <div 
                className="h-full bg-red-500 transition-all duration-500"
                style={{ width: `${schoolHighRiskRate * 4}%` }} 
              ></div>
            </div>
          </div>
          <div className="w-12 h-12 bg-red-50 text-red-700 rounded-xl flex items-center justify-center">
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>

        {/* Metric 3: Counselling Care closed-loop rate */}
        <div className="bg-white rounded-2xl p-5 border border-gray-150 shadow-3xs flex items-center justify-between">
          <div className="space-y-2">
            <span className="text-xs text-gray-450 font-bold block uppercase tracking-wider">辅导员约谈介入与闭环处理率</span>
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-2xl font-black text-emerald-600">{schoolClosedLoopRate.toFixed(1)}%</span>
              <span className="text-[10px] text-gray-400">已闭环安全关怀: {schoolTotalClosed}例 / 需介入 {schoolTotalHigh + schoolTotalMed}例</span>
            </div>
            {/* Visual Mini Progress Bar */}
            <div className="w-44 h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <div 
                className="h-full bg-emerald-500 transition-all duration-500"
                style={{ width: `${schoolClosedLoopRate}%` }}
              ></div>
            </div>
          </div>
          <div className="w-12 h-12 bg-emerald-50 text-emerald-700 rounded-xl flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

      </div>

      {/* 📈 INTERACTIVE HORIZONTAL COMPARISON CHARTS (院系多维指标横向大pk) */}
      <div className="bg-white rounded-2xl border border-gray-150 p-6 shadow-sm">
        <div className="pb-4 border-b border-gray-100 flex items-center justify-between">
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-gray-805 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <span>月度院系核心数据指标横向对比分析图 (一致口径评价)</span>
            </h3>
            <p className="text-[11px] text-gray-400">包含填报进度、高度关注红线率、谈心闭环率的对等平视对比，反映不同教辅班级的管理状态</p>
          </div>
          
          <div className="flex items-center gap-2 text-[10px] font-semibold text-gray-400">
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-indigo-600 rounded"></span>填报完成率 Completion Rate</span>
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-emerald-500 rounded"></span>异常约谈闭环率 Closed-loop Rate</span>
          </div>
        </div>

        {/* Customized Visual Chart (Horizontal Bars) */}
        <div className="pt-6 space-y-6">
          {departments.map(dept => {
            const metrics = getDeptCalculatedMetrics(dept);
            return (
              <div key={dept.id} className="space-y-2">
                
                {/* Labeled Row header with Dean name */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-1.5">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-gray-700 w-44 truncate">{dept.name}</span>
                    <span className="text-[10px] bg-gray-50 text-gray-400 px-1.5 py-0.2 rounded font-normal">主管：{dept.deanName}</span>
                    <span className="text-[10px] bg-slate-50 text-slate-500 px-1.5 py-0.2 rounded font-mono">{dept.studentsCount} 名在籍</span>
                  </div>

                  <div className="flex items-center gap-4 text-[10.5px] font-medium text-gray-500">
                    <div>
                      <span>提报进度：</span>
                      <strong className="font-mono text-indigo-605 text-indigo-600">{metrics.reportedRate.toFixed(1)}%</strong>
                    </div>
                    <div className="border-l border-gray-200 pl-3">
                      <span>极高红线：</span>
                      <strong className="font-mono text-red-500">{metrics.totalHigh}人 ({metrics.highRiskRate.toFixed(1)}%)</strong>
                    </div>
                    <div className="border-l border-gray-200 pl-3">
                      <span>约谈跟踪闭环：</span>
                      <strong className="font-mono text-emerald-600 font-bold">{metrics.closedLoopPercentage.toFixed(0)}%</strong>
                    </div>
                  </div>
                </div>

                {/* Progress Indicators overlap block */}
                <div className="space-y-1.5 bg-gray-50/50 p-2.5 rounded-xl border border-gray-100">
                  {/* Bar 1: Completion */}
                  <div className="flex items-center gap-3">
                    <span className="text-[9px] text-gray-405 font-bold uppercase tracking-wider w-16">填报进度</span>
                    <div className="flex-1 bg-gray-200/60 h-2.5 rounded-full overflow-hidden relative">
                      <div 
                        className="h-full bg-gradient-to-r from-indigo-500 to-indigo-600 rounded-full transition-all duration-700"
                        style={{ width: `${metrics.reportedRate}%` }}
                      ></div>
                    </div>
                    <span className="text-[9.5px] font-mono text-indigo-600 font-bold w-10 text-right">{metrics.reportedRate.toFixed(0)}%</span>
                  </div>

                  {/* Bar 2: Closed Loop */}
                  <div className="flex items-center gap-3">
                    <span className="text-[9px] text-gray-450 font-bold uppercase tracking-wider w-16">干预闭环</span>
                    <div className="flex-1 bg-gray-200/60 h-2.5 rounded-full overflow-hidden relative">
                      <div 
                        className="h-full bg-gradient-to-r from-emerald-450 to-emerald-500 bg-emerald-500 rounded-full transition-all duration-700"
                        style={{ width: `${metrics.closedLoopPercentage}%` }}
                      ></div>
                    </div>
                    <span className="text-[9.5px] font-mono text-emerald-600 font-bold w-10 text-right">{metrics.closedLoopPercentage.toFixed(0)}%</span>
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      </div>

      {/* 🏢 MAIN COMPREHENSIVE VIEWGRID: BY COLLEGE & COUNSELOR DIMENSION */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        
        {/* Left Columns (Col 1 & 2): Core Grid table of colleges */}
        <div className="xl:col-span-2 bg-white rounded-2xl border border-gray-150 shadow-sm overflow-hidden flex flex-col justify-between">
          <div>
            <div className="px-6 py-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-gray-805 flex items-center gap-2">
                  <Building className="w-4.5 h-4.5 text-gray-500" />
                  <span>各二级部门及辅导员代班情况对齐表</span>
                </h3>
                <p className="text-[10px] text-gray-400">学工处可纵横穿透至多维探针数据，在统一参数标准下清晰对比。</p>
              </div>

              {/* Grid search and sorts */}
              <div className="flex items-center gap-2">
                {/* Search Term input */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input 
                    type="text" 
                    placeholder="输入学院/辅导员姓名..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-8 pr-3 py-1.5 rounded-xl border border-gray-200 text-xs w-48 outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                  {searchTerm && (
                    <button 
                      onClick={() => setSearchTerm("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-gray-400 hover:text-gray-700"
                    >
                      ×
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Sorting control row */}
            <div className="px-6 py-2.5 bg-gray-50/55 border-b border-gray-100 flex items-center justify-between text-[11px] font-bold text-gray-450 select-none">
              <span>二级院系及辅导员班级名录</span>
              
              <div className="flex items-center gap-4">
                <button 
                  onClick={() => toggleSort("reporting")}
                  className={`flex items-center gap-1 hover:text-gray-700 cursor-pointer ${sortField === "reporting" ? "text-indigo-600" : ""}`}
                >
                  <span>未报/提报进度</span>
                  <ArrowUpDown className="w-3 h-3" />
                </button>
                <button 
                  onClick={() => toggleSort("highRisk")}
                  className={`flex items-center gap-1 hover:text-gray-700 cursor-pointer ${sortField === "highRisk" ? "text-indigo-600" : ""}`}
                >
                  <span>高风险率</span>
                  <ArrowUpDown className="w-3 h-3" />
                </button>
                <button 
                  onClick={() => toggleSort("closing")}
                  className={`flex items-center gap-1 hover:text-gray-700 cursor-pointer ${sortField === "closing" ? "text-indigo-600" : ""}`}
                >
                  <span>约谈闭环率</span>
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Render items */}
            <div className="divide-y divide-gray-100">
              {sortedDepts.map(dept => {
                const metrics = getDeptCalculatedMetrics(dept);
                const hasMonthlyReport = dept.monthlyReports[selectedMonth]?.submitted;

                return (
                  <div key={dept.id} className="p-6 space-y-4 hover:bg-slate-50/40 transition-all">
                    {/* Primary College Row */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gray-50 p-3 rounded-xl border border-gray-200/55 shadow-2xs">
                      <div className="flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-indigo-600 shrink-0" />
                        <span className="font-bold text-xs text-gray-800">{dept.name}</span>
                        <span className="text-[10px] bg-white px-2 py-0.5 rounded border border-gray-200 text-gray-400">主管：{dept.deanName}</span>
                      </div>

                      <div className="flex items-center gap-3">
                        {/* Monthly state badge */}
                        {hasMonthlyReport ? (
                          <span className="text-[9.5px] bg-emerald-50 text-emerald-800 border border-emerald-200/60 px-2 py-0.5 rounded font-bold">
                            ✓ {selectedMonth}报告已呈批
                          </span>
                        ) : (
                          <span className="text-[9.5px] bg-amber-50 text-amber-700 border border-amber-200/55 px-2 py-0.5 rounded font-bold">
                            ⚠ {selectedMonth}报告延误催收
                          </span>
                        )}

                        <button 
                          onClick={() => setSelectedDeptId(dept.id)}
                          className="text-[10px] text-indigo-600 hover:text-indigo-800 font-bold flex items-center shrink-0 cursor-pointer"
                        >
                          <span>查看各月报告</span>
                          <ChevronRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    {/* Counselors lists inside this department (Horizontal view of Counselor data) */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pl-2">
                      {dept.counselors.map((c, cIdx) => {
                        const isNotified = notifiedCounselors.includes(c.name);
                        return (
                          <div key={cIdx} className="bg-white p-3.5 rounded-xl border border-gray-150 flex flex-col justify-between gap-3 shadow-3xs hover:border-gray-300 transition-all">
                            <div className="space-y-2">
                              {/* Identification */}
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <UserCheck className="w-3.5 h-3.5 text-gray-500 shrink-0" />
                                  <span className="font-bold text-xs text-gray-850">{c.name}</span>
                                </div>
                                <span className="text-[10px] text-gray-400 font-mono">{c.classesCount}个班 / {c.studentsCount}在籍</span>
                              </div>

                              {/* Detailed anomalies check grid (数据标准一致性反映) */}
                              <div className="grid grid-cols-3 gap-1.5 pt-1">
                                <div className="bg-slate-50/60 p-1 px-2 rounded border border-slate-100 text-center">
                                  <span className="text-[8px] text-gray-400 block font-normal">一卡通伙食骤减</span>
                                  <span className="font-mono text-amber-600 text-[11px] font-bold">{c.canteenAnomalies}人次</span>
                                </div>
                                <div className="bg-slate-50/60 p-1 px-2 rounded border border-slate-100 text-center">
                                  <span className="text-[8px] text-gray-400 block font-normal">门禁大规晚归</span>
                                  <span className="font-mono text-purple-600 text-[11px] font-bold">{c.curfewAnomalies}人次</span>
                                </div>
                                <div className="bg-slate-50/60 p-1 px-2 rounded border border-slate-100 text-center">
                                  <span className="text-[8px] text-gray-400 block font-normal">学术挂科濒危</span>
                                  <span className="font-mono text-red-500 text-[11px] font-bold">{c.academicAnomalies}人次</span>
                                </div>
                              </div>

                              {/* Progression */}
                              <div className="flex justify-between items-center pt-1 text-[11px] text-gray-500 border-t border-gray-100 mt-2">
                                <div>
                                  <span>暑期未提报：</span>
                                  <strong className={`font-mono font-bold ${c.unreportedCount > 5 ? "text-amber-600 animate-pulse" : "text-gray-600"}`}>
                                    {c.unreportedCount}人
                                  </strong>
                                </div>
                                <div className="border-l border-gray-150 pl-2.5">
                                  <span>高风险：</span>
                                  <strong className="font-mono text-red-600 font-bold">{c.highRiskCount}人</strong>
                                </div>
                                <div className="border-l border-gray-150 pl-2.5">
                                  <span>谈心已闭环：</span>
                                  <strong className="font-mono text-emerald-600 font-bold">
                                    {c.closedLoopCount} / {c.highRiskCount + c.mediumRiskCount}
                                  </strong>
                                </div>
                              </div>
                            </div>

                            {/* Alert/Remind operator action button */}
                            <div className="flex justify-end pt-2 border-t border-dashed border-gray-100">
                              <button
                                onClick={() => handleNotifyCounselor(c.name)}
                                disabled={isNotified}
                                className={`text-[10px] font-extrabold px-3 py-1 rounded-lg border transition duration-150 cursor-pointer ${
                                  isNotified 
                                    ? "bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed"
                                    : "bg-amber-50 hover:bg-amber-100 border-amber-250 text-amber-700 hover:shadow-3xs"
                                }`}
                              >
                                {isNotified ? "✓ 已企业微信提醒其闭环" : "✉ 催缴离校提报与整顿建议"}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-slate-50 p-4 border-t border-gray-100 text-center text-xs text-gray-400 font-semibold select-none">
            共列示 {sortedDepts.length} 个二级院系学院，全体 8 个行政教辅班组已被一致数据判定传感器所锚定。
          </div>
        </div>

        {/* Right Column (Col 3): Unified Monthly Report, Dispatcher, and Diagnostics Card */}
        <div className="space-y-6">
          
          <div className="bg-white rounded-2xl border border-gray-150 shadow-sm overflow-hidden flex flex-col">
            {/* Unified Header with Custom Switch Tabs */}
            <div className="bg-gradient-to-r from-indigo-50/40 via-indigo-50/10 to-transparent px-6 pt-5 pb-0 border-b border-gray-150">
              <div className="flex items-center justify-between pb-2">
                <h3 className="text-sm font-bold text-gray-805 flex items-center gap-1.5">
                  <Building className="w-4 h-4 text-indigo-650" />
                  <span>分校区学工专项备案与核心指令中枢</span>
                </h3>
                <span className="text-[10px] bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded font-bold font-mono">账期: {selectedMonth}</span>
              </div>
              
              {/* Tabs */}
              <div className="flex gap-4 border-b border-transparent">
                <button
                  onClick={() => setActiveRightTab("reports")}
                  className={`pb-3 text-xs font-bold transition-all relative cursor-pointer ${
                    activeRightTab === "reports"
                      ? "text-indigo-650 border-b-2 border-indigo-600 font-extrabold"
                      : "text-gray-450 hover:text-gray-700"
                  }`}
                >
                  📄 院系工作报告备案
                </button>
                <button
                  onClick={() => setActiveRightTab("dispatch")}
                  className={`pb-3 text-xs font-bold transition-all relative cursor-pointer ${
                    activeRightTab === "dispatch"
                      ? "text-indigo-650 border-b-2 border-indigo-600 font-extrabold"
                      : "text-gray-450 hover:text-gray-700"
                  }`}
                >
                  <span className="relative">
                    ✉ 快速指令分拨中枢
                    {/* Tiny pulsing indicator if slow recorders need attention */}
                    <span className="absolute -top-1 -right-2.5 w-1.5 h-1.5 bg-red-500 rounded-full animate-ping"></span>
                  </span>
                </button>
              </div>
            </div>

            {/* TAB CONTENTS */}
            {activeRightTab === "reports" ? (
              <div className="flex flex-col">
                {/* Department Picker for monthly report display */}
                <div className="p-4 border-b border-gray-100 bg-slate-50/50">
                  <label className="text-[10px] font-bold text-gray-450 uppercase tracking-wider block mb-2">选择要阅览工作报告的院系:</label>
                  <div className="flex flex-wrap gap-1.5">
                    {departments.map(d => {
                      const isActive = selectedDeptId === d.id || (selectedDeptId === "all" && d.id === "cs");
                      return (
                        <button
                          key={d.id}
                          onClick={() => setSelectedDeptId(d.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                            isActive 
                              ? "bg-indigo-600 text-white shadow-3xs" 
                              : "bg-white text-gray-500 hover:bg-gray-105 border border-gray-200"
                          }`}
                        >
                          {d.name.substring(0, 3)}..
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Report Content Panel */}
                {(() => {
                  const currentDept = departments.find(d => d.id === selectedDeptId) || departments[0];
                  const report = currentDept.monthlyReports[selectedMonth];

                  if (!report) {
                    return (
                      <div className="p-8 text-center text-xs text-gray-400 font-medium">
                        📭 本月尚未建立对应的德育及假期留归安全统计报告。
                      </div>
                    );
                  }

                  return (
                    <div className="p-5 space-y-4.5 text-left flex-1 flex flex-col justify-between">
                      <div className="space-y-4">
                        {/* Header profile of selected department report */}
                        <div className="pb-3 border-b border-gray-100 flex items-center justify-between">
                          <div>
                            <span className="text-xs font-bold text-gray-750 block">{currentDept.name} ({selectedMonth})</span>
                            <p className="text-[10px] text-gray-400">填报汇总人：{report.counselorReviewer}辅导员</p>
                          </div>
                          
                          <span className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full ${
                            report.submitted 
                              ? "bg-emerald-50 text-emerald-800 border border-emerald-150" 
                              : "bg-red-50 text-red-800 border border-red-150"
                          }`}>
                            {report.submitted ? "已盖章提交" : "延误催缴"}
                          </span>
                        </div>

                        {/* Closing overview */}
                        <div className="space-y-1.5 bg-gray-55 p-4 rounded-xl border border-gray-150">
                          <span className="text-[10px] font-bold text-indigo-700 block uppercase tracking-wider flex items-center gap-1">
                            <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                            学院月度育人总览与工作闭环总结
                          </span>
                          <p className="text-[11px] text-gray-600 leading-relaxed font-semibold">
                            {report.closingSummary}
                          </p>
                        </div>

                        {/* Key anomalies detected */}
                        <div className="space-y-2">
                          <span className="text-[10px] font-bold text-gray-405 block uppercase tracking-wider">
                            统一规则标准下触发的网格异常处理清单：
                          </span>
                          <ul className="space-y-1.5">
                            {report.keyAnomaliesFound.map((anomaly, index) => (
                              <li key={index} className="flex gap-2 items-start text-xs font-semibold text-gray-600 bg-amber-50/30 p-2 border border-amber-100 rounded-lg">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                                <span className="text-[11px] leading-tight font-medium">{anomaly}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* Care closed-loop active highlight case */}
                        <div className="space-y-1 bg-emerald-50/10 p-3.5 border border-emerald-150 rounded-xl">
                          <span className="text-[10.5px] font-extrabold text-emerald-800 block flex items-center gap-1 select-none">
                            🌟 优秀关怀闭环典型个案上报：
                          </span>
                          <p className="text-[11px] text-gray-650 font-semibold leading-relaxed">
                            {report.careActionHighlight}
                          </p>
                        </div>

                      </div>

                      {/* PDF download simulated trigger button (育人一键存档) */}
                      <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
                        <div className="text-left">
                          <span className="text-[9px] text-gray-400 block">电子归档编号:</span>
                          <span className="text-[10px] text-gray-450 font-mono inline-block max-w-[130px] truncate" title={report.auditFileName}>
                            {report.auditFileName}
                          </span>
                        </div>

                        <button
                          onClick={() => alert(`📥 正在拉取 ${currentDept.name} [${selectedMonth}] 的一致化育人月度工作总结与离校分析审计表，PDF安全归档包已下载至您的本地设备，准备上报校属党委学工部。`)}
                          type="button"
                          className="flex items-center gap-1 bg-indigo-600 hover:bg-indigo-700 transition duration-150 text-white font-bold px-3.5 py-1.5 text-xs rounded-xl hover:shadow-md cursor-pointer shrink-0"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>导出审计PDF存档</span>
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </div>
            ) : (
              <div className="p-5 space-y-4">
                {/* Statistics checklist header */}
                <div className="bg-indigo-50/30 p-4 rounded-xl border border-indigo-100 space-y-2">
                  <span className="text-[10.5px] font-extrabold text-indigo-900 block">
                    当前账期一致异常判定数据汇总
                  </span>
                  <div className="divide-y divide-indigo-100/50 space-y-2 text-[11px] text-gray-650">
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-gray-500">• 全校离校去向应提报人数</span>
                      <span className="font-mono text-gray-800 font-bold">1,845人 <span className="text-gray-400 font-normal text-[10px]">(已报 1,770)</span></span>
                    </div>
                    <div className="flex items-center justify-between pt-2">
                      <span className="text-gray-500">• 今日尚未提报统计差额</span>
                      <span className="font-mono text-amber-600 font-extrabold bg-amber-50 px-1.5 py-0.5 rounded border border-amber-100">75人仍属失联或未返</span>
                    </div>
                    <div className="flex items-center justify-between pt-2">
                      <span className="text-gray-500">• 物理门禁与就餐探针双重偏离预警</span>
                      <span className="font-mono text-red-500 font-extrabold bg-red-50 px-1.5 py-0.5 rounded border border-red-100">18人橙红深度预警</span>
                    </div>
                  </div>
                </div>

                {/* Dispatch command container */}
                <div className="space-y-3 pt-1">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-gray-450 uppercase tracking-wider block">学工处工作指令分拨快捷键:</span>
                    <p className="text-[11px] text-gray-400 leading-normal">
                      您可在下方快捷输入指定辅导员姓名，在校本一致判定阈值下：
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <input 
                      type="text" 
                      placeholder="分发给指定辅导员/班级，如 许静..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-xl border border-gray-200 outline-none text-xs focus:ring-1 focus:ring-indigo-500"
                    />
                    <button
                      onClick={() => {
                        if (!searchQuery) return;
                        handleNotifyCounselor(searchQuery);
                        setSearchQuery("");
                        alert(`✉ 快速企业微信指令已分拨至 [${searchQuery}] 辅导员处，促其比对学校高数/门禁/伙食三指标重构班里挂科补考高危学生的帮扶工作。`);
                      }}
                      className="bg-indigo-600 hover:bg-indigo-700 transition text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer shrink-0"
                    >
                      发送指令
                    </button>
                  </div>
                </div>

                {/* Secondary system tracking note */}
                <div className="p-3 bg-yellow-50/30 border border-yellow-105 rounded-xl text-[10px] leading-relaxed text-amber-800">
                  💡 <strong>智能提醒：</strong> 指令一击即达，企业微信工作群将同时生成专项待办通知，由各二级部门（许静、张明等老师）确认跟踪并在规定时限内于本系统反馈闭环。
                </div>
              </div>
            )}
          </div>

        </div>

      </div>

    </div>
  );
}
