// FG 母公司網站（預覽版）的資料：事業、作品、中英文字。
// 新增一個事業：在 BUSINESSES 加一筆，並建立同名資料夾（裡面的 index.html 照其他事業複製即可）。首頁不用改。
// status：active（營運中）、dev（開發中）、soon（即將推出）。尚未營運的不可寫成成熟服務。

export const BUSINESSES = [
  { id: 'gvs', slug: 'gvs', name: 'GVS', displayOrder: 1, featured: true, status: 'active',
    en: 'Global Video Service', tagline: 'BEYOND THE FRAME.',
    description: { zh: '影像製作、企業影音、短影音、2D／3D 動畫、品牌視覺與長期影音服務。', en: 'Video production, corporate film, short-form, 2D/3D animation, brand visuals and long-term video service.' },
    coverImage: '../assets/flat/hero-1600.jpg', coverVideo: null,
    route: '../' }, // 預覽期間連到現在的 GVS 網站；正式上線後改成 /gvs
  { id: 'labs', slug: 'labs', name: 'FG LABS', displayOrder: 2, featured: false, status: 'dev',
    en: 'AI & Innovation',
    description: { zh: 'AI 應用、AI 自動化、創意科技研發與人機協作。', en: 'Applied AI, automation, creative technology R&D and human–AI collaboration.' },
    points: { zh: ['企業 AI 應用與導入', '流程自動化', '創意科技研發', '人才與 AI 協作的工作方法'], en: ['AI adoption for businesses', 'Workflow automation', 'Creative technology R&D', 'Ways of working that pair people with AI'] },
    coverImage: 'assets/covers/labs.jpg', coverVideo: null, route: 'labs/' },
  { id: 'digital', slug: 'digital', name: 'FG DIGITAL', displayOrder: 3, featured: false, status: 'dev',
    en: 'Digital Products & Systems',
    description: { zh: '網站開發、企業數位系統、QR Code 點餐系統與客製化商業工具。', en: 'Websites, business systems, QR-code ordering and custom business tools.' },
    points: { zh: ['品牌與企業網站', '企業內部數位系統', 'QR Code 點餐系統', '客製化商業工具'], en: ['Brand and company websites', 'Internal business systems', 'QR-code ordering', 'Custom business tools'] },
    coverImage: 'assets/covers/digital.jpg', coverVideo: null, route: 'digital/' },
  { id: 'growth', slug: 'growth', name: 'FG GROWTH', displayOrder: 4, featured: false, status: 'active',
    en: 'Marketing & Growth',
    description: { zh: '數位行銷、廣告投放、品牌策略與商業成長。', en: 'Digital marketing, ad placement, brand strategy and business growth.' },
    points: { zh: ['廣告投放：廣告費 + 20% 優化服務費', '起始金 NT$3,000，另加 5% 稅金', '依產業數據規劃，提供投放成效預估', '品牌策略與內容規劃'], en: ['Ad placement: ad spend + 20% optimisation fee', 'NT$3,000 starting fee, plus 5% tax', 'Planned from industry data, with a performance forecast', 'Brand strategy and content planning'] },
    coverImage: 'assets/covers/growth.jpg', coverVideo: null, route: 'growth/' },
  { id: 'brands', slug: 'brands', name: 'FG BRANDS', displayOrder: 5, featured: false, status: 'dev',
    en: 'Commerce & Consumer Products',
    description: { zh: '自有品牌、跨國電商、創意商品與產品開發。', en: 'Own brands, cross-border e-commerce, creative goods and product development.' },
    points: { zh: ['自有消費品牌', '跨國電商', '創意商品', '產品開發'], en: ['Own consumer brands', 'Cross-border e-commerce', 'Creative goods', 'Product development'] },
    // 旗下品牌：每一筆是一個獨立品牌（有自己的網站）
    items: [{ name: 'KINDA USEFUL', status: 'dev', url: 'https://forgod-studio.github.io/kinda-useful-preview/', zh: 'FG 旗下的獨立消費品牌，網站預覽中。', en: 'An independent consumer brand from FG, website in preview.' }],
    coverImage: 'assets/covers/brands.jpg', coverVideo: null, route: 'brands/' },
  { id: 'music', slug: 'music', name: 'FG MUSIC', displayOrder: 6, featured: false, status: 'soon',
    en: 'Music & Sound',
    description: { zh: '音樂創作、聲音設計與音樂相關事業。', en: 'Music composition, sound design and music ventures.' },
    points: { zh: ['品牌與廣告配樂', '聲音設計', '音樂相關事業'], en: ['Music for brands and ads', 'Sound design', 'Music ventures'] },
    coverImage: 'assets/covers/music.jpg', coverVideo: null, route: 'music/' },
].sort((a, b) => a.displayOrder - b.displayOrder);

