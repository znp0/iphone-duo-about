export const sources = {
  appleLaunch: {
    label: 'Apple Newsroom',
    title: 'Apple Việt Nam · Giới thiệu và giá công bố iPhone Duo',
    url: 'https://www.apple.com/vn/newsroom/2026/09/apple-unveils-iphone-duo/',
  },
  samsungStore: {
    label: 'Samsung Việt Nam',
    title: 'Samsung Việt Nam · Giá Galaxy Z Fold8 512 GB',
    url: 'https://www.samsung.com/vn/smartphones/galaxy-z-fold8/buy/',
  },
  huaweiRetail: {
    label: 'CellphoneS',
    title: 'CellphoneS · Giá niêm yết Huawei Mate X7 512 GB',
    url: 'https://cellphones.com.vn/sforum/cellphones-mo-ban-huawei-mate-x7',
  },
  appleStore: {
    label: 'Apple Store Việt Nam',
    title: 'Apple Store Việt Nam · Giá theo dung lượng',
    url: 'https://www.apple.com/vn/shop/buy-iphone/iphone-duo',
  },
  tradeIn: {
    label: 'Apple Trade In',
    title: 'Apple Việt Nam · Điều kiện Trade In',
    url: 'https://www.apple.com/vn/shop/trade-in',
  },
  financing: {
    label: 'Apple Việt Nam – Trả góp',
    title: 'Apple Việt Nam · Kỳ hạn và phí trả góp',
    url: 'https://www.apple.com/vn/shop/browse/financing',
  },
};

export type SourceId = keyof typeof sources;
const comparisonSources = ['appleStore', 'samsungStore', 'huaweiRetail'] as const;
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
const fold = { name: 'Galaxy Z Fold8', price: 52_990_000, source: 'samsungStore', featured: false } as const;
const mate = { name: 'Huawei Mate X7', price: 54_990_000, source: 'huaweiRetail', featured: false } as const;

