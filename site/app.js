const app = document.getElementById('app');
const STUDENT_PAGE_CONFIG_KEY = 'offer-demo-student-page-config-v2';
const LEGACY_STUDENT_PAGE_CONFIG_KEY = 'offer-demo-student-page-config-v1';
const BOOKING_REQUESTS_KEY = 'offer-demo-booking-requests-v1';
const UI_STATE_KEY = 'offer-demo-ui-state-v1';
const BOOKING_SYNC_INTERVAL_MS = 3000;
let bookingSyncTimer = null;
let bookingSyncInFlight = false;

function deepClone(value) {
  return JSON.parse(JSON.stringify(value));
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getDefaultFaqs() {
  return {
    'コンサル': [
      { q: '入社後すぐに案件に入れますか？', a: '初期研修後、OJTを通じて段階的に案件参画します。若手の伴走体制を明示すると安心につながります。' },
      { q: '戦略案件ばかりですか？', a: '戦略だけでなく業務改革・IT構想・新規事業など幅広い案件があります。志向に応じて説明を出し分けます。' }
    ],
    'エンジニア': [
      { q: '技術選定に若手は関われますか？', a: '案件やチーム次第ですが、設計レビューや改善提案に参加できる余地があります。具体例提示が有効です。' },
      { q: '研修でどこまで身につきますか？', a: '基礎技術・開発フロー・クラウド基礎を中心に習得し、その後メンター伴走で実務接続します。' }
    ],
    '総合職': [
      { q: '総合職の配属はどのように決まりますか？', a: '本人志向・適性・事業状況を踏まえて決定します。初期の期待役割を具体的に伝えることが重要です。' },
      { q: '勤務地や異動の柔軟性はありますか？', a: '制度面だけでなく、実際の運用例をセットで伝えると不安解消につながります。' }
    ]
  };
}

function getDefaultStudentOverrides() {
  return {
    s1: {
      announcementTitle: '戦略・新規事業志向向けのご案内',
      announcementBody: 'Aさん向けに、戦略案件の立ち上がり事例と若手コンサルの成長ストーリーを優先表示しています。配属イメージを具体化しやすい内容です。',
      faqLead: '戦略・新規事業志向の方がよく持つ不安を中心に表示しています。',
      bookingNote: '戦略 / 新規事業に近い案件経験を持つ社員との面談を優先調整します。',
      recommendedMentor: '戦略コンサル 田中',
      contentTitle: 'Aさん向けおすすめコンテンツ',
      contentLead: '大学・志向領域・現在の不安をもとに、初回接点で見てほしい情報を出し分けています。',
      contentItems: [
        '若手戦略コンサルの1年目プロジェクト事例',
        '新規事業案件での成長機会インタビュー',
        '配属初期の支援体制とオンボーディング動画'
      ]
    },
    s2: {
      announcementTitle: '技術スタック確認を重視したご案内',
      announcementBody: 'Bさん向けに、クラウド・バックエンド領域の案件例と研修設計を優先表示しています。技術選定やメンター伴走の具体例を確認しやすい構成です。',
      faqLead: 'エンジニア内定者向けに、技術・研修・配属の不安を中心に表示しています。',
      bookingNote: 'バックエンド / クラウド経験のある現場社員との面談枠を優先案内します。',
      recommendedMentor: 'エンジニアマネージャー 佐藤',
      contentTitle: 'Bさん向けおすすめコンテンツ',
      contentLead: '専門性と現在の懸念から、確認優先度の高い技術情報を先に提示しています。',
      contentItems: [
        'AWS案件のアーキテクチャ事例まとめ',
        '研修後3か月の業務イメージとメンター制度',
        '技術選定レビューに若手が関わった実例'
      ]
    },
    s3: {
      announcementTitle: '比較検討中の方向けサポート',
      announcementBody: 'Cさん向けに、仕事内容の具体像・働き方・配属事例を優先表示しています。他社比較の軸を言語化しやすいように整理しています。',
      faqLead: '総合職内定者向けに、配属・仕事内容・働き方の不安を中心に表示しています。',
      bookingNote: '人事 / 事業企画の社員と、仕事内容を具体化する面談を優先設定します。',
      recommendedMentor: '人事 / 事業企画 村上',
      contentTitle: 'Cさん向けおすすめコンテンツ',
      contentLead: '比較検討フェーズでも判断しやすいよう、仕事内容と働き方に寄せた内容を表示しています。',
      contentItems: [
        '総合職の配属事例と1日の働き方',
        '同年代社員のキャリアストーリー',
        '勤務地・異動運用の実例インタビュー'
      ]
    }
  };
}


function createId(prefix = 'id') {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

function getDefaultMeetingSlots() {
  return [
    {
      id: 'slot-1',
      label: '5/20(水) 18:00-18:30',
      start: '2026-05-20T18:00',
      end: '2026-05-20T18:30',
      timezone: 'Asia/Tokyo',
      mode: 'Google Meet'
    },
    {
      id: 'slot-2',
      label: '5/21(木) 12:30-13:00',
      start: '2026-05-21T12:30',
      end: '2026-05-21T13:00',
      timezone: 'Asia/Tokyo',
      mode: 'Google Meet'
    },
    {
      id: 'slot-3',
      label: '5/22(金) 19:00-19:30',
      start: '2026-05-22T19:00',
      end: '2026-05-22T19:30',
      timezone: 'Asia/Tokyo',
      mode: 'Google Meet'
    }
  ];
}

function normalizeMeetingSlots(rawSlots, defaults) {
  const fallback = Array.isArray(defaults) ? defaults : getDefaultMeetingSlots();
  const incoming = Array.isArray(rawSlots) ? rawSlots : fallback;
  return incoming
    .map((item, index) => {
      if (typeof item === 'string') {
        const legacyFallback = fallback[index] || {};
        return {
          id: legacyFallback.id || createId('slot'),
          label: item.trim(),
          start: legacyFallback.start || '',
          end: legacyFallback.end || '',
          timezone: legacyFallback.timezone || 'Asia/Tokyo',
          mode: legacyFallback.mode || 'Google Meet'
        };
      }
      return {
        id: String(item?.id || fallback[index]?.id || createId('slot')).trim(),
        label: String(item?.label || item?.title || fallback[index]?.label || '').trim(),
        start: String(item?.start || fallback[index]?.start || '').trim(),
        end: String(item?.end || fallback[index]?.end || '').trim(),
        timezone: String(item?.timezone || fallback[index]?.timezone || 'Asia/Tokyo').trim() || 'Asia/Tokyo',
        mode: String(item?.mode || fallback[index]?.mode || 'Google Meet').trim() || 'Google Meet'
      };
    })
    .filter((item) => item.label);
}

function normalizeBookingRequests(rawRequests) {
  if (!Array.isArray(rawRequests)) return [];
  return rawRequests
    .map((item) => ({
      id: String(item?.id || createId('booking')).trim(),
      studentId: String(item?.studentId || '').trim(),
      studentName: String(item?.studentName || '').trim(),
      course: String(item?.course || '').trim(),
      studentEmail: String(item?.studentEmail || '').trim(),
      slotId: String(item?.slotId || '').trim(),
      slotLabel: String(item?.slotLabel || '').trim(),
      slotStart: String(item?.slotStart || '').trim(),
      slotEnd: String(item?.slotEnd || '').trim(),
      timezone: String(item?.timezone || 'Asia/Tokyo').trim() || 'Asia/Tokyo',
      mentor: String(item?.mentor || '').trim(),
      mentorEmail: String(item?.mentorEmail || '').trim(),
      note: String(item?.note || '').trim(),
      status: String(item?.status || 'pending').trim(),
      submittedAt: String(item?.submittedAt || '').trim(),
      approvedAt: String(item?.approvedAt || '').trim(),
      rejectedAt: String(item?.rejectedAt || '').trim(),
      calendarEventId: String(item?.calendarEventId || '').trim(),
      calendarEventLink: String(item?.calendarEventLink || '').trim(),
      meetLink: String(item?.meetLink || '').trim(),
      lastError: String(item?.lastError || '').trim()
    }))
    .filter((item) => item.studentId && item.slotId && item.slotLabel);
}

function getDefaultStudentPageConfig() {
  return {
    announcementTitle: '内定者向けサポートのお知らせ',
    announcementBody: '面談予約・FAQ・自己分析を通じて、入社前の不安を早めに整理できます。気になることはAI伴走チャットからいつでも相談してください。',
    faqLead: '不安が多いテーマを先回りして整理しています。コースを切り替えると質問内容も変わります。',
    bookingNote: '現在はオンライン面談を優先案内しています。面談後は要点を匿名化して運営側に共有します。',
    meetingSlots: getDefaultMeetingSlots(),
    faqs: getDefaultFaqs(),
    studentOverrides: getDefaultStudentOverrides()
  };
}

function normalizeFaqs(rawFaqs, defaults) {
  const fallback = defaults || getDefaultFaqs();
  const result = {};
  Object.keys(fallback).forEach((course) => {
    const incoming = Array.isArray(rawFaqs?.[course]) ? rawFaqs[course] : fallback[course];
    result[course] = incoming.map((item, index) => ({
      q: String(item?.q ?? fallback[course][index]?.q ?? '').trim(),
      a: String(item?.a ?? fallback[course][index]?.a ?? '').trim()
    }));
  });
  return result;
}

function normalizeStudentOverrides(rawOverrides, defaults) {
  const base = defaults || getDefaultStudentOverrides();
  const result = {};
  Object.keys(base).forEach((studentId) => {
    const incoming = rawOverrides?.[studentId] || {};
    result[studentId] = {
      announcementTitle: String(incoming.announcementTitle ?? base[studentId].announcementTitle ?? '').trim(),
      announcementBody: String(incoming.announcementBody ?? base[studentId].announcementBody ?? '').trim(),
      faqLead: String(incoming.faqLead ?? base[studentId].faqLead ?? '').trim(),
      bookingNote: String(incoming.bookingNote ?? base[studentId].bookingNote ?? '').trim(),
      recommendedMentor: String(incoming.recommendedMentor ?? base[studentId].recommendedMentor ?? '').trim(),
      contentTitle: String(incoming.contentTitle ?? base[studentId].contentTitle ?? '').trim(),
      contentLead: String(incoming.contentLead ?? base[studentId].contentLead ?? '').trim(),
      contentItems: (Array.isArray(incoming.contentItems) ? incoming.contentItems : base[studentId].contentItems)
        .map((item) => String(item ?? '').trim())
        .filter(Boolean)
    };
  });
  return result;
}

function mergeStudentPageConfig(raw) {
  const defaults = getDefaultStudentPageConfig();
  const legacySlots = [raw?.slot1, raw?.slot2, raw?.slot3].filter((item) => typeof item === 'string' && item.trim());
  const meetingSlots = Array.isArray(raw?.meetingSlots)
    ? normalizeMeetingSlots(raw.meetingSlots, defaults.meetingSlots)
    : legacySlots.length ? normalizeMeetingSlots(legacySlots, defaults.meetingSlots) : defaults.meetingSlots;

  return {
    announcementTitle: String(raw?.announcementTitle ?? defaults.announcementTitle).trim() || defaults.announcementTitle,
    announcementBody: String(raw?.announcementBody ?? defaults.announcementBody).trim() || defaults.announcementBody,
    faqLead: String(raw?.faqLead ?? defaults.faqLead).trim() || defaults.faqLead,
    bookingNote: String(raw?.bookingNote ?? defaults.bookingNote).trim() || defaults.bookingNote,
    meetingSlots,
    faqs: normalizeFaqs(raw?.faqs, defaults.faqs),
    studentOverrides: normalizeStudentOverrides(raw?.studentOverrides, defaults.studentOverrides)
  };
}

function loadStudentPageConfig() {
  try {
    const primary = window.localStorage.getItem(STUDENT_PAGE_CONFIG_KEY);
    if (primary) return mergeStudentPageConfig(JSON.parse(primary));
    const legacy = window.localStorage.getItem(LEGACY_STUDENT_PAGE_CONFIG_KEY);
    if (legacy) return mergeStudentPageConfig(JSON.parse(legacy));
    return null;
  } catch (error) {
    return null;
  }
}

function persistStudentPageConfig() {
  try {
    window.localStorage.setItem(STUDENT_PAGE_CONFIG_KEY, JSON.stringify(state.studentPageConfig));
  } catch (error) {
    // ignore demo-storage failures
  }
}

function loadBookingRequests() {
  try {
    return normalizeBookingRequests(JSON.parse(window.localStorage.getItem(BOOKING_REQUESTS_KEY) || '[]'));
  } catch (error) {
    return [];
  }
}

function persistBookingRequests() {
  try {
    window.localStorage.setItem(BOOKING_REQUESTS_KEY, JSON.stringify(state.bookingRequests));
  } catch (error) {
    // ignore demo-storage failures
  }
}

async function fetchSharedBookingRequests() {
  const response = await fetch('/api/booking-requests', { cache: 'no-store' });
  const result = await response.json();
  if (!response.ok) {
    throw new Error(result?.error || '予約申請データの取得に失敗しました。');
  }
  return normalizeBookingRequests(result?.items || []);
}

async function createSharedBookingRequest(item) {
  const response = await fetch('/api/booking-requests', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ item })
  });
  const result = await response.json();
  if (!response.ok) {
    throw new Error(result?.error || '予約申請データの保存に失敗しました。');
  }
  return normalizeBookingRequests(result?.items || []);
}