export const STATUS = { active: { zh: '營運中', en: 'Active' }, dev: { zh: '開發中', en: 'In Development' }, soon: { zh: '即將推出', en: 'Coming Soon' } };

// 精選作品：先放 GVS 的客戶作品（影片在 ../media-library/）
export const WORKS = [
  { id: 'sleepygulls-brand-film', zh: '品牌形象影片', en: 'Brand film', biz: 'GVS' },
  { id: 'ueis-thanksgiving-trailer-2026', zh: '校園活動預告', en: 'Campus event trailer', biz: 'GVS' },
  { id: 'ys-04-tuning-like-violin', zh: '產品知識短影音', en: 'Product short-form', biz: 'GVS' },
  { id: 'ueis-milk-protein-lab', zh: '教育訓練影片', en: 'Training film', biz: 'GVS' },
  { id: 'sg-03-latex-topper', zh: '社群短影音', en: 'Social short-form', biz: 'GVS' },
  { id: 'sg-01-waterproof-protector', zh: '產品說明影片', en: 'Product explainer', biz: 'GVS' },
];

// FG MUSIC 的作品（錄音室裡的黑膠唱機播這些）。spotify 填分享連結（Spotify → 分享 → 複製連結）就會變成可以直接播的播放器；
// 還沒有連結的先放 search，訪客會被帶到 Spotify 搜尋。color 是唱片中間標籤與封套的顏色。
export const MUSIC_WORKS = [
  { id: 'pptg-new-game', title: 'New Game', artist: 'PPTG', kind: { zh: '單曲', en: 'Single' }, spotify: '', search: 'PPTG New Game', color: '#c97b6b' },
  { id: 'pptg-nmnl', title: 'Nothing More Nothing Less', artist: 'PPTG', kind: { zh: '單曲', en: 'Single' }, spotify: '', search: 'PPTG Nothing More Nothing Less', color: '#d6c3a0' },
  { id: 'splus', title: 'S+PLUS 巔峰舞者', artist: { zh: 'Netflix 節目音樂（整份歌單）', en: 'Netflix show music (full playlist)' }, kind: { zh: '歌單', en: 'Playlist' }, spotify: '', search: 'S+PLUS 巔峰舞者', color: '#6f9fb8' },
  { id: 'forty', title: 'FORTY', artist: '40', kind: { zh: '專輯', en: 'Album' }, spotify: '', search: '40 FORTY', color: '#8a9a7c' },
];

export const CONTACT = { email: 'forgod20232023@gmail.com', line: 'https://lin.ee/PQFuj7c', instagram: 'https://www.instagram.com/for_g_studio/' };

