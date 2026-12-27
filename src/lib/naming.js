// 离线词库：没有连接 Claude 时也能给出一组可用的名字
const POOL = {
  木: [['栩宁', 'Rowan', '栩栩有生意，宁静而坚定', 'xǔ níng', '木火'], ['若棠', 'Hazel', '若木逢春，海棠明朗', 'ruò táng', '木木'], ['景桐', 'Jaden', '景行向上，梧桐清雅', 'jǐng tóng', '木木'], ['予林', 'Forrest', '予人荫蔽，自成一林', 'yǔ lín', '土木']],
  火: [['昭宁', 'Clara', '昭昭明亮，内心安宁', 'zhāo níng', '火火'], ['昕言', 'Elaine', '晨光初起，言而有信', 'xīn yán', '火木'], ['煜辰', 'Lucian', '光耀温暖，如星辰明净', 'yù chén', '火土'], ['知夏', 'Summer', '知时而动，热烈明朗', 'zhī xià', '火火']],
  土: [['安屿', 'Ansel', '安然笃定，如屿有恒', 'ān yǔ', '土土'], ['予岑', 'Ethan', '温厚予人，山岑稳重', 'yǔ cén', '土土'], ['知远', 'Miles', '知行致远，沉稳开阔', 'zhī yuǎn', '火土'], ['嘉垣', 'Garrett', '嘉善为本，有守有度', 'jiā yuán', '木土']],
  金: [['锦川', 'Jasper', '锦绣在前，川流不息', 'jǐn chuān', '金金'], ['钧和', 'Quinn', '持衡守正，温润平和', 'jūn hé', '金水'], ['清铎', 'Alden', '清澈自持，声闻于远', 'qīng duó', '水金'], ['书钰', 'Pearl', '书卷为伴，珍而不炫', 'shū yù', '金金']],
  水: [['清越', 'River', '声音清亮，超然自得', 'qīng yuè', '水土'], ['沐言', 'Milo', '如沐春风，言有温度', 'mù yán', '水木'], ['澄一', 'Elio', '澄明纯粹，专一笃行', 'chéng yī', '水土'], ['泊舟', 'Dylan', '能行能止，从容安定', 'bó zhōu', '水金']],
}
export function offlineNames(surname, useful, helpful) {
  return [...POOL[useful], ...POOL[helpful]].map(([given, english, meaning, pinyin, elements], i) => ({
    given, english, meaning, pinyin, elements: [...elements], score: 92 - i * 2, source: '', sound: '', caution: '',
  }))
}
