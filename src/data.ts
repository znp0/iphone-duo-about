export const sources = {
  appleDuo: {
    label: 'Apple Việt Nam',
    title: '[1] Apple Việt Nam · iPhone Duo',
    url: 'https://www.apple.com/vn/iphone-duo/',
  },
  appleLaunch: {
    label: 'Apple Newsroom',
    title: '[2] Apple Newsroom · Apple ra mắt iPhone Duo (10/09/2026)',
    url: 'https://www.apple.com/vn/newsroom/2026/09/apple-unveils-iphone-duo/',
  },
  appleStore: {
    label: 'Apple Store Việt Nam',
    title: '[3] Apple Store Việt Nam · Mua iPhone Duo',
    url: 'https://www.apple.com/vn/shop/buy-iphone/iphone-duo',
  },
  samsungFold: {
    label: 'Samsung – Fold8',
    title: '[4] Samsung Việt Nam · Mua Galaxy Z Fold8',
    url: 'https://www.samsung.com/vn/smartphones/galaxy-z-fold8/buy/',
  },
  huawei: {
    label: 'CellphoneS – Huawei',
    title: '[5] CellphoneS · Huawei Mate X7 16GB/512GB, giá niêm yết',
    url: 'https://cellphones.com.vn/sforum/cellphones-mo-ban-huawei-mate-x7',
  },
  oppoRetail: {
    label: 'Viettel Store',
    title: '[6] Viettel Store · OPPO Find N6 16GB/512GB',
    url: 'https://viettelstore.vn/dien-thoai/oppo-find-n6-16gb-512gb-pid363705.html',
  },
  appleBuy: {
    label: 'Apple – Mua iPhone',
    title: '[7] Apple Store Việt Nam · Mua iPhone',
    url: 'https://www.apple.com/vn/shop/buy-iphone',
  },
  iphone18Pro: {
    label: 'Apple – iPhone 18 Pro',
    title: '[8] Apple Store Việt Nam · iPhone 18 Pro và Pro Max',
    url: 'https://www.apple.com/vn/shop/buy-iphone/iphone-18-pro',
  },
  tradeIn: {
    label: 'Apple Trade In',
    title: '[9] Apple Việt Nam · Apple Trade In',
    url: 'https://www.apple.com/vn/shop/trade-in',
  },
  financing: {
    label: 'Apple – Trả góp',
    title: '[10] Apple Việt Nam · Trả góp',
    url: 'https://www.apple.com/vn/shop/browse/financing',
  },
  openstaxPolicy: {
    label: 'OpenStax 12.3',
    title: '[12] OpenStax · Principles of Marketing 12.3',
    url: 'https://openstax.org/books/principles-marketing/pages/12-3-the-five-step-procedure-for-establishing-pricing-policy',
  },
  openstaxNew: {
    label: 'OpenStax 12.4',
    title: '[13] OpenStax · Principles of Marketing 12.4',
    url: 'https://openstax.org/books/principles-marketing/pages/12-4-pricing-strategies-for-new-products',
  },
  openstaxTactics: {
    label: 'OpenStax 12.5',
    title: '[14] OpenStax · Principles of Marketing 12.5',
    url: 'https://openstax.org/books/principles-marketing/pages/12-5-pricing-strategies-and-tactics-for-existing-products',
  },
  appleMusic: {
    label: 'Thể lệ Apple Music',
    title: '[11] Apple Việt Nam · Thể lệ ưu đãi Apple Music 3 tháng',
    url: 'https://www.apple.com/vn/promo/pdf/VI_VN_Apple_Music_Promo_Terms_3_month.pdf',
  },
};

export type SourceId = keyof typeof sources;
const comparisonSources = ['appleStore', 'samsungFold', 'huawei', 'oppoRetail'] as const;
export const teamMembers: string[] = [];

export const storagePrices = [
  { storage: '256 GB', price: 64_999_000 },
  { storage: '512 GB', price: 71_499_000 },
  { storage: '1 TB', price: 84_499_000 },
  { storage: '2 TB', price: 103_999_000 },
];