// 介面文字（品牌標語固定英文）
export const T = {
  nav: { company: { zh: '公司', en: 'Company' }, ecosystem: { zh: '事業', en: 'Ecosystem' }, work: { zh: '作品', en: 'Work' }, contact: { zh: '聯絡', en: 'Contact' } },
  heroZh: { zh: '以人才為核心，以 AI 為助力，創造不受產業邊界限制的可能性。', en: 'Talent at the core, AI as the force behind it: possibilities without industry borders.' },
  explore: { zh: '探索事業生態系', en: 'Explore Our Ecosystem' }, workWith: { zh: '與我們合作', en: 'Work With Us' },
  ecoLead: { zh: 'FG 旗下的每一項事業，都源自同一個核心：人才與 AI 的協作。點選事業，進入它的完整網站。', en: 'Every FG business grows from the same core: people and AI working together. Choose one to enter its full site.' },
  exploreBiz: { zh: '進入事業', en: 'Explore Business' },
  futureTitle: { zh: '新的事業，從同一個核心長出來', en: 'New ventures grow from the same core' },
  futureNote: { zh: '以下事業正在開發中，正式推出前會先在這裡公布。', en: 'These businesses are in development and will be announced here first.' },
  philKicker: { zh: '我們的理念', en: 'OUR PHILOSOPHY' },
  philLead: { zh: '我們相信，最好的成果來自人與 AI 的分工：人負責判斷、品味與創意，AI 負責速度、規模與穩定。FG 的每一項事業，都用這套方法打造。', en: 'The best work comes from dividing it well: people bring judgement, taste and creativity; AI brings speed, scale and consistency. Every FG business is built this way.' },
  pillars: [
    { t: 'Human Talent', zh: '跨國專業人才，負責判斷、品味與創意。', en: 'International specialists bring judgement, taste and creativity.' },
    { t: 'Artificial Intelligence', zh: '讓流程更快、更穩定、可以規模化。', en: 'Makes the work faster, steadier and able to scale.' },
    { t: 'Creativity', zh: '每一項服務，都從理解品牌與需求開始。', en: 'Every service starts by understanding the brand and the need.' },
    { t: 'Business Development', zh: '把構想變成服務、產品與可長期經營的事業。', en: 'Turns ideas into services, products and lasting businesses.' },
  ],
  buildKicker: { zh: '我們如何打造', en: 'HOW WE BUILD' },
  buildTitle: { zh: '從一個構想，到一個事業。', en: 'From an idea to a business.' },
  steps: [
    { n: '01', t: 'Understand', zh: '理解品牌、市場與真正的需求。', en: 'Understand the brand, the market and the real need.' },
    { n: '02', t: 'Design', zh: '設計服務或產品的形態與體驗。', en: 'Design the shape and experience of the service or product.' },
    { n: '03', t: 'Build', zh: '用人才與 AI 協作的流程把它做出來。', en: 'Build it with a workflow that pairs people with AI.' },
    { n: '04', t: 'Scale', zh: '標準化、持續優化，成為可長期營運的事業。', en: 'Standardise, keep improving, and run it for the long term.' },
  ],
  workKicker: { zh: '精選作品', en: 'SELECTED WORK' }, workTitle: { zh: '我們為客戶做的作品', en: 'Work we made for clients' },
  workNote: { zh: '目前收錄 GVS 影像事業的客戶作品，其他事業的案例會陸續加入。', en: 'Currently showing client work from GVS; cases from other businesses will follow.' },
  contactKicker: { zh: '與 FG 合作', en: 'WORK WITH FG' }, contactTitle: { zh: '說說你想做的事。', en: 'Tell us what you want to build.' },
  contactLead: { zh: '填寫後會開啟你的郵件程式，把內容寄給我們；也可以直接加官方 LINE。GVS 提供 1–3 支免費試做。', en: 'Submitting opens your email app with your message to us; you can also message our official LINE. GVS offers a free trial of 1–3 videos.' },
  f: { name: { zh: '姓名', en: 'Name' }, email: { zh: 'Email', en: 'Email' }, company: { zh: '公司／品牌', en: 'Company / brand' }, biz: { zh: '想合作的事業', en: 'Business' }, msg: { zh: '需求說明', en: 'What do you need?' }, send: { zh: '寄出', en: 'Send' }, line: { zh: '加官方 LINE', en: 'Official LINE' }, notSure: { zh: '還不確定', en: 'Not sure yet' } },
  footer: { zh: 'FG — 以人才與 AI 協作，幫品牌把內容與成長做起來的創意科技公司。', en: 'FG — a creative technology company that pairs people with AI to build content and growth for brands.' },
  back: { zh: '回到事業生態系', en: 'Back to the ecosystem' },
  bizWhat: { zh: '這項事業在做什麼', en: 'What this business does' },
  bizTalk: { zh: '洽談這項事業', en: 'Talk to us about this' },
  brandsTitle: { zh: '旗下品牌', en: 'Our brands' }, visit: { zh: '前往品牌網站', en: 'Visit the brand site' },
  devNote: { zh: '這項事業正在開發中，還沒有正式對外營運。想搶先了解或合作，歡迎聯絡我們。', en: 'This business is in development and not yet operating. Get in touch if you want to hear first or work with us.' },
  soonNote: { zh: '這項事業即將推出。想搶先了解，歡迎聯絡我們。', en: 'This business is coming soon. Get in touch to hear first.' },
};

export const getLang = () => { try { return localStorage.getItem('lang') === 'en' ? 'en' : 'zh'; } catch { return 'zh'; } };
export const setLangStore = (l) => { try { localStorage.setItem('lang', l); } catch {} };