async function patchSharedBookingRequest(requestId, updates) {
  const response = await fetch('/api/booking-requests', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ requestId, updates })
  });
  const result = await response.json();
  if (!response.ok) {
    throw new Error(result?.error || '予約申請データの更新に失敗しました。');
  }
  return normalizeBookingRequests(result?.items || []);
}

async function syncBookingRequests({ silent = false } = {}) {
  if (bookingSyncInFlight) return state.bookingRequests;
  bookingSyncInFlight = true;
  try {
    const remoteItems = await fetchSharedBookingRequests();
    const remoteSerialized = JSON.stringify(remoteItems);
    const localSerialized = JSON.stringify(normalizeBookingRequests(state.bookingRequests));
    if (remoteSerialized !== localSerialized) {
      state.bookingRequests = remoteItems;
      persistBookingRequests();
      if (!getAvailableMeetingSlots().some((slot) => slot.id === state.selectedSlotId)) {
        state.selectedSlotId = getAvailableMeetingSlots()[0]?.id || getMeetingSlots()[0]?.id || '';
      }
      if (!silent) render();
    }
    return state.bookingRequests;
  } catch (error) {
    if (!silent) {
      console.warn(error?.message || 'booking sync failed');
    }
    return state.bookingRequests;
  } finally {
    bookingSyncInFlight = false;
  }
}

function startBookingSyncLoop() {
  if (bookingSyncTimer) return;
  bookingSyncTimer = window.setInterval(() => {
    syncBookingRequests();
  }, BOOKING_SYNC_INTERVAL_MS);
}

function loadUiState() {
  try {
    return JSON.parse(window.localStorage.getItem(UI_STATE_KEY) || 'null');
  } catch (error) {
    return null;
  }
}

function persistUiState() {
  try {
    window.localStorage.setItem(UI_STATE_KEY, JSON.stringify({
      role: state.role,
      adminPage: state.adminPage,
      studentPageManagerSection: state.studentPageManagerSection,
      selectedStudentId: state.selectedStudentId,
      selectedFaqCourse: state.selectedFaqCourse,
      studentPage: state.studentPage,
      selectedSlotId: state.selectedSlotId,
      reflectionDraft: state.reflectionDraft,
      chatDraft: state.chatDraft,
      studentAuthenticated: state.studentAuthenticated,
      adminAuthenticated: state.adminAuthenticated,
      studentLoginEmail: state.studentLoginEmail,
      studentLoginPass: state.studentLoginPass,
      adminLoginEmail: state.adminLoginEmail,
      adminLoginPass: state.adminLoginPass,
      bookingFormEmail: state.bookingFormEmail,
      bookingFormNote: state.bookingFormNote,
      bookingFeedback: state.bookingFeedback
    }));
  } catch (error) {
    // ignore demo-storage failures
  }
}

function applyUiState(snapshot) {
  if (!snapshot || typeof snapshot !== 'object') return;

  if (['student', 'admin'].includes(snapshot.role)) {
    state.role = snapshot.role;
  }
  if (typeof snapshot.adminPage === 'string') state.adminPage = snapshot.adminPage;
  if (typeof snapshot.studentPageManagerSection === 'string') state.studentPageManagerSection = snapshot.studentPageManagerSection;
  if (typeof snapshot.selectedStudentId === 'string' && students.some((student) => student.id === snapshot.selectedStudentId)) {
    state.selectedStudentId = snapshot.selectedStudentId;
  }
  if (typeof snapshot.selectedFaqCourse === 'string') state.selectedFaqCourse = snapshot.selectedFaqCourse;
  if (typeof snapshot.studentPage === 'string') state.studentPage = snapshot.studentPage;
  if (typeof snapshot.selectedSlotId === 'string') state.selectedSlotId = snapshot.selectedSlotId;
  if (typeof snapshot.reflectionDraft === 'string') state.reflectionDraft = snapshot.reflectionDraft;
  if (typeof snapshot.chatDraft === 'string') state.chatDraft = snapshot.chatDraft;
  state.studentAuthenticated = Boolean(snapshot.studentAuthenticated);
  state.adminAuthenticated = Boolean(snapshot.adminAuthenticated);
  if (typeof snapshot.studentLoginEmail === 'string') state.studentLoginEmail = snapshot.studentLoginEmail;
  if (typeof snapshot.studentLoginPass === 'string') state.studentLoginPass = snapshot.studentLoginPass;
  if (typeof snapshot.adminLoginEmail === 'string') state.adminLoginEmail = snapshot.adminLoginEmail;
  if (typeof snapshot.adminLoginPass === 'string') state.adminLoginPass = snapshot.adminLoginPass;
  if (typeof snapshot.bookingFormEmail === 'string') state.bookingFormEmail = snapshot.bookingFormEmail;
  if (typeof snapshot.bookingFormNote === 'string') state.bookingFormNote = snapshot.bookingFormNote;
  if (snapshot.bookingFeedback && typeof snapshot.bookingFeedback === 'object') {
    state.bookingFeedback = {
      type: String(snapshot.bookingFeedback.type || ''),
      message: String(snapshot.bookingFeedback.message || '')
    };
  }
}

function syncRoute(nextRole) {
  let path = '/';
  if (nextRole === 'student') path = '/student';
  if (nextRole === 'admin') path = '/admin';
  if (window.location.pathname !== path) {
    window.history.replaceState({}, '', path);
  }
}

function roleFromPath() {
  if (window.location.pathname.startsWith('/student')) return 'student';
  if (window.location.pathname.startsWith('/admin')) return 'admin';
  return null;
}

const students = [
  {
    id: 's1',
    name: 'Aさん',
    course: 'コンサル',
    university: '早稲田大学',
    faculty: '政治経済学部',
    region: '関東',
    graduationYear: 2027,
    specialty: '戦略・新規事業',
    aspiration: 78,
    concerns: ['配属の具体像が見えない', '若手の成長速度に不安'],
    replySpeed: 'fast',
    unreadDays: 0,
    keywords: ['成長機会', 'プロジェクト配属', '社員の雰囲気'],
    lastContact: '本日 09:15',
    trend: 'up',
    interviewFocus: '若手コンサルの立ち上がり、案件の裁量、入社後1年の支援体制',
    resumeSummary: '学生団体で新規事業提案PJを主導。論点整理、リサーチ、提案資料作成に強み。将来的には戦略策定と事業立ち上げの両方に関わりたい。',
    resumeText: 'ゼミでは市場分析と競争戦略を研究。インターンで経営企画補佐を経験し、仮説思考・資料作成・プレゼンに強み。若手でも裁量を持って成長できる環境を重視。',
    recentChats: [
      '新規事業寄りの案件に若手から関われるのか知りたいです。',
      '入社後1年目の成長スピードがイメージできると安心できます。',
      '他社よりも人の雰囲気はかなり良いと感じています。'
    ]
  },
  {
    id: 's2',
    name: 'Bさん',
    course: 'エンジニア',
    university: '東京理科大学',
    faculty: '創域情報学部',
    region: '関東',
    graduationYear: 2027,
    specialty: 'バックエンド / クラウド',
    aspiration: 61,
    concerns: ['技術スタックが合うか', '研修後の配属先が不透明'],
    replySpeed: 'medium',
    unreadDays: 2,
    keywords: ['AWS', '育成体制', 'アーキテクチャ'],
    lastContact: '2日前 18:32',
    trend: 'flat',
    interviewFocus: '技術スタック、研修内容、メンター制度',
    resumeSummary: 'バックエンド開発とクラウド構築を中心に学習。個人開発でNode.jsとAWSを用いたAPI構築経験あり。設計レビュー文化とメンター制度を重視。',
    resumeText: '研究では分散システムの性能最適化を扱う。長期インターンでAPI実装と運用改善に従事。技術選定に触れられる環境、クラウド案件、レビュー文化を志望条件に置いている。',
    recentChats: [
      '実際にどの技術スタックを使う案件が多いのか知りたいです。',
      '研修後すぐに希望と違う案件に入ることはありますか。',
      'AWSやバックエンド寄りの現場社員の話を聞けると判断しやすいです。'
    ]
  },
  {
    id: 's3',
    name: 'Cさん',
    course: '総合職',
    university: '同志社大学',
    faculty: '商学部',
    region: '関西',
    graduationYear: 2027,
    specialty: '事業企画 / 営業企画',
    aspiration: 42,
    concerns: ['他社比較が進んでいる', '仕事内容が抽象的に見える'],
    replySpeed: 'slow',
    unreadDays: 6,
    keywords: ['比較検討', '勤務地', '働き方'],
    lastContact: '6日前 20:10',
    trend: 'down',
    interviewFocus: '配属のリアル、働き方、同年代社員のキャリア',
    resumeSummary: '学園祭実行委員会で協賛営業と企画運営を担当。人と事業の間に立つ仕事に関心がある一方、配属や働き方が判断軸として大きい。',
    resumeText: '商学部でマーケティングを専攻。長期インターンでは営業企画補助とイベント集客を担当。他社も含めて比較中で、仕事内容の具体性・勤務地・キャリアパスの透明性を重視している。',
    recentChats: [
      '正直、まだ他社と迷っていて決めきれていません。',
      '総合職だと何をするのか、1日の働き方がもう少し具体的に知りたいです。',
      '勤務地や異動のリアルがわかると判断しやすいです。'
    ]
  }
];