export const comparisons = [fold, mate, duo];
export const differences = [fold, mate].map(({ name, price }) => ({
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
  options: readonly [string, string, string];
  correct: 0 | 1 | 2;
  explanation: string;
};

type SlideContent =
  | { kind: 'cover' | 'overview' | 'compare' | 'differences' | 'tiers' | 'game' | 'closing' }
  | { kind: 'points'; points: Point[] }
  | { kind: 'limits'; points: Point[] }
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
    title: 'Chiến lược và chính sách giá',
    accent: 'iPhone Duo',
    intro: 'Vì sao iPhone Duo có giá cao hơn các mẫu máy gập tương đương?',
    layout: 'hero-right',
    kind: 'cover',
  },
  {
    id: 'product',
    chapter: 'Sản phẩm nghiên cứu',
    title: 'Một chiếc iPhone, hai cách sử dụng',
    intro: `iPhone gập đầu tiên của Apple. Bài nghiên cứu dùng bản ${comparisonStorage} để đối chiếu giá tại Việt Nam.`,
    sources: ['appleLaunch'],
    layout: 'gallery',
    kind: 'overview',
  },
  {
    id: 'prices',
    chapter: 'So sánh giá',
    title: 'Ba mẫu máy gập, cùng điều kiện so sánh',
    intro: `Ba máy gập dạng sách, cùng ${comparisonStorage}. So sánh giá niêm yết tại Việt Nam trước ưu đãi.`,
    note: 'Giá lấy từ trang hãng và nhà bán lẻ, chưa tính khuyến mãi, thu cũ hoặc trả góp.',
    layout: 'stage',
    kind: 'compare',
  },
  {
    id: 'gap',
    chapter: 'So sánh giá',
    title: 'Khoản chênh nằm ở đâu?',
    note: 'Tỷ lệ chênh = (giá Duo − giá mẫu đối chiếu) ÷ giá mẫu đối chiếu × 100.',
    sources: comparisonSources,
    layout: 'stage',
    kind: 'differences',
  },
  {
    id: 'internal',
    chapter: 'Yếu tố định giá · Bên trong',
    title: 'Apple định giá từ những yếu tố nào?',
    points: [
      { title: 'Sản phẩm', text: 'Bản lề gập và iOS thích ứng tạo khác biệt khi sử dụng.' },
      { title: 'Định vị', text: 'Thiết kế và trải nghiệm có thể hỗ trợ mức giá cao cấp.' },
      { title: 'Chi phí', text: 'Cần xét phát triển, linh kiện và hậu mãi. Nguồn công khai dùng trong bài chưa cho biết chi phí riêng của Duo.' },
    ],
    sources: ['appleLaunch'],
    layout: 'hero-left',
    kind: 'points',
  },
  {
    id: 'external',
    chapter: 'Yếu tố định giá · Bên ngoài',
    title: 'Người mua cân nhắc điều gì?',
    points: [
      { title: 'Nhu cầu', text: 'Màn hình lớn có hữu ích trong công việc và giải trí hằng ngày?' },
      { title: 'Đối thủ', text: 'Galaxy Z Fold8 và Huawei Mate X7 tạo hai mốc tham chiếu.' },
      { title: 'Ngân sách', text: 'Khoản chi ban đầu và khả năng chi trả ảnh hưởng lựa chọn.' },
    ],
    note: 'Nhận định của nhóm. Nhóm chưa đo mức sẵn lòng chi trả.',
    layout: 'corners',
    kind: 'points',
  },
  {
    id: 'value',
    chapter: 'Chiến lược giá · Giá trị cảm nhận',
    title: 'Giá trị cảm nhận có thể giải thích giá cao',
    points: [
      { title: 'Không gian sử dụng', text: 'Màn hình mở tạo thêm chỗ làm việc, xem nội dung và đa nhiệm.' },
      { title: 'Trải nghiệm iOS', text: 'Giao diện thích ứng với cách sử dụng khi gập và mở.' },
    ],
    note: 'Theo nhóm, các khác biệt này phù hợp với cách định giá theo giá trị cảm nhận.',
    sources: ['appleLaunch'],
    layout: 'hero-right',
    kind: 'points',
  },
  {
    id: 'premium',
    chapter: 'Chiến lược giá · Định vị',
    title: 'Định vị cao cấp và giả thuyết hớt váng',
    points: [
      { title: 'Có căn cứ', text: 'Duo có giá niêm yết cao hơn cả hai mẫu máy gập cùng dung lượng. Mức chênh phù hợp với nhận định của nhóm về định vị cao cấp.' },
      { title: 'Cần thêm dữ liệu', text: 'Theo dõi chuỗi giá sau ra mắt để đánh giá liệu Apple có chủ đích hạ giá theo thời gian.' },
    ],
    sources: comparisonSources,
    layout: 'stage',
    kind: 'points',
  },
  {
    id: 'storage',
    chapter: 'Chính sách giá · Theo phiên bản',
    title: 'Bốn mức giá theo dung lượng',
    intro: 'Dung lượng tạo bốn mức giá trong cùng một mẫu máy.',
    sources: ['appleStore'],
    layout: 'stage',
    kind: 'tiers',
  },
  {
    id: 'payment',
    chapter: 'Chính sách giá · Cách chi trả',
    title: 'Trade In và trả góp tác động khác nhau',
    points: [
      { title: 'Trade In', text: 'Đổi thiết bị đủ điều kiện lấy điểm tín dụng khi mua máy mới.' },
      { title: 'Trả góp', text: 'Chia khoản thanh toán. Có lựa chọn qua thẻ tín dụng 0% tối đa 12 tháng theo điều kiện áp dụng.' },
    ],
    sources: ['tradeIn', 'financing'],
    layout: 'hero-left',
    kind: 'points',
  },
  {
    id: 'fit',
    chapter: 'Đánh giá · Mức độ phù hợp',
    title: 'Mức giá phù hợp với ai?',
    intro: 'Theo nhóm, mức giá phù hợp nhất với người dùng quen hệ sinh thái Apple, thường cần màn hình lớn và có ngân sách cao.',
    note: 'Giá, thiết kế gập và trải nghiệm iOS cùng hỗ trợ định vị cao cấp.',
    layout: 'gallery',
    kind: 'points',
    points: [],
  },
  {
    id: 'barrier',
    chapter: 'Đánh giá · Rào cản',
    title: 'Khi nào mức giá trở thành rào cản?',
    points: [
      { title: 'Tần suất sử dụng', text: 'Nếu ít dùng màn hình gập, lợi ích có thể khó bù phần giá tăng.' },
      { title: 'Chi phí sở hữu', text: 'Nhóm chưa có dữ liệu dài hạn về chi phí sở hữu Duo.' },
    ],
    sources: ['appleStore', 'huaweiRetail'],
    layout: 'stage',
    kind: 'limits',
  },
  {
    id: 'recommendations',
    chapter: 'Đề xuất của nhóm',
    title: 'Hai cách giảm rào cản mua',
    rows: [
      {
        change: 'Hiện sớm mức thu cũ ước tính và tiêu chí định giá.',
        benefit: 'Khách dễ ước tính số tiền còn phải trả.',
        tradeoff: 'Tốn công vận hành và có thể tăng chi phí nếu nâng mức thu.',
      },
      {
        change: 'Đặt số trả trước, phí và tổng tiền cạnh giá trả góp tháng.',
        benefit: 'Khách dễ so sánh các cách chi trả.',
        tradeoff: 'Cần tích hợp và cập nhật điều kiện theo đối tác.',
      },
    ],
    note: 'Theo dõi tỷ lệ chuyển đổi và lợi nhuận sau ưu đãi.',
    layout: 'stage',
    kind: 'proposals',
  },
  {
    id: 'takeaways',
    chapter: 'Kết luận',
    title: 'Khi nào giá cao có thể thuyết phục?',
    intro: 'Khi người mua thấy màn hình gập và trải nghiệm iOS đủ giá trị để trả thêm.',
    points: [
      { title: 'Bài học 1', text: 'So sánh giá trong cùng điều kiện mua.' },
      { title: 'Bài học 2', text: 'Đánh giá cách chi trả cùng với lợi nhuận.' },
    ],
    layout: 'corners',
    kind: 'points',
  },
  {
    id: 'game',
    chapter: 'Minigame',
    title: '4 câu hỏi',
    intro: 'Chọn A, B hoặc C. Người trình bày sẽ mở đáp án sau khi cả lớp chọn.',
    layout: 'corners',
    kind: 'game',
  },
  {
    id: 'quiz-price',
    chapter: 'Câu 1 / 4 · Mức giá mở đầu',
    title: 'iPhone Duo có giá khởi điểm bao nhiêu tại Việt Nam?',
    quiz: {
      options: [fold.price, baseDuo.price, duo.price].map(value => `${formatMillions(value)} triệu đồng`) as [string, string, string],
      correct: 1,
      explanation: `Bản ${baseDuo.storage} có giá thấp nhất. Bản ${comparisonStorage} dùng trong bảng so sánh có giá ${formatMillions(duo.price)} triệu đồng.`,
    },
    sources: ['appleLaunch', 'appleStore'],
    layout: 'stage',
    kind: 'quiz',
  },
  {
    id: 'quiz-gap',
    chapter: 'Câu 2 / 4 · Mốc so sánh',
    title: `iPhone Duo giá cao hơn Huawei Mate X7 bao nhiêu ở cùng dung lượng ${comparisonStorage}?`,
    quiz: {
      options: [differences[1].difference, differences[0].difference, duo.price - baseDuo.price].map(value => `${formatMillions(value)} triệu đồng`) as [string, string, string],
      correct: 0,
      explanation: `${formatMillions(duo.price)} − ${formatMillions(mate.price)} = ${formatMillions(differences[1].difference)} triệu đồng.`,
    },
    sources: ['appleStore', 'huaweiRetail'],
    layout: 'stage',
    kind: 'quiz',
  },
  {
    id: 'quiz-trade',
    chapter: 'Câu 3 / 4 · Cơ chế Trade In',
    title: 'Khách có thể nhận gì khi thiết bị cũ đủ điều kiện Trade In?',
    quiz: {
      options: ['Nâng dung lượng miễn phí', 'Tự động giảm giá niêm yết cho mọi người', 'Điểm tín dụng để mua máy mới'],
      correct: 2,
      explanation: 'Khoản tín dụng phụ thuộc thiết bị và điều kiện chương trình.',
    },
    sources: ['tradeIn'],
    layout: 'stage',
    kind: 'quiz',
  },
  {
    id: 'quiz-skimming',
    chapter: 'Câu 4 / 4 · Bằng chứng về hớt váng',
    title: 'Cần thêm bằng chứng nào để đánh giá giả thuyết định giá hớt váng?',
    quiz: {
      options: ['Số màu của máy', 'Chuỗi giá sau ra mắt', 'Kích thước màn hình'],
      correct: 1,
      explanation: 'Một mức giá tại một thời điểm chưa cho biết Apple điều chỉnh giá thế nào sau đó (slide 8).',
    },
    layout: 'stage',
    kind: 'quiz',
  },
  {
    id: 'closing',
    chapter: 'Hỏi đáp',
    title: 'Cảm ơn đã lắng nghe.',
    intro: 'Bạn sẽ trả thêm cho Duo vì lợi ích nào?',
    layout: 'closing',
    kind: 'closing',
  },
];