const [baseDuo, comparisonDuo] = storagePrices;
export const comparisonStorage = comparisonDuo.storage;
const duo = { name: 'iPhone Duo', price: comparisonDuo.price, source: 'appleStore', featured: true } as const;
const fold = { name: 'Galaxy Z Fold8', price: 52_990_000, source: 'samsungFold', featured: false } as const;
const mateX7 = { name: 'Huawei Mate X7', price: 54_990_000, source: 'huawei', featured: false } as const;
const findN6 = { name: 'OPPO Find N6', price: 64_990_000, source: 'oppoRetail', featured: false } as const;

export const comparisons = [duo, fold, mateX7, findN6];
export const differences = [fold, mateX7, findN6].map(({ name, price }) => ({
  name,
  difference: duo.price - price,
  percent: ((duo.price - price) / price) * 100,
}));

const millions = new Intl.NumberFormat('vi-VN', {
  minimumFractionDigits: 3,
  maximumFractionDigits: 3,
});
const percent = new Intl.NumberFormat('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const formatMillions = (dong: number) => millions.format(dong / 1_000_000);
export const formatPercent = (value: number) => percent.format(value);

type Point = { title: string; text: string };
type Quiz = {
  options: readonly [string, string, string, string];
  correct: 0 | 1 | 2 | 3;
  explanation: string;
};

type SlideContent =
  | { kind: 'cover' | 'overview' | 'compare' | 'differences' | 'tiers' | 'game' | 'closing' }
  | { kind: 'points'; points: Point[] }
  | { kind: 'recap'; points: Point[] }
  | { kind: 'agenda'; sections: { title: string; text: string; target: string }[] }
  | { kind: 'limits'; points: Point[] }
  | { kind: 'rivals'; rows: { policy: string; offers: readonly { text: string; highlight?: boolean }[] }[] }
  | { kind: 'proposals'; rows: { change: string; benefit: string; tradeoff: string }[] }
  | { kind: 'quiz'; quiz: Quiz };

export type Layout = 'hero-right' | 'hero-left' | 'gallery' | 'stage' | 'corners' | 'closing';
export type Slide = SlideContent & {
  id: string;
  chapter: string;
  title: string;
  accent?: string;
  intro?: string;
  note?: string;
  sources?: readonly SourceId[];
  layout: Layout;
};

export const slides: readonly Slide[] = [
  {
    id: 'cover',
    chapter: 'Nhóm 4 · Nguyên lý Marketing',
    title: 'Phân tích chiến lược và chính sách giá',
    accent: 'iPhone Duo – Apple',
    layout: 'hero-right',
    kind: 'cover',
  },
  {
    id: 'agenda',
    chapter: 'Mục lục',
    title: 'Nội dung trình bày',
    sections: [
      { title: 'Cơ sở định giá', text: 'Mức giá, vị thế cạnh tranh và các yếu tố ảnh hưởng.', target: 'product' },
      { title: 'Chiến lược và chính sách giá', text: 'Chiến lược Apple lựa chọn và cách triển khai.', target: 'value' },
      { title: 'Đánh giá và đề xuất', text: 'Điểm phù hợp, hạn chế và hướng điều chỉnh.', target: 'storage' },
      { title: 'Kết luận và bài học', text: 'Những nguyên tắc rút ra cho quản trị giá.', target: 'takeaways' },
    ],
    layout: 'stage',
    kind: 'agenda',
  },
  {
    id: 'product',
    chapter: '1.1 · Giới thiệu sản phẩm',
    title: 'Mẫu iPhone gập đầu tiên của Apple',
    intro: `Apple phát triển iPhone và iOS. Phạm vi: thị trường Việt Nam, giá ghi nhận ngày 28/11/2026. Giá từ ${formatMillions(baseDuo.price)} triệu đồng cho bản ${baseDuo.storage}. So sánh đối thủ ở bản ${comparisonStorage}.`,
    sources: ['appleDuo', 'appleLaunch', 'appleStore'],
    layout: 'gallery',
    kind: 'overview',
  },
  {
    id: 'prices',
    chapter: '1.2 · So sánh giá',
    title: 'So sánh giá với đối thủ',
    intro: 'Điện thoại gập dạng sách · Đơn vị: triệu đồng',
    note: `Bản ${comparisonStorage} · Mốc so sánh: Việt Nam, 28/11/2026. Huawei dùng giá niêm yết công bố mở bán; OPPO dùng giá nhà bán lẻ. Các giá chưa tính ưu đãi có điều kiện.`,
    layout: 'stage',
    kind: 'compare',
  },
  {
    id: 'gap',
    chapter: '1.2 · So sánh giá',
    title: 'Nhận xét mức giá',
    intro: 'iPhone Duo có giá cao nhất trong nhóm khảo sát.',
    note: 'Tỷ lệ chênh = (giá Duo − giá đối thủ) ÷ giá đối thủ × 100%.',
    sources: comparisonSources,
    layout: 'stage',
    kind: 'differences',
  },
  {
    id: 'internal',
    chapter: '1.3 · Yếu tố bên trong',
    title: 'Apple định giá từ những yếu tố nào?',
    points: [
      { title: 'Chi phí R&D, sản xuất', text: 'Thiết kế gập, màn hình kép, bản lề và chip làm tăng chi phí. Apple không công bố chi phí đơn vị.' },
      { title: 'Mục tiêu marketing', text: 'Giữ hình ảnh cao cấp và lợi nhuận trên mỗi máy.' },
      { title: 'Định vị cao cấp', text: 'Thiết kế, trải nghiệm iOS và hệ sinh thái tạo khác biệt.' },
      { title: 'Phân tầng dòng iPhone', text: 'Duo từ 64,999 triệu, iPhone 18 Pro Max từ 41,999 triệu đồng.' },
    ],
    sources: ['appleDuo', 'appleLaunch', 'appleStore', 'iphone18Pro', 'openstaxPolicy'],
    layout: 'hero-left',
    kind: 'points',
  },
  {
    id: 'external',
    chapter: '1.4 · Yếu tố bên ngoài',
    title: 'Người mua cân nhắc điều gì?',
    points: [
      { title: 'Giá trị cảm nhận', text: 'Trải nghiệm, thiết kế, đa nhiệm và tích hợp hệ sinh thái.' },
      { title: 'Khách hàng mục tiêu', text: 'Người chi trả cao, doanh nhân, người yêu công nghệ, khách trung thành với Apple.' },
      { title: 'Giá đối thủ', text: 'Samsung, Huawei và OPPO có máy gập giá thấp hơn Duo.' },
      { title: 'Khả năng chi trả', text: 'Giá gần 65 triệu đồng là rào cản với ngân sách trung bình.' },
    ],
    sources: ['samsungFold', 'huawei', 'oppoRetail', 'openstaxPolicy'],
    layout: 'corners',
    kind: 'points',
  },
  {
    id: 'value',
    chapter: '2.1 · Chiến lược giá · Hớt váng',
    title: 'Dấu hiệu định giá hớt váng',
    points: [
      { title: 'Dẫn chứng', text: 'Giá ra mắt từ 64,999 triệu đồng, cao hơn giá khởi điểm iPhone 18 Pro Max 23 triệu đồng.' },
      { title: 'Lý do có thể lựa chọn', text: 'Khai thác người thích công nghệ mới, tận dụng khác biệt của mẫu iPhone gập đầu tiên, hỗ trợ thu hồi vốn nghiên cứu và giữ hình ảnh cao cấp.' },
      { title: 'Giới hạn', text: 'Giá ra mắt cao mới là dấu hiệu của giai đoạn đầu. Cần theo dõi giá cùng phiên bản qua thời gian để khẳng định.' },
    ],
    sources: ['appleLaunch', 'iphone18Pro', 'openstaxNew'],
    layout: 'hero-right',
    kind: 'points',
  },
  {
    id: 'premium',
    chapter: '2.2 · Chiến lược giá · Giá trị cảm nhận',
    title: 'Định giá dựa trên giá trị cảm nhận',
    points: [
      { title: 'Dẫn chứng', text: 'Duo 512GB giá 71,499 triệu đồng, cao hơn Fold8 512GB khoảng 34,9%.' },
      { title: 'Giá trị Apple nhấn mạnh', text: 'Màn hình lớn, thiết kế gập, trải nghiệm iOS và hệ sinh thái.' },
      { title: 'Lý do', text: 'Tận dụng khác biệt để khách chấp nhận giá cao, hạn chế cạnh tranh bằng giá. Đây là diễn giải của nhóm.' },
    ],
    sources: ['appleDuo', 'appleStore', 'samsungFold', 'openstaxPolicy'],
    layout: 'stage',
    kind: 'points',
  },
  {
    id: 'tiers',
    chapter: '2.3 · Định giá theo phiên bản',
    title: 'Bốn mức giá theo dung lượng',
    intro: 'Định giá theo dòng sản phẩm và phiên bản: phân tầng nhu cầu lưu trữ.',
    sources: ['appleStore', 'openstaxTactics'],
    layout: 'stage',
    kind: 'tiers',
  },
  {
    id: 'fit',
    chapter: '2.4 · Chính sách điều chỉnh giá',
    title: 'Giá tâm lý và thu cũ đổi mới',
    points: [
      { title: 'Giá tâm lý', text: '64.999.000đ, sát dưới ngưỡng 65 triệu đồng.' },
      { title: 'Trade In', text: 'Đổi máy cũ lấy tín dụng; mức tham chiếu 4,3–26,5 triệu đồng cho máy đủ điều kiện.' },
    ],
    sources: ['appleStore', 'appleBuy', 'tradeIn', 'openstaxTactics'],
    layout: 'gallery',
    kind: 'points',
  },
  {
    id: 'payment',
    chapter: '2.5 · Hỗ trợ mua hàng',
    title: 'Trả góp và dịch vụ đi kèm',
    points: [
      { title: 'Thẻ tín dụng đủ điều kiện', text: 'Trả góp 0% tối đa 12 tháng.' },
      { title: 'MoMo', text: 'Trả trước 20%, tối đa 24 tháng, có phí dịch vụ.' },
      { title: 'Apple Music', text: 'Miễn phí 3 tháng cho người đăng ký mới đủ điều kiện, nhận trong 90 ngày từ lần đầu thiết lập máy. Sau đó tự gia hạn 65.000đ/tháng nếu chưa hủy.' },
    ],
    sources: ['appleStore', 'financing', 'appleMusic'],
    layout: 'hero-left',
    kind: 'points',
  },
  {
    id: 'storage',
    chapter: '3.1 · Đánh giá · Điểm phù hợp',
    title: 'Những điểm đã làm tốt',
    points: [
      { title: 'Định vị cao cấp', text: 'Giá cao tách Duo khỏi iPhone thường và các máy gập khác.' },
      { title: 'Phân tầng giá', text: 'Bốn mức dung lượng theo nhu cầu lưu trữ.' },
      { title: 'Hỗ trợ mua linh hoạt', text: 'Thu cũ và trả góp giảm số tiền trả ngay.' },
      { title: 'Gia tăng giá trị', text: 'Dịch vụ đi kèm và kết nối trong hệ sinh thái.' },
    ],
    sources: ['appleDuo', 'appleStore', 'appleBuy', 'tradeIn', 'financing'],
    layout: 'stage',
    kind: 'points',
  },
  {
    id: 'barrier',
    chapter: '3.2 · Đánh giá · Hạn chế',
    title: 'Những điểm còn hạn chế',
    points: [
      { title: 'Giá khởi điểm cao', text: 'Gần 65 triệu đồng thu hẹp nhóm khách có thể mua.' },
      { title: 'Áp lực cạnh tranh', text: 'Fold8 rẻ hơn 18,509 triệu đồng ở bản 512GB.' },
      { title: 'Chênh lệch dung lượng', text: 'Bản 2TB cao hơn bản 256GB 39 triệu đồng.' },
      { title: 'Rủi ro thế hệ đầu', text: 'Khách có thể lo về độ bền, bảo hành và sửa chữa.' },
    ],
    sources: ['appleStore', 'samsungFold'],
    layout: 'stage',
    kind: 'limits',
  },
  {
    id: 'rivals',
    chapter: '3.3 · Phản ứng của đối thủ',
    title: 'Đối thủ có đứng yên không?',
    rows: [
      {
        policy: 'Thu cũ đổi mới',
        offers: [
          { text: 'Tín dụng 4,3–26,5 triệu theo giá trị máy cũ' },
          { text: 'Trợ thêm 2 triệu hoặc giảm 1 triệu' },
          { text: 'Trợ giá đến 4 triệu', highlight: true },
        ],
      },
      {
        policy: 'Trả góp 0%',
        offers: [
          { text: 'Tối đa 12 tháng' },
          { text: 'Đến 24 tháng', highlight: true },
          { text: 'Chưa ghi nhận' },
        ],
      },
      {
        policy: 'Phụ kiện',
        offers: [
          { text: 'Không ưu đãi mua kèm' },
          { text: 'Giảm 30%', highlight: true },
          { text: 'Chưa ghi nhận' },
        ],
      },
      {
        policy: 'Dịch vụ tặng kèm',
        offers: [
          { text: '3 tháng Apple Music' },
          { text: '6 tháng Google AI Pro (đến 3 triệu)' },
          { text: 'Chưa ghi nhận' },
        ],
      },
    ],
    layout: 'stage',
    kind: 'rivals',
  },
  {
    id: 'recommendations',
    chapter: '3.4 · Đề xuất chính sách giá',
    title: 'Hướng điều chỉnh chính sách giá',
    rows: [
      {
        change: 'Gói Duo 256GB + AppleCare+ giá 68,999 triệu đồng, tiết kiệm 4,999 triệu so với mua riêng.',
        benefit: 'Giảm lo ngại về chi phí sửa chữa, tăng giá trị cảm nhận khi mua chính hãng.',
        tradeoff: 'Ưu đãi làm giảm lãi gộp; cần xác định thời hạn AppleCare+ và tính chi phí hỗ trợ.',
      },
      {
        change: 'Khi nguồn cung ổn định: Trả góp 0% trong 24 tháng và combo máy + ốp lưng.',
        benefit: 'Tiếp cận khách nhạy cảm về giá khi đã đáp ứng được nhu cầu, giữ giá niêm yết.',
        tradeoff: 'Tăng chi phí hỗ trợ trả góp và ưu đãi phụ kiện; cần kiểm soát lãi gộp mỗi đơn.',
      },
    ],
    note: 'Giá gói và mức tiết kiệm là giả định của nhóm. Mỗi phương án thử nghiệm bốn tuần; theo dõi tỷ lệ mua và lãi gộp mỗi đơn.',
    sources: ['appleLaunch', 'appleStore'],
    layout: 'stage',
    kind: 'proposals',
  },
  {
    id: 'takeaways',
    chapter: '4.1 · Kết luận',
    title: 'Chiến lược định giá của Apple: Tối đa hóa giá trị cảm nhận',
    points: [
      { title: 'Mức giá', text: 'Cao hơn đối thủ 10–34,9% ở bản 512GB, vì Apple định giá theo giá trị cảm nhận.' },
      { title: 'Chiến lược', text: 'Hớt váng, theo giá trị, theo dòng sản phẩm, giá tâm lý; thu cũ, trả góp, dịch vụ làm mềm giá.' },
      { title: 'Đánh giá', text: 'Phù hợp khách mục tiêu: cháy hàng dù giá cao; điểm yếu là thiếu hàng và lỗi màn hình trong.' },
      { title: 'Điều chỉnh', text: 'Giữ giá khi cầu vượt cung; khác biệt bằng AppleCare+ và ưu tiên khách Trade In; mở ưu đãi khi đủ hàng.' },
    ],
    sources: ['appleStore', 'samsungFold'],
    layout: 'corners',
    kind: 'points',
  },
  {
    id: 'lessons',
    chapter: '4.2 · Bài học về quản trị giá',
    title: 'Bài học về quản trị giá trong marketing',
    points: [
      { title: 'Giá gắn với giá trị và định vị', text: 'Không nhất thiết rẻ hơn đối thủ nếu khách thấy đủ khác biệt.' },
      { title: 'Giá là một hệ thống', text: 'Phối hợp giá niêm yết, ưu đãi, thanh toán và dịch vụ.' },
      { title: 'Lợi thế không vĩnh viễn', text: 'Đối thủ sẽ sao chép ưu đãi; theo dõi họ và ưu tiên thứ khó sao chép.' },
      { title: 'Theo cung – cầu thực tế', text: 'Khi cầu vượt cung, giảm giá theo đối thủ chỉ làm mất lợi nhuận.' },
    ],
    sources: ['openstaxPolicy', 'openstaxNew', 'openstaxTactics'],
    layout: 'stage',
    kind: 'recap',
  },
  {
    id: 'game',
    chapter: 'Minigame',
    title: 'Câu hỏi',
    layout: 'corners',
    kind: 'game',
  },
  {
    id: 'quiz-price',
    chapter: 'Câu 1 / 4 · Hớt váng',
    title: 'Dữ kiện nào giúp nhóm kiểm tra giả thuyết định giá hớt váng?',
    quiz: {
      options: ['Số màu bán ra', 'Giá của cùng bản Duo qua nhiều thời điểm sau ra mắt', 'Số camera', 'Giá của hai dung lượng khác nhau tại một thời điểm'],
      correct: 1,
      explanation: 'Theo dõi cùng phiên bản và cùng kênh bán cho thấy giá có giảm dần để tiếp cận phân khúc tiếp theo hay không. So sánh các dung lượng tại một thời điểm chỉ cho thấy các nấc giá.',
    },
    sources: ['appleStore', 'openstaxNew'],
    layout: 'stage',
    kind: 'quiz',
  },
  {
    id: 'quiz-gap',
    chapter: 'Câu 2 / 4 · Chênh lệch giá',
    title: `iPhone Duo ${comparisonStorage} cao hơn Galaxy Z Fold8 ${comparisonStorage} khoảng bao nhiêu phần trăm?`,
    quiz: {
      options: ['10%', '15%', '21,2%', `${formatPercent(differences[0].percent)}%`],
      correct: 3,
      explanation: `(${formatMillions(duo.price)} − ${formatMillions(fold.price)}) ÷ ${formatMillions(fold.price)} × 100% ≈ ${formatPercent(differences[0].percent)}%.`,
    },
    sources: ['appleStore', 'samsungFold'],
    layout: 'stage',
    kind: 'quiz',
  },
  {
    id: 'quiz-trade',
    chapter: 'Câu 3 / 4 · Phân tầng giá',
    title: 'Nhiều mức giá theo dung lượng thể hiện chính sách nào?',
    quiz: {
      options: ['Định giá theo dòng sản phẩm và phiên bản', 'Định giá thâm nhập', 'Định giá theo mùa', 'Định giá theo vị trí địa lý'],
      correct: 0,
      explanation: 'Apple phân tầng mức giá theo dung lượng lưu trữ 256GB, 512GB, 1TB và 2TB.',
    },
    sources: ['appleStore', 'openstaxTactics'],
    layout: 'stage',
    kind: 'quiz',
  },
  {
    id: 'quiz-skimming',
    chapter: 'Câu 4 / 4 · Trade In',
    title: 'Apple Trade In có mục đích chính gì?',
    quiz: {
      options: ['Tăng giá niêm yết', 'Loại bỏ phiên bản giá thấp', 'Khuyến khích nâng cấp và giảm khoản tiền ròng khách hàng cần chi', 'Tăng chi phí mua hàng'],
      correct: 2,
      explanation: 'Thiết bị cũ đủ điều kiện được đổi lấy tín dụng để mua thiết bị mới.',
    },
    sources: ['tradeIn'],
    layout: 'stage',
    kind: 'quiz',
  },
  {
    id: 'closing',
    chapter: 'Tài liệu tham khảo',
    title: 'Cảm ơn cô và các bạn đã lắng nghe.',
    layout: 'closing',
    kind: 'closing',
  },
];