const employees = [
  {
    id: 'e1',
    name: '戦略コンサル 田中',
    courses: ['コンサル'],
    specialties: ['戦略', '新規事業', '経営企画', '事業立ち上げ'],
    strengths: ['若手立ち上がり支援', '裁量の伝達', '成長機会の具体化'],
    concernTags: ['role-clarity', 'growth', 'project-fit'],
    universities: ['早稲田大学', '慶應義塾大学'],
    regions: ['関東']
  },
  {
    id: 'e2',
    name: 'エンジニアマネージャー 佐藤',
    courses: ['エンジニア'],
    specialties: ['バックエンド', 'クラウド', 'AWS', 'アーキテクチャ'],
    strengths: ['技術スタック説明', '研修設計', 'メンター制度'],
    concernTags: ['tech-fit', 'project-fit', 'growth'],
    universities: ['東京理科大学', '筑波大学'],
    regions: ['関東']
  },
  {
    id: 'e3',
    name: '人事 / 事業企画 村上',
    courses: ['総合職', 'コンサル'],
    specialties: ['事業企画', '営業企画', '配属説明', '働き方'],
    strengths: ['配属の具体化', 'キャリア説明', '比較検討フォロー'],
    concernTags: ['role-clarity', 'comparison', 'location'],
    universities: ['同志社大学', '関西学院大学'],
    regions: ['関西', '関東']
  },
  {
    id: 'e4',
    name: 'プロダクトエンジニア 伊藤',
    courses: ['エンジニア'],
    specialties: ['Node.js', 'API', 'SRE', '開発文化'],
    strengths: ['現場技術の具体例', 'レビュー文化', '実装のリアル'],
    concernTags: ['tech-fit', 'role-clarity'],
    universities: ['東京工業大学', '東京理科大学'],
    regions: ['関東']
  },
  {
    id: 'e5',
    name: '若手総合職 山本',
    courses: ['総合職'],
    specialties: ['営業企画', 'キャリア初期', '働き方', '同年代視点'],
    strengths: ['同年代のリアル', '働き方説明', '入社後イメージの言語化'],
    concernTags: ['comparison', 'location', 'growth'],
    universities: ['同志社大学', '立命館大学'],
    regions: ['関西']
  }
];

const state = {
  role: null,
  adminRole: '人事責任者',
  adminPage: 'dashboard',
  studentPageManagerSection: 'common',
  selectedStudentId: 's1',
  selectedFaqCourse: 'コンサル',
  studentPage: 'feed',
  selectedSlotId: 'slot-1',
  reflectionDraft: '',
  chatDraft: '',
  studentAuthenticated: false,
  adminAuthenticated: false,
  studentLoginEmail: 'demo.student@offer.local',
  studentLoginPass: 'demo1234',
  adminLoginEmail: 'admin.hr@offer.local',
  adminLoginPass: 'admin1234',
  bookingFormEmail: '',
  bookingFormNote: '',
  bookingFeedback: null,
  bookingRequests: [],
  chatHistory: [
    { from: 'bot', text: 'こんにちは。内定後の不安や迷いを整理する伴走AIです。気になっていることを自由に書いてください。' }
  ],
  studentPageConfig: getDefaultStudentPageConfig()
};

function getMeetingSlots() {
  return state.studentPageConfig.meetingSlots.filter((item) => item?.label);
}

function getActiveBookingRequests() {
  return state.bookingRequests.filter((item) => ['pending', 'approving', 'approved'].includes(item.status));
}

function getAvailableMeetingSlots() {
  const bookedIds = new Set(getActiveBookingRequests().map((item) => item.slotId));
  return getMeetingSlots().filter((slot) => !bookedIds.has(slot.id));
}

function findMeetingSlotById(slotId) {
  return getMeetingSlots().find((slot) => slot.id === slotId) || null;
}

function getSelectedMeetingSlot(slotList = getAvailableMeetingSlots()) {
  return slotList.find((slot) => slot.id === state.selectedSlotId) || slotList[0] || null;
}

function getStudentBookingRequests(studentId) {
  return state.bookingRequests
    .filter((item) => item.studentId === studentId)
    .sort((a, b) => String(b.submittedAt).localeCompare(String(a.submittedAt)));
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim());
}

function getBookingStatusMeta(status) {
  if (status === 'approved') return { label: '承認済み', className: 'high' };
  if (status === 'approving') return { label: 'カレンダー登録中', className: 'mid' };
  if (status === 'rejected') return { label: '差し戻し', className: 'low' };
  return { label: '承認待ち', className: 'mid' };
}

function getFaqsForCourse(course) {
  return state.studentPageConfig.faqs[course] || [];
}

function getStudent() {
  return students.find((student) => student.id === state.selectedStudentId) || students[0];
}

function normalizeText(value) {
  return String(value || '').toLowerCase();
}

function includesAny(text, words) {
  return words.some((word) => text.includes(word));
}

function countMatches(text, words) {
  return words.reduce((total, word) => total + (text.includes(word) ? 1 : 0), 0);
}

function getStudentAiProfile(student) {
  const resumeText = [student.resumeSummary, student.resumeText].filter(Boolean).join(' ');
  const chatText = Array.isArray(student.recentChats) ? student.recentChats.join(' ') : '';
  const combined = normalizeText([resumeText, chatText, student.concerns.join(' '), student.keywords.join(' ')].join(' '));
  const specialtyText = normalizeText(student.specialty);
  return {
    combined,
    resumeText,
    chatText,
    tags: {
      comparison: includesAny(combined, ['他社', '比較', '迷って', '決めきれ', '併願']),
      roleClarify: includesAny(combined, ['配属', '仕事内容', '何をする', '業務', '案件']),
      growth: includesAny(combined, ['成長', '裁量', '立ち上がり', '若手']),
      techFit: includesAny(combined, ['aws', 'クラウド', 'バックエンド', '技術スタック', 'アーキテクチャ', 'api']),
      location: includesAny(combined, ['勤務地', '異動', '働き方']),
      positiveAffinity: includesAny(combined, ['良いと感じ', '安心', '魅力', '志望', '惹かれて']),
      hesitation: includesAny(combined, ['不安', '迷って', '見えない', '抽象的', '不透明', '決めきれ'])
    },
    specialtyHits: {
      strategy: countMatches(specialtyText + ' ' + combined, ['戦略', '新規事業', '経営企画']),
      engineering: countMatches(specialtyText + ' ' + combined, ['バックエンド', 'クラウド', 'aws', 'api', 'アーキテクチャ']),
      business: countMatches(specialtyText + ' ' + combined, ['営業企画', '事業企画', 'マーケ', '働き方', '配属'])
    }
  };
}

function getMentorRecommendation(student) {
  const profile = getStudentAiProfile(student);
  const scored = employees.map((employee) => {
    let score = 0;
    const reasons = [];
    if (employee.courses.includes(student.course)) {
      score += 30;
      reasons.push(`${student.course}向け経験がある`);
    }
    const specialtyMatches = employee.specialties.filter((item) => normalizeText(student.specialty + ' ' + profile.combined).includes(normalizeText(item)));
    if (specialtyMatches.length) {
      score += specialtyMatches.length * 8;
      reasons.push(`専門領域が一致（${specialtyMatches.slice(0, 2).join('・')}）`);
    }
    if (profile.tags.roleClarify && employee.concernTags.includes('role-clarity')) {
      score += 10;
      reasons.push('仕事内容や配属の具体化に強い');
    }
    if (profile.tags.growth && employee.concernTags.includes('growth')) {
      score += 8;
      reasons.push('成長環境の説明に強い');
    }
    if (profile.tags.techFit && employee.concernTags.includes('tech-fit')) {
      score += 10;
      reasons.push('技術スタックの説明に強い');
    }
    if (profile.tags.comparison && employee.concernTags.includes('comparison')) {
      score += 9;
      reasons.push('比較検討中の学生フォローに向く');
    }
    if (profile.tags.location && employee.concernTags.includes('location')) {
      score += 8;
      reasons.push('勤務地・働き方の説明に向く');
    }
    if (employee.universities.includes(student.university)) {
      score += 6;
      reasons.push('出身大学との親和性が高い');
    }
    if (employee.regions.includes(student.region)) {
      score += 4;
      reasons.push('地域文脈を共有できる');
    }
    return { employee, score, reasons };
  }).sort((a, b) => b.score - a.score);

  const best = scored[0] || { employee: employees[0], score: 0, reasons: [] };
  return {
    employee: best.employee,
    score: best.score,
    reasons: best.reasons.slice(0, 3),
    ranked: scored
  };
}

function getFallbackMentor(student) {
  return getMentorRecommendation(student).employee.name;
}

function getStudentDisplayConfig(student) {
  const defaults = getDefaultStudentPageConfig();
  const defaultOverrides = defaults.studentOverrides[student.id] || {};
  const override = state.studentPageConfig.studentOverrides[student.id] || {};
  const inferredMentor = getMentorRecommendation(student).employee.name;
  return {
    announcementTitle: override.announcementTitle || defaultOverrides.announcementTitle || defaults.announcementTitle,
    announcementBody: override.announcementBody || defaultOverrides.announcementBody || defaults.announcementBody,
    faqLead: override.faqLead || defaultOverrides.faqLead || state.studentPageConfig.faqLead,
    bookingNote: override.bookingNote || defaultOverrides.bookingNote || state.studentPageConfig.bookingNote,
    recommendedMentor: override.recommendedMentor || inferredMentor,
    contentTitle: override.contentTitle || defaultOverrides.contentTitle || `${student.name}向けおすすめコンテンツ`,
    contentLead: override.contentLead || defaultOverrides.contentLead || '属性・専門性・心理ログをもとに表示しています。',
    contentItems: (override.contentItems && override.contentItems.length ? override.contentItems : defaultOverrides.contentItems) || []
  };
}

function getRisk(student) {
  const profile = getStudentAiProfile(student);
  let score = student.aspiration;
  const reasons = [];
  if (student.unreadDays >= 5) {
    score -= 22;
    reasons.push('未反応日数が5日以上');
  } else if (student.unreadDays >= 2) {
    score -= 10;
    reasons.push('返信にやや遅れがある');
  }
  if (student.replySpeed === 'slow') {
    score -= 12;
    reasons.push('返信速度が低下');
  } else if (student.replySpeed === 'fast') {
    score += 6;
    reasons.push('返信速度が良好');
  }
  if (student.concerns.length >= 2) {
    score -= 8;
    reasons.push('懸念点が複数ある');
  }
  if (student.trend === 'up') {
    score += 8;
    reasons.push('会話トーンが前向き');
  }
  if (student.trend === 'down') {
    score -= 14;
    reasons.push('会話トーンが弱含み');
  }
  if (profile.tags.comparison) {
    score -= 9;
    reasons.push('直近チャットで他社比較ワードが出ている');
  }
  if (profile.tags.roleClarify) {
    score -= 7;
    reasons.push('仕事内容・配属の具体像を求めている');
  }
  if (profile.tags.techFit && student.course === 'エンジニア') {
    score -= 6;
    reasons.push('技術スタック適合を慎重に見ている');
  }
  if (profile.tags.location) {
    score -= 6;
    reasons.push('勤務地や働き方が重要判断軸になっている');
  }
  if (profile.tags.hesitation) {
    score -= 7;
    reasons.push('チャット文面に迷い・不透明感がある');
  }
  if (profile.tags.positiveAffinity) {
    score += 4;
    reasons.push('ポジティブな反応が含まれている');
  }
  const bounded = Math.max(18, Math.min(92, score));
  let label = '中';
  let risk = 'mid';
  if (bounded >= 72) {
    label = '高';
    risk = 'high';
  } else if (bounded <= 49) {
    label = '低';
    risk = 'low';
  }
  return {
    score: bounded,
    label,
    risk,
    reasons: Array.from(new Set(reasons)).slice(0, 6),
    signalSummary: {
      comparison: profile.tags.comparison,
      roleClarify: profile.tags.roleClarify,
      techFit: profile.tags.techFit,
      location: profile.tags.location,
      hesitation: profile.tags.hesitation
    }
  };
}

function getAlerts() {
  return students
    .map((student) => ({ student, result: getRisk(student) }))
    .filter(({ student, result }) => student.unreadDays >= 2 || result.risk === 'low' || student.trend === 'down')
    .sort((a, b) => a.result.score - b.result.score);
}

function resetStudentExperience() {
  state.chatDraft = '';
  state.reflectionDraft = '';
  state.bookingFormNote = '';
  state.bookingFormEmail = '';
  state.bookingFeedback = null;
  state.chatHistory = [
    { from: 'bot', text: 'こんにちは。内定後の不安や迷いを整理する伴走AIです。気になっていることを自由に書いてください。' }
  ];
  state.studentPage = 'feed';
  state.selectedFaqCourse = getStudent().course;
  state.selectedSlotId = getAvailableMeetingSlots()[0]?.id || getMeetingSlots()[0]?.id || '';
}

function sendChat() {
  const text = state.chatDraft.trim();
  if (!text) return;
  state.chatHistory.push({ from: 'user', text });
  const student = getStudent();
  const suggestions = [];
  if (/不安|迷/.test(text)) suggestions.push(`今の不安は「${student.concerns[0]}」に近そうです。次の面談では、実際の配属例と若手社員の経験談を確認しましょう。`);
  if (/配属|案件|仕事/.test(text)) suggestions.push('配属のリアルを知りたいなら、初期配属の幅と案件アサインの決まり方を聞くのがおすすめです。');
  if (/比較|他社/.test(text)) suggestions.push('他社比較中なら、判断軸を「成長環境」「人」「仕事内容」に分けて整理すると迷いが減ります。');
  if (/研修|技術/.test(text)) suggestions.push('研修制度・メンター制度・最初の6か月の業務内容まで分解して確認すると安心感が高まります。');
  const fallback = `現時点の志望度は ${student.aspiration}/100 です。懸念は「${student.concerns.join(' / ')}」。次の一歩として、懸念を1つに絞って社員面談で具体例を確認しましょう。`;
  state.chatHistory.push({ from: 'bot', text: suggestions[0] || fallback });
  state.chatDraft = '';
  render();
}

function saveReflection() {
  if (!state.reflectionDraft.trim()) return;
  const student = getStudent();
  student.concerns = Array.from(new Set([...student.concerns, state.reflectionDraft.trim()]));
  student.aspiration = Math.max(25, Math.min(95, student.aspiration - 3));
  state.reflectionDraft = '';
  render();
}

async function submitBookingRequest() {
  const student = getStudent();
  const display = getStudentDisplayConfig(student);
  await syncBookingRequests({ silent: true });
  const selectedSlot = getSelectedMeetingSlot(getAvailableMeetingSlots());
  const email = state.bookingFormEmail.trim();
  const note = state.bookingFormNote.trim();

  if (!selectedSlot) {
    state.bookingFeedback = { type: 'error', message: '現在申請できる面談枠がありません。' };
    render();
    return;
  }
  if (!isValidEmail(email)) {
    state.bookingFeedback = { type: 'error', message: '予約確認に使うメールアドレスを正しく入力してください。' };
    render();
    return;
  }
  if (state.bookingRequests.some((item) => item.studentId === student.id && item.slotId === selectedSlot.id && ['pending', 'approving', 'approved'].includes(item.status))) {
    state.bookingFeedback = { type: 'error', message: 'この面談枠はすでに申請済みです。承認結果をお待ちください。' };
    render();
    return;
  }

  const nextRequest = {
    id: createId('booking'),
    studentId: student.id,
    studentName: student.name,
    course: student.course,
    studentEmail: email,
    slotId: selectedSlot.id,
    slotLabel: selectedSlot.label,
    slotStart: selectedSlot.start,
    slotEnd: selectedSlot.end,
    timezone: selectedSlot.timezone || 'Asia/Tokyo',
    mentor: display.recommendedMentor,
    mentorEmail: '',
    note,
    status: 'pending',
    submittedAt: new Date().toISOString(),
    approvedAt: '',
    rejectedAt: '',
    calendarEventId: '',
    calendarEventLink: '',
    meetLink: '',
    lastError: ''
  };

  try {
    state.bookingRequests = await createSharedBookingRequest(nextRequest);
    persistBookingRequests();
    state.bookingFormNote = '';
    state.bookingFeedback = { type: 'success', message: '面談予約を申請しました。人事承認後に、フロント上でカレンダー情報とMeetリンクを発行します。' };
    state.chatHistory.push({ from: 'bot', text: `面談予約を申請しました。${selectedSlot.label} の希望として人事に連携します。承認後にデモ用Meetリンクを表示します。` });
    state.selectedSlotId = getAvailableMeetingSlots()[0]?.id || '';
  } catch (error) {
    state.bookingFeedback = { type: 'error', message: error?.message || '面談予約の申請に失敗しました。' };
  }
  render();
}

function buildDemoCalendarLink(request) {
  const start = String(request.slotStart || '').replace(/[-:]/g, '');
  const end = String(request.slotEnd || '').replace(/[-:]/g, '');
  const dates = `${start}00/${end}00`;
  const details = [
    `学生名: ${request.studentName}`,
    `コース: ${request.course}`,
    `推奨社員: ${request.mentor}`,
    request.note ? `学生メモ: ${request.note}` : ''
  ].filter(Boolean).join('\n');
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(`内定者面談 | ${request.studentName}`)}&dates=${encodeURIComponent(dates)}&details=${encodeURIComponent(details)}`;
}

function buildDemoMeetLink(request) {
  const seed = request.id.replace(/[^a-z0-9]/gi, '').toLowerCase().slice(-10) || 'demomeet';
  return `https://meet.google.com/${seed.slice(0, 3)}-${seed.slice(3, 7)}-${seed.slice(7, 10)}`;
}

async function updateBookingMentorEmail(requestId, value) {
  state.bookingRequests = state.bookingRequests.map((item) => item.id === requestId ? {
    ...item,
    mentorEmail: String(value || '').trim()
  } : item);
  persistBookingRequests();
  try {
    state.bookingRequests = await patchSharedBookingRequest(requestId, {
      mentorEmail: String(value || '').trim()
    });
    persistBookingRequests();
  } catch (error) {
    console.warn(error?.message || 'mentor email sync failed');
  }
}

async function approveBookingRequest(requestId) {
  await syncBookingRequests({ silent: true });
  const request = state.bookingRequests.find((item) => item.id === requestId);
  if (!request) return;

  if (!isValidEmail(request.mentorEmail || '')) {
    state.bookingRequests = await patchSharedBookingRequest(requestId, {
      lastError: '社員メールアドレスを入力してください。'
    }).catch(() => state.bookingRequests.map((item) => item.id === requestId ? {
      ...item,
      lastError: '社員メールアドレスを入力してください。'
    } : item));
    persistBookingRequests();
    render();
    return;
  }

  state.bookingRequests = await patchSharedBookingRequest(requestId, {
    status: 'approving',
    lastError: ''
  }).catch(() => state.bookingRequests.map((item) => item.id === requestId ? { ...item, status: 'approving', lastError: '' } : item));
  persistBookingRequests();
  render();

  try {
    const response = await fetch('/api/calendar-bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        requestId: request.id,
        studentName: request.studentName,
        studentEmail: request.studentEmail,
        course: request.course,
        mentor: request.mentor,
        mentorEmail: request.mentorEmail,
        note: request.note,
        slot: {
          start: request.slotStart,
          end: request.slotEnd,
          timezone: request.timezone || 'Asia/Tokyo'
        }
      })
    });

    const result = await response.json();
    if (!response.ok) {
      throw new Error(result?.error || 'Google Calendar 連携に失敗しました。');
    }

    state.bookingRequests = await patchSharedBookingRequest(requestId, {
      status: 'approved',
      approvedAt: new Date().toISOString(),
      calendarEventId: result.eventId || '',
      calendarEventLink: result.eventLink || '',
      meetLink: result.meetLink || '',
      lastError: ''
    });
  } catch (error) {
    state.bookingRequests = await patchSharedBookingRequest(requestId, {
      status: 'pending',
      approvedAt: '',
      calendarEventId: '',
      calendarEventLink: '',
      meetLink: '',
      lastError: error?.message || 'Google Calendar 連携に失敗しました。'
    }).catch(() => state.bookingRequests.map((item) => item.id === requestId ? {
      ...item,
      status: 'pending',
      approvedAt: '',
      calendarEventId: '',
      calendarEventLink: '',
      meetLink: '',
      lastError: error?.message || 'Google Calendar 連携に失敗しました。'
    } : item));
  }

  persistBookingRequests();
  render();
}

async function rejectBookingRequest(requestId) {
  try {
    state.bookingRequests = await patchSharedBookingRequest(requestId, {
      status: 'rejected',
      rejectedAt: new Date().toISOString(),
      lastError: ''
    });
    persistBookingRequests();
  } catch (error) {
    state.bookingRequests = state.bookingRequests.map((item) => item.id === requestId ? {
      ...item,
      status: 'rejected',
      rejectedAt: new Date().toISOString(),
      lastError: ''
    } : item);
    persistBookingRequests();
  }
  render();
}

function renderLanding() {
  app.innerHTML = `
    <div class="shell">
      <div class="container">
        <div class="topbar">
          <div class="brand">
            <div class="brand-badge">承諾</div>
            <div>
              <h1>内定承諾率向上支援デモ</h1>
              <p>学生伴走AI × 管理運用画面のMVPモック</p>
            </div>
          </div>
        </div>
        <section class="hero">
          <div>
            <div class="kicker">MVP Demo</div>
            <h2>学生向けと管理者向けを、<br>別々の導線で体験できます。</h2>
            <p>学生と管理者でログイン画面を分離し、管理者側ではFAQ本文編集・学生別表示・面談枠追加削除まで管理できるようにしています。</p>
          </div>
          <div class="hero-metrics">
            <div class="metric-card"><span>学生用URL</span><strong>/student</strong><p>学生専用ログイン画面から開始</p></div>
            <div class="metric-card"><span>管理者用URL</span><strong>/admin</strong><p>管理者専用ログイン画面から開始</p></div>
            <div class="metric-card"><span>管理機能</span><strong>FAQ / 出し分け</strong><p>学生ごとの表示内容を編集可能</p></div>
            <div class="metric-card"><span>面談枠</span><strong>追加・削除</strong><p>候補枠を柔軟に管理</p></div>
          </div>
        </section>
        <div class="login-grid">
          <div class="login-card">
            <div class="kicker">Student Entry</div>
            <h2>学生ログインへ</h2>
            <p>学生専用のログイン画面へ遷移します。</p>
            <div style="margin-top:18px; display:flex; gap:12px; flex-wrap:wrap;">
              <button class="btn primary" id="open-student">学生用ページへ</button>
              <button class="btn soft" id="copy-student-url">学生用URL</button>
            </div>
          </div>
          <div class="login-card">
            <div class="kicker">Admin Entry</div>
            <h2>管理者ログインへ</h2>
            <p>管理者専用のログイン画面へ遷移します。</p>
            <div style="margin-top:18px; display:flex; gap:12px; flex-wrap:wrap;">
              <button class="btn primary" id="open-admin">管理者用ページへ</button>
              <button class="btn soft" id="copy-admin-url">管理者用URL</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
  document.getElementById('open-student').onclick = () => {
    state.role = 'student';
    syncRoute('student');
    render();
  };
  document.getElementById('open-admin').onclick = () => {
    state.role = 'admin';
    syncRoute('admin');
    render();
  };
  document.getElementById('copy-student-url').onclick = () => window.prompt('学生用URL', `${window.location.origin}/student`);
  document.getElementById('copy-admin-url').onclick = () => window.prompt('管理者用URL', `${window.location.origin}/admin`);
}

function renderStudentLogin() {
  app.innerHTML = `
    <div class="shell">
      <div class="container narrow-container">
        <div class="login-hero student-login-hero">
          <div class="kicker">Student Login</div>
          <h1>学生向けログイン</h1>
          <p>内定者専用の伴走ページです。AIチャット、FAQ、面談予約、自己分析リフレクションを利用できます。</p>
          <div class="login-demo-box">
            <strong>デモアカウント</strong>
            <p>メール: demo.student@offer.local<br>パスワード: demo1234</p>
          </div>
        </div>
        <section class="login-panel">
          <div class="kicker">Login Form</div>
          <h3>学生としてログイン</h3>
          <div class="stack compact-stack">
            <div>
              <label class="field-label">メールアドレス</label>
              <input id="student-email" value="${escapeHtml(state.studentLoginEmail)}" placeholder="student@example.com" />
            </div>
            <div>
              <label class="field-label">パスワード</label>
              <input id="student-pass" type="password" value="${escapeHtml(state.studentLoginPass)}" placeholder="password" />
            </div>
          </div>
          <div class="actions" style="margin-top:18px;">
            <button class="btn primary" id="student-login">ログイン</button>
            <button class="btn soft" id="student-demo-login">デモで入る</button>
            <button class="btn" id="back-home">トップへ戻る</button>
          </div>
        </section>
      </div>
    </div>
  `;
  document.getElementById('student-email').oninput = (e) => { state.studentLoginEmail = e.target.value; };
  document.getElementById('student-pass').oninput = (e) => { state.studentLoginPass = e.target.value; };
  document.getElementById('student-login').onclick = () => {
    state.studentAuthenticated = true;
    resetStudentExperience();
    render();
  };
  document.getElementById('student-demo-login').onclick = () => {
    state.studentLoginEmail = 'demo.student@offer.local';
    state.studentLoginPass = 'demo1234';
    state.studentAuthenticated = true;
    resetStudentExperience();
    render();
  };
  document.getElementById('back-home').onclick = () => {
    state.role = null;
    syncRoute(null);
    render();
  };
}

function renderAdminLogin() {
  app.innerHTML = `
    <div class="shell">
      <div class="container narrow-container">
        <div class="login-hero admin-login-hero">
          <div class="kicker">Admin Login</div>
          <h1>管理者向けログイン</h1>
          <p>管理画面です。承諾確度、離反予兆、通知メールに加え、FAQ本文・学生別表示・面談枠を管理できます。</p>
          <div class="login-demo-box">
            <strong>デモアカウント</strong>
            <p>メール: admin.hr@offer.local<br>パスワード: admin1234</p>
          </div>
        </div>
        <section class="login-panel">
          <div class="kicker">Admin Access</div>
          <h3>管理者としてログイン</h3>
          <div class="stack compact-stack">
            <div>
              <label class="field-label">メールアドレス</label>
              <input id="admin-email" value="${escapeHtml(state.adminLoginEmail)}" placeholder="admin@example.com" />
            </div>
            <div>
              <label class="field-label">パスワード</label>
              <input id="admin-pass" type="password" value="${escapeHtml(state.adminLoginPass)}" placeholder="password" />
            </div>
          </div>
          <div class="actions" style="margin-top:18px;">
            <button class="btn primary" id="admin-login">ログイン</button>
            <button class="btn soft" id="admin-demo-login">デモで入る</button>
            <button class="btn" id="back-home">トップへ戻る</button>
          </div>
        </section>
      </div>
    </div>
  `;
  document.getElementById('admin-email').oninput = (e) => { state.adminLoginEmail = e.target.value; };
  document.getElementById('admin-pass').oninput = (e) => { state.adminLoginPass = e.target.value; };
  document.getElementById('admin-login').onclick = () => {
    state.adminAuthenticated = true;
    state.adminPage = 'dashboard';
    render();
  };
  document.getElementById('admin-demo-login').onclick = () => {
    state.adminLoginEmail = 'admin.hr@offer.local';
    state.adminLoginPass = 'admin1234';
    state.adminAuthenticated = true;
    state.adminPage = 'dashboard';
    render();
  };
  document.getElementById('back-home').onclick = () => {
    state.role = null;
    syncRoute(null);
    render();
  };
}


function renderStudent() {
  const student = getStudent();
  const result = getRisk(student);
  const faqs = getFaqsForCourse(state.selectedFaqCourse);
  const meetingSlots = getAvailableMeetingSlots();
  const selectedSlot = getSelectedMeetingSlot(meetingSlots);
  const display = getStudentDisplayConfig(student);
  const bookingRequests = getStudentBookingRequests(student.id);
  const latestBooking = bookingRequests[0] || null;
  const latestBookingStatus = latestBooking ? getBookingStatusMeta(latestBooking.status) : null;
  const studentPages = [
    { id: 'feed', label: 'おすすめ', kicker: 'Personalized Feed' },
    { id: 'chat', label: 'AIチャット', kicker: 'AI Chat' },
    { id: 'faq', label: 'FAQ', kicker: 'FAQ' },
    { id: 'booking', label: '面談予約', kicker: 'Scheduler' },
    { id: 'reflection', label: '自己分析', kicker: 'Reflection' }
  ];
  if (!studentPages.some((page) => page.id === state.studentPage)) state.studentPage = 'feed';

  const studentContentByPage = {
    feed: () => `
      <section class="card">
        <div class="kicker">Personalized Feed</div>
        <h3>${escapeHtml(display.contentTitle)}</h3>
        <p>${escapeHtml(display.contentLead)}</p>
        <div class="stack compact-stack">
          ${display.contentItems.map((item, index) => `<div class="faq-item"><strong>おすすめ ${index + 1}</strong><p style="margin:8px 0 0; color:var(--muted);">${escapeHtml(item)}</p></div>`).join('')}
        </div>
      </section>
    `,
    chat: () => `
      <section class="card">
        <div class="kicker">AI Chat</div>
        <h3>キャリア支援AIチャット</h3>
        <p>ES・面談メモ・心理ログを踏まえ、不安の言語化と次アクションを支援します。</p>
        <div class="chat-box">
          ${state.chatHistory.map((msg) => `<div class="msg ${msg.from}">${escapeHtml(msg.text)}</div>`).join('')}
        </div>
        <div class="input-row">
          <input id="chat-input" value="${escapeHtml(state.chatDraft)}" placeholder="例: 配属のリアルが見えなくて不安です" />
          <button class="btn primary" id="send-chat">送信</button>
        </div>
      </section>
    `,
    faq: () => `
      <section class="card">
        <div class="kicker">FAQ</div>
        <h3>コース別FAQ</h3>
        <p>${escapeHtml(display.faqLead)}</p>
        <div class="input-row" style="margin-top:0; margin-bottom:12px;">
          <select id="faq-course">
            ${Object.keys(state.studentPageConfig.faqs).map((course) => `<option value="${escapeHtml(course)}" ${course === state.selectedFaqCourse ? 'selected' : ''}>${escapeHtml(course)}</option>`).join('')}
          </select>
        </div>
        ${faqs.map((item) => `<div class="faq-item"><strong>${escapeHtml(item.q)}</strong><p style="margin:10px 0 0; color:var(--muted);">${escapeHtml(item.a)}</p></div>`).join('')}
      </section>
    `,
    booking: () => `
      <section class="card">
        <div class="kicker">Scheduler</div>
        <h3>面談予約</h3>
        <p>${escapeHtml(display.bookingNote)}</p>
        <div style="margin-top:14px;" class="stack compact-stack">
          ${meetingSlots.length
            ? meetingSlots.map((slot) => `<div class="slot ${selectedSlot && selectedSlot.id === slot.id ? 'active' : ''}" data-slot-id="${escapeHtml(slot.id)}"><strong>${escapeHtml(slot.label)}</strong><p style="margin:8px 0 0; color:var(--muted);">${escapeHtml(slot.mode || 'Google Meet')} / ${escapeHtml(slot.timezone || 'Asia/Tokyo')}</p></div>`).join('')
            : '<div class="faq-item"><strong>現在申請できる面談枠はありません</strong><p style="margin:8px 0 0; color:var(--muted);">管理者が承認待ち申請を処理すると、新しい枠が再度公開されます。</p></div>'}
        </div>
        <div class="booking-form-grid" style="margin-top:14px;">
          <div>
            <label class="field-label">招待メール送付先</label>
            <input id="booking-email" value="${escapeHtml(state.bookingFormEmail)}" placeholder="student@example.com" />
          </div>
          <div>
            <label class="field-label">補足メモ（任意）</label>
            <textarea id="booking-note" placeholder="話したいテーマ、確認したい不安など">${escapeHtml(state.bookingFormNote)}</textarea>
          </div>
        </div>
        ${state.bookingFeedback ? `<div class="booking-feedback ${state.bookingFeedback.type === 'success' ? 'success' : 'error'}">${escapeHtml(state.bookingFeedback.message)}</div>` : ''}
        <div style="margin-top:14px; display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
          <button class="btn primary" id="book-slot" ${selectedSlot ? '' : 'disabled'}>この枠で予約申請する</button>
          <span class="tag">現在の選択: ${escapeHtml(selectedSlot?.label || '未選択')}</span>
        </div>
        ${latestBooking ? `
          <div class="faq-item" style="margin-top:16px;">
            <div style="display:flex; justify-content:space-between; gap:12px; align-items:center; flex-wrap:wrap;">
              <strong>直近の予約申請</strong>
              <span class="score-pill ${latestBookingStatus.className}">${latestBookingStatus.label}</span>
            </div>
            <p style="margin:8px 0 0; color:var(--muted);">${escapeHtml(latestBooking.slotLabel)} / ${escapeHtml(latestBooking.studentEmail)}</p>
            ${latestBooking.meetLink ? `<p style="margin:8px 0 0; color:var(--muted);">Meet: <a href="${escapeHtml(latestBooking.meetLink)}" target="_blank" rel="noreferrer">${escapeHtml(latestBooking.meetLink)}</a></p>` : ''}
            ${latestBooking.lastError ? `<p style="margin:8px 0 0; color:${latestBooking.status === 'approved' ? 'var(--muted)' : '#c53030'};">${latestBooking.status === 'approved' ? '注記' : '差し戻し理由'}: ${escapeHtml(latestBooking.lastError)}</p>` : ''}
          </div>
        ` : ''}
      </section>
    `,
    reflection: () => `
      <section class="card">
        <div class="kicker">Reflection</div>
        <h3>自己分析リフレクション</h3>
        <p>今の志望度や懸念を言語化し、次回接点で深掘りすべき論点を整理します。</p>
        <textarea id="reflection-input" placeholder="例: 他社と比べたときに、入社後3年の成長イメージがまだ曖昧です">${escapeHtml(state.reflectionDraft)}</textarea>
        <div style="margin-top:12px; display:flex; gap:12px; flex-wrap:wrap;">
          <button class="btn primary" id="save-reflection">リフレクションを保存</button>
          <span class="tag">匿名化して管理者に共有</span>
        </div>
        <div style="margin-top:16px;">
          <strong>現在の懸念</strong>
          ${student.concerns.map((item) => `<div class="reflection-item">${escapeHtml(item)}</div>`).join('')}
        </div>
      </section>
    `
  };

  app.innerHTML = `
    <div class="shell">
      <div class="container">
        <div class="student-layout student-shell">
          <aside class="sidebar student-sidebar-column">
            <div class="student-sidebar-brand-block">
              <div class="profile-card student-sidebar-brand-card">
                <div class="brand student-sidebar-brand">
                  <div class="brand-badge">伴走</div>
                  <div>
                    <h2>学生向け伴走画面</h2>
                    <p>${escapeHtml(student.name)} 向けのパーソナライズド体験</p>
                  </div>
                </div>
              </div>
            </div>
            <div class="profile-card student-sidebar-card">
              <div class="avatar">${escapeHtml(student.name.slice(0, 1))}</div>
              <h3 style="margin-bottom:6px;">${escapeHtml(student.name)}</h3>
              <div class="pill-row">
                <span class="tag">${escapeHtml(student.course)}</span>
                <span class="tag">${escapeHtml(student.specialty)}</span>
              </div>
              <div style="margin-top:12px;">
                <span class="score-pill ${result.risk === 'high' ? 'high' : result.risk === 'mid' ? 'mid' : 'low'}">承諾確度 ${result.score}%</span>
              </div>
              <div class="profile-meta">
                <div class="meta-row"><span>大学</span><strong>${escapeHtml(student.university)}</strong></div>
                <div class="meta-row"><span>学部</span><strong>${escapeHtml(student.faculty)}</strong></div>
                <div class="meta-row"><span>地域</span><strong>${escapeHtml(student.region)}</strong></div>
                <div class="meta-row"><span>卒業年度</span><strong>${escapeHtml(student.graduationYear)}</strong></div>
                <div class="meta-row"><span>最終接点</span><strong>${escapeHtml(student.lastContact)}</strong></div>
              </div>
              <div class="student-sidebar-footer">
                <button class="btn student-logout-btn" id="student-logout">ログアウト</button>
              </div>
            </div>
          </aside>
          <main class="stack student-main-area">
            <div class="admin-nav-list student-flow-nav-list">
              ${studentPages.map((page) => `
                <button class="admin-nav-item ${page.id === state.studentPage ? 'active' : ''}" data-student-page="${page.id}">
                  <span>${escapeHtml(page.label)}</span>
                  <small>${escapeHtml(page.kicker)}</small>
                </button>
              `).join('')}
            </div>
            <div class="student-content-panel">
              ${studentContentByPage[state.studentPage]()}
            </div>
          </main>
        </div>
      </div>
    </div>
  `;
  document.getElementById('student-logout').onclick = () => {
    state.studentAuthenticated = false;
    render();
  };
  document.querySelectorAll('[data-student-page]').forEach((node) => {
    node.onclick = () => {
      state.studentPage = node.dataset.studentPage;
      render();
    };
  });
  const faqCourse = document.getElementById('faq-course');
  if (faqCourse) faqCourse.onchange = (e) => { state.selectedFaqCourse = e.target.value; render(); };
  const chatInput = document.getElementById('chat-input');
  if (chatInput) chatInput.oninput = (e) => { state.chatDraft = e.target.value; };
  const sendChatButton = document.getElementById('send-chat');
  if (sendChatButton) sendChatButton.onclick = sendChat;
  const reflectionInput = document.getElementById('reflection-input');
  if (reflectionInput) reflectionInput.oninput = (e) => { state.reflectionDraft = e.target.value; };
  const saveReflectionButton = document.getElementById('save-reflection');
  if (saveReflectionButton) saveReflectionButton.onclick = saveReflection;
  const bookingEmail = document.getElementById('booking-email');
  if (bookingEmail) bookingEmail.oninput = (e) => { state.bookingFormEmail = e.target.value; };
  const bookingNote = document.getElementById('booking-note');
  if (bookingNote) bookingNote.oninput = (e) => { state.bookingFormNote = e.target.value; };
  document.querySelectorAll('[data-slot-id]').forEach((node) => {
    node.onclick = () => { state.selectedSlotId = node.dataset.slotId; render(); };
  });
  const bookButton = document.getElementById('book-slot');
  if (bookButton) bookButton.onclick = submitBookingRequest;
}

function renderAdmin() {
  const alerts = getAlerts();
  const avgScore = Math.round(students.reduce((sum, student) => sum + getRisk(student).score, 0) / students.length);
  const highRiskCount = alerts.filter(({ result }) => result.risk === 'low').length;
  const responseLag = students.filter((student) => student.unreadDays >= 2).length;
  const selected = getStudent();
  const selectedRisk = getRisk(selected);
  const adminPages = [
    { id: 'dashboard', label: 'ダッシュボード', kicker: 'Overview' },
    { id: 'engagement', label: '承諾確度一覧', kicker: 'Engagement' },
    { id: 'alerts', label: '離反予兆アラート', kicker: 'Alert' },
    { id: 'student-detail', label: '学生詳細 / 評価理由', kicker: 'Reasoning' },
    { id: 'booking-approvals', label: '面談予約承認', kicker: 'Booking Approval' },
    { id: 'mail-queue', label: '通知メール', kicker: 'Mail Queue' },
    { id: 'student-page-manager', label: '学生ページ管理', kicker: 'Student CMS' }
  ];
  if (!adminPages.some((page) => page.id === state.adminPage)) state.adminPage = 'dashboard';
  const currentPage = adminPages.find((page) => page.id === state.adminPage);

  function renderDashboardPage() {
    return `
      <section class="card">
        <div class="kicker">Dashboard KPI</div>
        <div class="kpi-grid">
          <div class="kpi"><span>対象内定者数</span><strong>${students.length}</strong></div>
          <div class="kpi"><span>平均承諾確度</span><strong>${avgScore}%</strong></div>
          <div class="kpi"><span>重点フォロー対象</span><strong>${highRiskCount}名</strong></div>
          <div class="kpi"><span>返信停滞</span><strong>${responseLag}名</strong></div>
          <div class="kpi"><span>承認待ち予約</span><strong>${state.bookingRequests.filter((item) => item.status === 'pending').length}件</strong></div>
        </div>
      </section>
      <div class="section-grid">
        <section class="card col-7">
          <div class="kicker">Priority Students</div>
          <h3>優先フォロー対象</h3>
          <div class="student-table">
            ${students.map((student) => {
              const result = getRisk(student);
              return `<div class="student-row" data-student="${student.id}">
                <div>
                  <header>${escapeHtml(student.name)} <span class="tag">${escapeHtml(student.course)}</span></header>
                  <p style="margin:6px 0 0; color:var(--muted);">${escapeHtml(student.university)} / ${escapeHtml(student.specialty)}</p>
                </div>
                <div><span class="score-pill ${result.risk === 'high' ? 'high' : result.risk === 'mid' ? 'mid' : 'low'}">${result.score}%</span></div>
                <div>${student.unreadDays}日未反応</div>
                <div style="color:var(--muted);">${escapeHtml(result.reasons.slice(0, 2).join(' / '))}</div>
              </div>`;
            }).join('')}
          </div>
        </section>
        <section class="card col-5">
          <div class="kicker">Today's Summary</div>
          <h3>本日の運用サマリー</h3>
          <div class="stack compact-stack">
            <div class="faq-item"><strong>即時対応推奨</strong><p style="margin:8px 0 0; color:var(--muted);">Cさんは未反応6日かつ比較検討ワードが増加。面談打診または電話接点を推奨。</p></div>
            <div class="faq-item"><strong>再確認推奨</strong><p style="margin:8px 0 0; color:var(--muted);">Bさんは技術スタック不安が継続。現場社員との接点設計が有効です。</p></div>
            <div class="faq-item"><strong>学生ページ管理</strong><p style="margin:8px 0 0; color:var(--muted);">FAQ本文の編集、学生ごとの表示文面の変更、面談枠の追加削除を実行できます。</p></div>
            <div class="faq-item"><strong>面談予約承認</strong><p style="margin:8px 0 0; color:var(--muted);">学生申請を承認すると、フロントエンド上でデモ用のカレンダー情報とMeetリンクを発行します。</p></div>
          </div>
        </section>
      </div>
    `;
  }

  function renderEngagementPage() {
    return `
      <section class="card">
        <div class="kicker">Engagement</div>
        <h3>内定者一覧と承諾確度</h3>
        <div class="student-table">
          ${students.map((student) => {
            const result = getRisk(student);
            return `<div class="student-row" data-student="${student.id}">
                <div>
                  <header>${escapeHtml(student.name)} <span class="tag">${escapeHtml(student.course)}</span></header>
                  <p style="margin:6px 0 0; color:var(--muted);">${escapeHtml(student.university)} / ${escapeHtml(student.faculty)} / ${escapeHtml(student.specialty)}</p>
                </div>
                <div><span class="score-pill ${result.risk === 'high' ? 'high' : result.risk === 'mid' ? 'mid' : 'low'}">${result.score}%</span></div>
                <div>${student.unreadDays}日未反応</div>
                <div style="color:var(--muted);">${escapeHtml(result.reasons.join(' / '))}</div>
              </div>`;
          }).join('')}
        </div>
      </section>
    `;
  }

  function renderAlertsPage() {
    return `
      <section class="card">
        <div class="kicker">Alert</div>
        <h3>離反予兆アラート</h3>
        <div class="stack compact-stack">
          ${alerts.map(({ student, result }) => `
            <div class="alert-item ${result.risk === 'low' ? 'high' : 'mid'}" data-student="${student.id}">
              <div style="display:flex; justify-content:space-between; gap:12px; align-items:center; flex-wrap:wrap;">
                <strong>${escapeHtml(student.name)} / ${escapeHtml(student.course)}</strong>
                <span class="score-pill ${result.risk === 'high' ? 'high' : result.risk === 'mid' ? 'mid' : 'low'}">${result.score}%</span>
              </div>
              <p style="margin:8px 0 0; color:var(--muted);">最終接点: ${escapeHtml(student.lastContact)} / キーワード: ${escapeHtml(student.keywords.join('・'))}</p>
              <ul class="reason-list">${result.reasons.map((reason) => `<li>${escapeHtml(reason)}</li>`).join('')}</ul>
            </div>`).join('')}
        </div>
      </section>
    `;
  }

  function renderStudentDetailPage() {
    const display = getStudentDisplayConfig(selected);
    const mentorRecommendation = getMentorRecommendation(selected);
    return `
      <section class="card">
        <div class="kicker">Reasoning</div>
        <h3>学生詳細 / 評価理由</h3>
        <div class="detail-grid">
          <div class="faq-item">
            <strong>${escapeHtml(selected.name)} / ${escapeHtml(selected.course)}</strong>
            <p style="color:var(--muted);">${escapeHtml(selected.university)} / ${escapeHtml(selected.faculty)} / ${escapeHtml(selected.region)} / ${escapeHtml(selected.graduationYear)}卒</p>
            <div class="pill-row">
              <span class="tag">志望領域: ${escapeHtml(selected.specialty)}</span>
              <span class="tag">会話キーワード: ${escapeHtml(selected.keywords.join('・'))}</span>
            </div>
            <ul class="reason-list">
              ${selectedRisk.reasons.map((reason) => `<li>${escapeHtml(reason)}</li>`).join('')}
            </ul>
          </div>
          <div class="faq-item">
            <strong>AIマッチング結果</strong>
            <p style="margin:8px 0 0;"><strong>${escapeHtml(mentorRecommendation.employee.name)}</strong></p>
            <ul class="reason-list">
              ${mentorRecommendation.reasons.map((reason) => `<li>${escapeHtml(reason)}</li>`).join('')}
            </ul>
            <p style="margin-top:14px;"><strong>次回面談で話すべき話題</strong><br>${escapeHtml(selected.interviewFocus)}</p>
          </div>
        </div>
        <div class="detail-grid" style="margin-top:18px;">
          <div class="faq-item">
            <strong>履歴書 / ES要約</strong>
            <p style="margin:10px 0 0; color:var(--muted);">${escapeHtml(selected.resumeSummary || '未登録')}</p>
            <p style="margin:10px 0 0; color:var(--muted);">${escapeHtml(selected.resumeText || '')}</p>
          </div>
          <div class="faq-item">
            <strong>直近チャット抜粋</strong>
            ${(selected.recentChats || []).map((item) => `<div class="reflection-item">${escapeHtml(item)}</div>`).join('')}
            <p style="margin-top:14px;"><strong>現在の学生向け表示</strong><br>${escapeHtml(display.announcementTitle)} / 面談予約説明: ${escapeHtml(display.bookingNote)}</p>
          </div>
        </div>
        <div style="margin-top:18px;" class="student-table">
          ${students.map((student) => `<div class="student-row" data-student="${student.id}">
              <div>
                <header>${escapeHtml(student.name)} <span class="tag">${escapeHtml(student.course)}</span></header>
                <p style="margin:6px 0 0; color:var(--muted);">${escapeHtml(student.university)}</p>
              </div>
              <div><span class="tag">選択</span></div>
              <div>${student.unreadDays}日未反応</div>
              <div style="color:var(--muted);">クリックで詳細を切替</div>
            </div>`).join('')}
        </div>
      </section>
    `;
  }

  function renderMailQueuePage() {
    return `
      <section class="card">
        <div class="kicker">Mail Queue</div>
        <h3>通知メールモック</h3>
        <div class="stack compact-stack">
          ${alerts.map(({ student, result }, idx) => `
            <div class="mail-item" data-student="${student.id}">
              <div style="display:flex; justify-content:space-between; gap:12px; align-items:center; flex-wrap:wrap;">
                <strong>${escapeHtml(student.name)} のフォロー通知</strong>
                <span class="mail-status ${idx === 0 ? 'sent' : 'pending'}">${idx === 0 ? '送信済み' : '送信予定'}</span>
              </div>
              <p style="margin:8px 0 0; color:var(--muted);">宛先: ${state.adminRole === '人事責任者' ? 'hr-owner@example.com' : 'ops-team@example.com'} / 理由: ${escapeHtml(result.reasons[0])}</p>
              <p style="margin:8px 0 0; color:var(--muted);">推奨アクション: ${escapeHtml(student.interviewFocus)}</p>
            </div>`).join('')}
        </div>
      </section>
    `;
  }


function renderBookingApprovalsPage() {
  const requests = [...state.bookingRequests].sort((a, b) => String(b.submittedAt).localeCompare(String(a.submittedAt)));
  const pendingCount = requests.filter((item) => item.status === 'pending').length;
  const approvedCount = requests.filter((item) => item.status === 'approved').length;

  return `
    <section class="card">
      <div class="kicker">Booking Approval</div>
      <h3>面談予約承認</h3>
        <p>学生からの予約申請を承認すると、学生と実際に面談する社員をGoogleカレンダー予定へ追加し、Meetリンクを発行します。</p>
      <div class="kpi-grid compact-kpi-grid">
        <div class="kpi"><span>承認待ち</span><strong>${pendingCount}件</strong></div>
        <div class="kpi"><span>承認済み</span><strong>${approvedCount}件</strong></div>
      </div>
      <div class="stack compact-stack" style="margin-top:18px;">
        ${requests.length ? requests.map((request) => {
          const status = getBookingStatusMeta(request.status);
          return `
            <div class="faq-item booking-admin-card">
              <div style="display:flex; justify-content:space-between; gap:12px; align-items:center; flex-wrap:wrap;">
                <strong>${escapeHtml(request.studentName)} / ${escapeHtml(request.course)}</strong>
                <span class="score-pill ${status.className}">${status.label}</span>
              </div>
              <div class="booking-admin-meta">
                <span>枠: ${escapeHtml(request.slotLabel)}</span>
                <span>学生メール: ${escapeHtml(request.studentEmail)}</span>
                <span>推奨社員: ${escapeHtml(request.mentor)}</span>
              </div>
              <div style="margin-top:12px;">
                <label class="field-label">面談担当社員のメールアドレス</label>
                <input
                  type="email"
                  data-booking-mentor-email="${escapeHtml(request.id)}"
                  value="${escapeHtml(request.mentorEmail || '')}"
                  placeholder="member@example.com"
                  ${request.status === 'approving' || request.status === 'approved' ? 'disabled' : ''}
                />
              </div>
              ${request.note ? `<p style="margin:10px 0 0; color:var(--muted);">学生メモ: ${escapeHtml(request.note)}</p>` : ''}
              ${request.mentorEmail ? `<p style="margin:8px 0 0; color:var(--muted);">招待予定社員: ${escapeHtml(request.mentorEmail)}</p>` : ''}
              ${request.calendarEventLink ? `<p style="margin:10px 0 0; color:var(--muted);">Calendar: <a href="${escapeHtml(request.calendarEventLink)}" target="_blank" rel="noreferrer">イベントを開く</a></p>` : ''}
              ${request.meetLink ? `<p style="margin:8px 0 0; color:var(--muted);">Meet: <a href="${escapeHtml(request.meetLink)}" target="_blank" rel="noreferrer">${escapeHtml(request.meetLink)}</a></p>` : ''}
                ${request.lastError ? `<p style="margin:10px 0 0; color:${request.status === 'approved' ? 'var(--muted)' : '#c53030'};">${request.status === 'approved' ? '注記' : '差し戻し理由'}: ${escapeHtml(request.lastError)}</p>` : ''}
                <div class="actions" style="margin-top:14px;">
                  ${request.status !== 'approved' ? `<button class="btn primary" data-booking-approve="${escapeHtml(request.id)}" ${request.status === 'approving' ? 'disabled' : ''}>${request.status === 'approving' ? '発行中...' : '承認して予定詳細を発行'}</button>` : ''}
                ${request.status !== 'rejected' ? `<button class="btn soft" data-booking-reject="${escapeHtml(request.id)}" ${request.status === 'approving' ? 'disabled' : ''}>差し戻し</button>` : ''}
              </div>
            </div>
          `;
        }).join('') : '<div class="faq-item"><strong>予約申請はまだありません</strong><p style="margin:8px 0 0; color:var(--muted);">学生が面談申請するとここに一覧表示されます。</p></div>'}
      </div>
    </section>
  `;
}

  function renderStudentPageManager() {
    const display = getStudentDisplayConfig(selected);
    const courseKeys = Object.keys(state.studentPageConfig.faqs);
    const managerSections = [
      { id: 'common', label: '共通設定', kicker: 'Announcement / Guide' },
      { id: 'student', label: '学生別表示', kicker: 'Per Student' },
      { id: 'content', label: 'コンテンツ出し分け', kicker: 'Personalized Content' },
      { id: 'faq', label: 'FAQ編集', kicker: 'FAQ Editor' },
      { id: 'slots', label: '面談枠管理', kicker: 'Meeting Slots' }
    ];
    const activeSection = managerSections.find((item) => item.id === state.studentPageManagerSection) || managerSections[0];

    const sectionBody = (() => {
      if (activeSection.id === 'common') {
        return `
          <section class="card" style="margin-top:18px;">
            <div class="kicker">Announcement / Guide</div>
            <h3>共通設定</h3>
            <p>学生向けページ全体で共通表示するお知らせ文やガイド文を管理します。</p>
            <div class="detail-grid admin-form-grid">
              <div class="faq-item">
                <label class="field-label">共通お知らせタイトル</label>
                <input id="cfg-announcement-title" value="${escapeHtml(state.studentPageConfig.announcementTitle)}" />
                <label class="field-label" style="margin-top:14px;">共通お知らせ本文</label>
                <textarea id="cfg-announcement-body">${escapeHtml(state.studentPageConfig.announcementBody)}</textarea>
              </div>
              <div class="faq-item">
                <label class="field-label">共通FAQ導入文</label>
                <textarea id="cfg-faq-lead">${escapeHtml(state.studentPageConfig.faqLead)}</textarea>
                <label class="field-label" style="margin-top:14px;">共通面談予約説明文</label>
                <textarea id="cfg-booking-note">${escapeHtml(state.studentPageConfig.bookingNote)}</textarea>
              </div>
            </div>
          </section>
        `;
      }

      if (activeSection.id === 'student') {
        return `
          <section class="card" style="margin-top:18px;">
            <div class="kicker">Per Student</div>
            <h3>学生別表示</h3>
            <p>学生ごとに表示内容を切り替えます。空欄にすると共通設定または既定値に戻ります。</p>
            <div class="detail-grid admin-form-grid">
              <div class="faq-item">
                <label class="field-label">表示対象の学生</label>
                <select id="student-config-target">
                  ${students.map((student) => `<option value="${student.id}" ${student.id === state.selectedStudentId ? 'selected' : ''}>${escapeHtml(student.name)} / ${escapeHtml(student.course)}</option>`).join('')}
                </select>
                <p style="margin:10px 0 0; color:var(--muted);">この学生にだけ表示する内容を編集します。</p>
                <p style="margin:14px 0 0;"><strong>現在の学生向け表示</strong><br>${escapeHtml(display.announcementTitle)} / 面談予約説明: ${escapeHtml(display.bookingNote)}</p>
              </div>
              <div class="faq-item">
                <label class="field-label">学生別お知らせタイトル</label>
                <input id="cfg-student-announcement-title" value="${escapeHtml(display.announcementTitle)}" />
                <label class="field-label" style="margin-top:14px;">学生別お知らせ本文</label>
                <textarea id="cfg-student-announcement-body">${escapeHtml(display.announcementBody)}</textarea>
                <label class="field-label" style="margin-top:14px;">学生別FAQ導入文</label>
                <textarea id="cfg-student-faq-lead">${escapeHtml(display.faqLead)}</textarea>
                <label class="field-label" style="margin-top:14px;">学生別面談説明文</label>
                <textarea id="cfg-student-booking-note">${escapeHtml(display.bookingNote)}</textarea>
                <label class="field-label" style="margin-top:14px;">推奨社員（内部設定）</label>
                <input id="cfg-student-mentor" value="${escapeHtml(display.recommendedMentor)}" />
              </div>
            </div>
          </section>
        `;
      }

      if (activeSection.id === 'content') {
        return `
          <section class="card" style="margin-top:18px;">
            <div class="kicker">Personalized Content</div>
            <h3>コンテンツ出し分け</h3>
            <p>学生ごとの興味関心に合わせて、おすすめコンテンツの表示内容を調整します。</p>
            <div class="detail-grid admin-form-grid">
              <div class="faq-item">
                <label class="field-label">表示対象の学生</label>
                <select id="student-config-target">
                  ${students.map((student) => `<option value="${student.id}" ${student.id === state.selectedStudentId ? 'selected' : ''}>${escapeHtml(student.name)} / ${escapeHtml(student.course)}</option>`).join('')}
                </select>
                <label class="field-label" style="margin-top:14px;">コンテンツ見出し</label>
                <input id="cfg-student-content-title" value="${escapeHtml(display.contentTitle)}" />
                <label class="field-label" style="margin-top:14px;">導入文</label>
                <textarea id="cfg-student-content-lead">${escapeHtml(display.contentLead)}</textarea>
              </div>
              <div class="faq-item">
                <label class="field-label">おすすめコンテンツ 1</label>
                <input id="cfg-student-content-item-1" value="${escapeHtml(display.contentItems[0] || '')}" />
                <label class="field-label" style="margin-top:14px;">おすすめコンテンツ 2</label>
                <input id="cfg-student-content-item-2" value="${escapeHtml(display.contentItems[1] || '')}" />
                <label class="field-label" style="margin-top:14px;">おすすめコンテンツ 3</label>
                <input id="cfg-student-content-item-3" value="${escapeHtml(display.contentItems[2] || '')}" />
              </div>
            </div>
          </section>
        `;
      }

      if (activeSection.id === 'faq') {
        return `
          <section class="card" style="margin-top:18px;">
            <div class="kicker">FAQ Editor</div>
            <h3>FAQ編集</h3>
            <p style="color:var(--muted);">質問文・回答本文を管理者が直接更新できます。</p>
            <div class="stack">
              ${courseKeys.map((course, courseIndex) => `
                <div class="faq-item">
                  <strong>${escapeHtml(course)}</strong>
                  <div class="stack compact-stack" style="margin-top:14px;">
                    ${state.studentPageConfig.faqs[course].map((item, itemIndex) => `
                      <div class="faq-item" style="background:#f8fbff;">
                        <label class="field-label">質問 ${itemIndex + 1}</label>
                        <input id="faq-q-${courseIndex}-${itemIndex}" value="${escapeHtml(item.q)}" />
                        <label class="field-label" style="margin-top:14px;">回答本文</label>
                        <textarea id="faq-a-${courseIndex}-${itemIndex}">${escapeHtml(item.a)}</textarea>
                      </div>
                    `).join('')}
                  </div>
                </div>
              `).join('')}
            </div>
          </section>
        `;
      }

      return `
        <section class="card" style="margin-top:18px;">
          <div class="kicker">Meeting Slots</div>
          <h3>面談枠管理</h3>
          <p style="color:var(--muted);">表示ラベル・日時・タイムゾーンを管理します。枠ごとの確認と追加削除をこの画面に集約しています。</p>
          <div class="stack compact-stack">
            ${getMeetingSlots().map((slot, index) => `
              <div class="faq-item slot-editor-card" data-slot-editor-row="${index}" data-slot-id="${escapeHtml(slot.id)}">
                <div class="slot-editor-grid">
                  <div>
                    <label class="field-label">表示ラベル</label>
                    <input data-slot-label="${index}" value="${escapeHtml(slot.label)}" placeholder="例: 5/24(日) 18:30-19:00" />
                  </div>
                  <div>
                    <label class="field-label">開始日時</label>
                    <input type="datetime-local" data-slot-start="${index}" value="${escapeHtml(slot.start)}" />
                  </div>
                  <div>
                    <label class="field-label">終了日時</label>
                    <input type="datetime-local" data-slot-end="${index}" value="${escapeHtml(slot.end)}" />
                  </div>
                  <div>
                    <label class="field-label">タイムゾーン</label>
                    <input data-slot-timezone="${index}" value="${escapeHtml(slot.timezone || 'Asia/Tokyo')}" placeholder="Asia/Tokyo" />
                  </div>
                </div>
                <div class="actions" style="margin-top:12px;">
                  <span class="tag">${escapeHtml(slot.mode || 'Google Meet')}</span>
                  <button class="btn" data-slot-delete="${index}">削除</button>
                </div>
              </div>
            `).join('') || '<div class="faq-item"><strong>登録中の面談枠はありません</strong><p style="margin:8px 0 0; color:var(--muted);">下から新しい枠を追加できます。</p></div>'}
            <div class="slot-editor-row add-slot-row">
              <button class="btn soft" id="add-meeting-slot">面談枠を追加</button>
            </div>
          </div>
        </section>
      `;
    })();

    return `
      <section>
        <div class="admin-nav-list student-cms-nav-list">
          ${managerSections.map((section) => `
            <button class="admin-nav-item ${section.id === activeSection.id ? 'active' : ''}" data-student-manager-section="${section.id}">
              <span>${escapeHtml(section.label)}</span>
              <small>${escapeHtml(section.kicker)}</small>
            </button>
          `).join('')}
        </div>
        ${sectionBody}
        <div class="actions" style="margin-top:18px;">
          <button class="btn primary" id="save-student-page-config">この画面の変更を保存</button>
          <button class="btn soft" id="open-student-preview">学生ページを確認</button>
        </div>
      </section>
    `;
  }

  const contentByPage = {
    dashboard: renderDashboardPage,
    engagement: renderEngagementPage,
    alerts: renderAlertsPage,
    'student-detail': renderStudentDetailPage,
    'booking-approvals': renderBookingApprovalsPage,
    'mail-queue': renderMailQueuePage,
    'student-page-manager': renderStudentPageManager
  };

  app.innerHTML = `
    <div class="shell">
      <div class="container">
        <div class="admin-layout admin-shell">
          <aside class="sidebar admin-sidebar-column">
            <div class="admin-sidebar-brand-block">
              <div class="profile-card admin-sidebar-brand-card">
                <div class="brand admin-sidebar-brand">
                  <div class="brand-badge">管理</div>
                  <div>
                    <h2>管理者画面</h2>
                    <p>学生対応とページ運用</p>
                  </div>
                </div>
              </div>
            </div>
            <div class="profile-card admin-sidebar-card">
              <div class="admin-login-status compact-status-card">
                <div class="admin-login-status-label">ログインステータス</div>
                <strong>${escapeHtml(state.adminRole)}</strong>
                <small>ログイン中</small>
              </div>
              <div class="kicker">Admin Menu</div>
              <h3 style="margin-bottom:10px;">機能一覧</h3>
              <div class="admin-nav-list">
                ${adminPages.map((page) => `
                  <button class="admin-nav-item ${page.id === state.adminPage ? 'active' : ''}" data-admin-page="${page.id}">
                    <span>${escapeHtml(page.label)}</span>
                    <small>${escapeHtml(page.kicker)}</small>
                  </button>
                `).join('')}
              </div>
              <div style="margin-top:16px;" class="faq-item">
                <strong>選択中学生</strong>
                <p style="margin:8px 0 0; color:var(--muted);">${escapeHtml(selected.name)} / ${escapeHtml(selected.course)}</p>
                <div style="margin-top:10px;"><span class="score-pill ${selectedRisk.risk === 'high' ? 'high' : selectedRisk.risk === 'mid' ? 'mid' : 'low'}">承諾確度 ${selectedRisk.score}%</span></div>
              </div>
              <div class="admin-sidebar-footer">
                <button class="btn admin-logout-btn" id="admin-logout">ログアウト</button>
              </div>
            </div>
          </aside>
          <main class="admin-main-area">
            <div class="admin-content-panel admin-content-panel-no-header">
              ${contentByPage[state.adminPage]()}
            </div>
          </main>
        </div>
      </div>
    </div>
  `;

  document.getElementById('admin-logout').onclick = () => {
    state.adminAuthenticated = false;
    render();
  };
  document.querySelectorAll('[data-admin-page]').forEach((node) => {
    node.onclick = () => {
      state.adminPage = node.dataset.adminPage;
      render();
    };
  });
  document.querySelectorAll('[data-student]').forEach((node) => {
    node.onclick = () => {
      state.selectedStudentId = node.dataset.student;
      if (state.adminPage === 'alerts' || state.adminPage === 'engagement' || state.adminPage === 'dashboard') {
        state.adminPage = 'student-detail';
      }
      render();
    };
  });

  const studentTargetSelect = document.getElementById('student-config-target');
  if (studentTargetSelect) {
    studentTargetSelect.onchange = (e) => {
      state.studentPageConfig = collectConfigFromManagerDom();
      state.selectedStudentId = e.target.value;
      render();
    };
  }

  document.querySelectorAll('[data-student-manager-section]').forEach((node) => {
    node.onclick = () => {
      state.studentPageConfig = collectConfigFromManagerDom();
      state.studentPageManagerSection = node.dataset.studentManagerSection;
      render();
    };
  });

  function collectConfigFromManagerDom() {
    const next = deepClone(state.studentPageConfig);
    const baseDefaults = getDefaultStudentPageConfig();
    const readValue = (id, fallback = '') => {
      const element = document.getElementById(id);
      return element ? element.value.trim() : fallback;
    };

    next.announcementTitle = readValue('cfg-announcement-title', next.announcementTitle) || baseDefaults.announcementTitle;
    next.announcementBody = readValue('cfg-announcement-body', next.announcementBody) || baseDefaults.announcementBody;
    next.faqLead = readValue('cfg-faq-lead', next.faqLead) || baseDefaults.faqLead;
    next.bookingNote = readValue('cfg-booking-note', next.bookingNote) || baseDefaults.bookingNote;

    const slotRows = Array.from(document.querySelectorAll('[data-slot-editor-row]'));
    if (slotRows.length) {
      next.meetingSlots = slotRows.map((node, index) => ({
        id: node.dataset.slotId || createId('slot'),
        label: document.querySelector(`[data-slot-label="${index}"]`)?.value.trim() || '',
        start: document.querySelector(`[data-slot-start="${index}"]`)?.value.trim() || '',
        end: document.querySelector(`[data-slot-end="${index}"]`)?.value.trim() || '',
        timezone: document.querySelector(`[data-slot-timezone="${index}"]`)?.value.trim() || 'Asia/Tokyo',
        mode: 'Google Meet'
      })).filter((item) => item.label);
    }

    const courseKeys = Object.keys(next.faqs);
    if (document.getElementById('faq-q-0-0')) {
      courseKeys.forEach((course, courseIndex) => {
        next.faqs[course] = next.faqs[course].map((item, itemIndex) => ({
          q: document.getElementById(`faq-q-${courseIndex}-${itemIndex}`)?.value.trim() || item.q,
          a: document.getElementById(`faq-a-${courseIndex}-${itemIndex}`)?.value.trim() || item.a
        }));
      });
    }

    const currentOverride = next.studentOverrides[state.selectedStudentId] || {};
    next.studentOverrides[state.selectedStudentId] = {
      ...currentOverride,
      announcementTitle: readValue('cfg-student-announcement-title', currentOverride.announcementTitle || ''),
      announcementBody: readValue('cfg-student-announcement-body', currentOverride.announcementBody || ''),
      faqLead: readValue('cfg-student-faq-lead', currentOverride.faqLead || ''),
      bookingNote: readValue('cfg-student-booking-note', currentOverride.bookingNote || ''),
      recommendedMentor: readValue('cfg-student-mentor', currentOverride.recommendedMentor || ''),
      contentTitle: readValue('cfg-student-content-title', currentOverride.contentTitle || ''),
      contentLead: readValue('cfg-student-content-lead', currentOverride.contentLead || ''),
      contentItems: [1, 2, 3]
        .map((index) => readValue(`cfg-student-content-item-${index}`, currentOverride.contentItems?.[index - 1] || ''))
        .filter(Boolean)
    };

    return mergeStudentPageConfig(next);
  }

  const saveButton = document.getElementById('save-student-page-config');
  if (saveButton) {
    saveButton.onclick = () => {
      state.studentPageConfig = collectConfigFromManagerDom();
      persistStudentPageConfig();
      if (!getAvailableMeetingSlots().some((slot) => slot.id === state.selectedSlotId)) {
        state.selectedSlotId = getAvailableMeetingSlots()[0]?.id || getMeetingSlots()[0]?.id || '';
      }
      render();
    };
  }

  const addSlotButton = document.getElementById('add-meeting-slot');
  if (addSlotButton) {
    addSlotButton.onclick = () => {
      state.studentPageConfig = collectConfigFromManagerDom();
      state.studentPageConfig.meetingSlots.push({
        id: createId('slot'),
        label: '新しい面談枠',
        start: '',
        end: '',
        timezone: 'Asia/Tokyo',
        mode: 'Google Meet'
      });
      state.studentPageConfig = mergeStudentPageConfig(state.studentPageConfig);
      persistStudentPageConfig();
      render();
    };
  }

  document.querySelectorAll('[data-slot-delete]').forEach((node) => {
    node.onclick = () => {
      const index = Number(node.dataset.slotDelete);
      state.studentPageConfig = collectConfigFromManagerDom();
      state.studentPageConfig.meetingSlots.splice(index, 1);
      state.studentPageConfig = mergeStudentPageConfig(state.studentPageConfig);
      persistStudentPageConfig();
      if (!getAvailableMeetingSlots().some((slot) => slot.id === state.selectedSlotId)) {
        state.selectedSlotId = getAvailableMeetingSlots()[0]?.id || getMeetingSlots()[0]?.id || '';
      }
      render();
    };
  });

  document.querySelectorAll('[data-booking-mentor-email]').forEach((node) => {
    node.oninput = () => updateBookingMentorEmail(node.dataset.bookingMentorEmail, node.value);
  });

  document.querySelectorAll('[data-booking-approve]').forEach((node) => {
    node.onclick = () => approveBookingRequest(node.dataset.bookingApprove);
  });

  document.querySelectorAll('[data-booking-reject]').forEach((node) => {
    node.onclick = () => rejectBookingRequest(node.dataset.bookingReject);
  });

  const previewButton = document.getElementById('open-student-preview');
  if (previewButton) {
    previewButton.onclick = () => window.prompt('学生用URL', `${window.location.origin}/student`);
  }
}

function render() {
  persistUiState();
  if (!state.role) return renderLanding();
  if (state.role === 'student') return state.studentAuthenticated ? renderStudent() : renderStudentLogin();
  return state.adminAuthenticated ? renderAdmin() : renderAdminLogin();
}

state.studentPageConfig = mergeStudentPageConfig(loadStudentPageConfig() || state.studentPageConfig);
state.bookingRequests = loadBookingRequests();
applyUiState(loadUiState());
state.role = roleFromPath() || state.role;
state.selectedFaqCourse = getStudent().course;
state.selectedSlotId = getAvailableMeetingSlots().some((slot) => slot.id === state.selectedSlotId)
  ? state.selectedSlotId
  : (getAvailableMeetingSlots()[0]?.id || getMeetingSlots()[0]?.id || '');
window.addEventListener('popstate', () => {
  state.role = roleFromPath() || state.role;
  render();
});
window.addEventListener('focus', () => {
  syncBookingRequests();
});
startBookingSyncLoop();
render();
syncBookingRequests({ silent: true }).then(() => render());
