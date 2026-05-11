
/* ─────────────────── UTILS ─────────────────── */

/* ══════════════════════════════════════════════════════
   전문가 지식 DB (우창윤 선생님 × 범준에 물리다 유튜브)
   AI 응답이 없을 때 폴백으로 사용됩니다.
   ══════════════════════════════════════════════════════ */
const EXPERT_FOOD_DB = [
  /* ── 위험 TOP 음식 ──────────────────────────────────── */
  { keywords:['콜라','사이다','환타','가당음료','탄산음료','음료수'], rank:'danger', rankLabel:'🚨 최종 1위 위험 음식',
    comment:'<strong>초가공식품 중 사망률 기여 1위.</strong> 한 캔에 당 40g — 혈중 당(5g)의 8배예요. 포만감 호르몬을 거의 분비하지 않아 아무리 마셔도 배가 안 불러요.',
    context:'집에 두지 마세요. 기름진 음식과의 조건화(치킨+콜라, 피자+콜라)가 가장 무서운 적이에요.' },

  { keywords:['시리얼','콘푸로스트','그래놀라','뮤즐리','콘플레이크'], rank:'danger', rankLabel:'🚨 위험 결승 진출',
    comment:'<strong>아침 공복에 먹는 순수 당·정제 탄수화물</strong>이에요. 단백질이 거의 없고(100g당 4~5g), 혈당을 급격히 올려 2차 식사 효과로 점심 혈당까지 흔들립니다. 미국식 아침(시리얼+오렌지주스)이 10년 만에 소아비만을 3배로 만든 주범이에요.',
    context:'집에서 치워버리는 게 가장 효과적이에요. 계란 2개+잡곡밥으로 바꿔 보세요.' },

  { keywords:['떡볶이','떡볶'], rank:'danger', rankLabel:'🚨 위험 TOP 4',
    comment:'<strong>빨간 소스의 매운맛이 단맛을 감춰서</strong> 모르는 사이에 엄청난 당을 섭취하게 돼요. 어묵도 대부분 전분이라 그냥 탄수화물 덩어리예요. 세로토닌+도파민 이중 자극으로 중독성이 특히 강합니다.',
    context:'먹기 전 계란 2~3개 먼저! 공복엔 절대 금물.' },

  { keywords:['앙버터','앙버터빵','단팥빵','팥빵'], rank:'danger', rankLabel:'🚨 위험 TOP 4',
    comment:'<strong>포화지방×정제탄수화물×당</strong> 삼중 조합. 인슐린 자극이 최대 수준이라 먹은 음식이 빠르게 지방으로 저장돼요.',
    context:'집에 사두지 않는 게 최선이에요.' },

  { keywords:['도넛','도너츠'], rank:'danger', rankLabel:'🚨 위험 TOP 8',
    comment:'<strong>탄수화물 베이스</strong>라 포만감이 낮아 계속 먹게 돼요. 공복에 먹으면 케이크보다 훨씬 위험하고, 식사 대용으로 배고플 때 먹는 경우가 많아 혈당이 급격히 오릅니다.',
    context:'먹기 전 계란 1~2개나 그릭요거트를 먼저 드세요. 절대 공복엔 금물!' },

  { keywords:['생크림빵','크림빵','슈크림'], rank:'danger', rankLabel:'🚨 편의점 최악',
    comment:'편의점 상시 노출 + 포만감 없음 + 가공 크림의 최악 조합. 도넛보다 더 위험한 이유는 언제나 손닿는 곳에 있고 여러 개를 먹게 된다는 점이에요.',
    context:'편의점 경로를 피하는 습관이 중요해요.' },

  /* ── 주의 음식 ──────────────────────────────────────── */
  { keywords:['케이크','치즈케이크','케익'], rank:'warn', rankLabel:'⚠️ 주의',
    comment:'이벤트성 섭취라 빈도가 낮아 도넛보다 상대적으로 안전해요. 우유 기반 크림이라 먹다 보면 물리기도 합니다.',
    context:'공복보다 식사 후 소량을 즐기세요.' },

  { keywords:['라면','신라면','컵라면','봉지라면'], rank:'warn', rankLabel:'⚠️ 주의',
    comment:'계란 추가 시 단백질 16g까지 올라가요. 시리얼보다 영양 밸런스가 낫지만 나트륨과 포화지방은 주의해야 해요.',
    context:'계란 1~2개 추가, 국물은 절반만 드세요.' },

  { keywords:['삼겹살','오겹살'], rank:'warn', rankLabel:'⚠️ 맥락 주의',
    comment:'고기 자체는 단백질이 풍부해요. 문제는 <strong>술+볶음밥 조합</strong>으로 한 끼 3,000kcal를 넘기는 경우예요.',
    context:'볶음밥과 술만 빼면 괜찮은 식사입니다.' },

  { keywords:['소금빵'], rank:'warn', rankLabel:'⚠️ 주의',
    comment:'짠맛이 단맛을 가려서 생각보다 <strong>훨씬 많은 당</strong>이 들어가 있어요. 정제탄수화물+버터 조합으로 뇌 자극이 강해요.',
    context:'공복엔 절대 금물! 식사 후 1개 이내로.' },

  { keywords:['피자'], rank:'warn', rankLabel:'⚠️ 주의',
    comment:'탄수화물·단백질·지방이 어느 정도 밸런스가 있어요. <strong>2~3조각 제한 + 콜라 제외</strong>시 치킨과 비슷한 수준이에요.',
    context:'콜라 대신 물이나 탄산수를 선택하면 크게 개선돼요.' },

  { keywords:['치킨','후라이드','양념치킨','순살'], rank:'warn', rankLabel:'⚠️ 주의',
    comment:'단백질 함량이 높고 튀김옷 탄수화물이 생각보다 적어요. 먹다 보면 물려서 과식 가능성이 낮아요.',
    context:'콜라보다 맥주가 차라리 낫습니다. 콜라는 포만감 호르몬을 거의 자극 안 해요.' },

  { keywords:['햄버거','버거','빅맥','와퍼'], rank:'warn', rankLabel:'⚠️ 주의',
    comment:'한 끼 식사 성격으로 단백질(패티+치즈 15g)과 채소가 들어 있어요. 떡볶이보다 영양 밸런스가 훨씬 낫습니다.',
    context:'세트 콜라를 물이나 제로로만 바꿔도 큰 차이가 납니다.' },

  { keywords:['빵','식빵','바게트','크루아상'], rank:'warn', rankLabel:'⚠️ 주의',
    comment:'정제탄수화물+버터 기본 조합. <strong>공복에 먹으면 혈당이 급격히 오르고</strong> 2차 식사 효과로 점심 혈당도 흔들려요.',
    context:'단백질·채소와 함께 식사 후에 드세요.' },

  { keywords:['스파게티','파스타','면','국수','칼국수','우동'], rank:'warn', rankLabel:'⚠️ 주의',
    comment:'듀럼밀 파스타는 혈당 상승이 완만하지만 <strong>과익(흐물흐물)하면 빠르게 오릅니다.</strong> 케첩엔 설탕이 많이 들어 있어요. 미니 돈가스+맥주 세트는 탄수화물+트랜스지방+알코올 최악 조합.',
    context:'알덴테로 익혀 드세요. 소스는 케첩보다 올리브오일+마늘로.' },

  { keywords:['스콘','머핀','마들렌'], rank:'danger', rankLabel:'🚨 다이어트 식품 아님',
    comment:'고구마·아몬드 가루 넣어도 정제탄수화물+지방 조합이에요. <strong>단백질이 없어 포만감이 없고</strong> 1시간 후 허기짐. 뇌가 탄수화물+지방을 함께 먹으면 도파민 반응이 강해져 중독됩니다.',
    context:'차라리 고구마+계란 2개를 드세요. 훨씬 낫습니다.' },

  { keywords:['홍시','감','곶감'], rank:'danger', rankLabel:'🚨 혈당 주의 과일',
    comment:'<strong>혈당을 200 이상 올릴 수 있어요.</strong> 당뇨·전당뇨 환자는 가을철 특히 조심해야 해요. 가공 감(곶감)은 더 위험합니다.',
    context:'드시고 싶다면 소량(1/4개)만, 반드시 식후에 드세요.' },

  { keywords:['수박','멜론','망고'], rank:'warn', rankLabel:'⚠️ 혈당 주의 과일',
    comment:'<strong>수박 한 그릇은 혈당을 200 가까이 올릴 수 있어요.</strong> 깍둑썰기로 TV 보면서 먹으면 한 그릇 다 먹기 쉬워요.',
    context:'식후 소량으로, TV 보면서 먹지 마세요. 먹고 10분 걷기를 권장해요.' },

  { keywords:['오렌지주스','과일주스','주스'], rank:'warn', rankLabel:'⚠️ 주의',
    comment:'직접 짜도 당 함량이 높아요. 과일을 통째로 먹으면 식이섬유가 당 흡수를 늦춰주는데, 주스는 그 효과가 없어요.',
    context:'주스 대신 과일 통째로, 또는 베리류(블루베리·딸기)로 대체하세요.' },

  { keywords:['제로콜라','제로음료','스테비아'], rank:'warn', rankLabel:'⚠️ 주의',
    comment:'혈당은 안 올리지만 단맛에 익숙해진 뇌가 <strong>탄수화물 갈망 신호를 보내요.</strong> 자기합리화("제로니까 이건 먹어도 돼")로 더 많이 먹게 되는 함정이 있어요.',
    context:'이미 단맛 중독이라면 피하는 게 낫습니다. 탄산수로 대체해 보세요.' },

  { keywords:['술','소주','맥주','와인','막걸리','음주'], rank:'danger', rankLabel:'🚨 야식과 함께면 위험',
    comment:'알코올은 <strong>간의 지방 산화를 완전 차단</strong>해요. 술 마신 날 탄수화물 야식은 100% 내장지방으로 직행합니다. 수면질도 떨어뜨려 코티졸↑ → 내장지방 악순환이 이어져요.',
    context:'야식을 함께 먹는다면 라면·국수 대신 두부나 채소를 선택하세요.' },

  { keywords:['야식','밤참','새벽'], rank:'danger', rankLabel:'🚨 야식 위험',
    comment:'자기 전에 먹은 탄수화물은 수면 중 근육이 에너지를 쓰지 못해 <strong>지방으로 저장</strong>됩니다. 인슐린이 대량 분비되면서 수면의 질도 떨어지고 코티졸이 올라가요.',
    context:'야식이 필요하다면 단백질(계란·두부·닭가슴살)만, 탄수화물은 최소화하세요.' },

  /* ── 추천 음식 ──────────────────────────────────────── */
  { keywords:['밀크쉐이크','밀크셰이크','스무디'], rank:'ok', rankLabel:'✅ 상대적으로 양호',
    comment:'아이스크림+우유 베이스라 포만감이 있어요. 콜라보다 훨씬 낫고, 두 잔 연속 마시기 어려운 식품이에요.',
    context:'공복엔 피하고, 한 잔 정도는 괜찮아요.' },

  { keywords:['삼계탕','닭가슴살','닭고기'], rank:'ok', rankLabel:'✅ 추천',
    comment:'고단백 식품으로 과식으로 살이 찌는 경우가 드물어요. 다이어트에 적합한 단백질원입니다.',
    context:'공기밥 추가를 조심하세요.' },

  { keywords:['그릭요거트','그릭 요거트'], rank:'ok', rankLabel:'✅ 추천',
    comment:'고단백 발효식품으로 탄수화물 먹기 전 먼저 먹으면 이후 혈당을 <strong>70~90% 안정</strong>시켜줘요.',
    context:'무가당 플레인 선택, 블루베리+견과류 추가 추천!' },

  { keywords:['견과류','아몬드','호두','땅콩','잣'], rank:'ok', rankLabel:'✅ 추천',
    comment:'건강한 지방+단백질+식이섬유로 포만감을 유지해줘요. HDL 개선에도 도움이 됩니다.',
    context:'한 줌(30g)이 적당량. 공복 간식으로 활용하세요. 주먹으로 퍼먹으면 안 돼요!' },

  { keywords:['계란','달걀'], rank:'ok', rankLabel:'✅ 강력 추천',
    comment:'단백질 8g, 포만감 최상. 위험한 음식 먹기 전 2~3개 먼저 먹으면 <strong>과식과 혈당 스파이크를 예방</strong>해요. 초가공식품 끊는 기간에 더 많이 드세요.',
    context:'하루 2~3개, 아침에 단백질로 시작하면 그날 전체 혈당이 안정돼요.' },

  { keywords:['잡곡밥','현미밥','잡곡','귀리','렌틸','렌틸콩'], rank:'ok', rankLabel:'✅ 강력 추천',
    comment:'백미 대비 혈당 상승이 완만하고 단백질·식이섬유·미량영양소가 풍부해요. <strong>백미 4 + 렌틸콩 2 + 귀리 2 + 현미 2</strong> 비율이 가장 이상적이에요.',
    context:'아마씨를 위에 뿌리면 오메가3 보충까지 됩니다.' },

  { keywords:['봄동','된장찌개','비빔밥','한식'], rank:'ok', rankLabel:'✅ 추천',
    comment:'폴리페놀·칼륨 등 미량영양소가 풍부해요. 탄단지 균형이 잘 맞는 한식 조합.',
    context:'계란 2개 추가 필수 (단백질 보충). 흰쌀밥이면 잡곡밥으로 업그레이드하세요.' },

  { keywords:['블루베리','딸기','베리'], rank:'ok', rankLabel:'✅ 추천 과일',
    comment:'당 함량이 낮은 베리류. 냉동 블루베리를 그릇에 담아 먹으면 아이스크림 대용으로도 훌륭해요.',
    context:'딸기는 6~10개, 블루베리는 한 줌이 적당량이에요.' },

  { keywords:['탕후루'], rank:'danger', rankLabel:'🚨 위험 TOP 8',
    comment:'과일에 설탕 코팅을 입힌 초가공식품. <strong>과일의 당 + 설탕 코팅</strong>으로 혈당 폭발이 이중으로 일어나요. 한 꼬치도 혈당 스파이크를 크게 올립니다.',
    context:'먹고 싶다면 생과일(딸기·블루베리)로 대체하세요.' },

  { keywords:['쿨피스','과일음료','레모네이드'], rank:'danger', rankLabel:'🚨 조합 주의',
    comment:'떡볶이와 함께 마시면 혈당 스파이크가 극대화돼요. 30분 뒤 혈당이 급격히 떨어지면서 <strong>뇌가 짜증을 느끼고</strong> 다시 단것을 찾게 되는 악순환이 시작됩니다.',
    context:'엽떡 시킬 때 쿨피스는 빼고 물이나 아메리카노로 대체하세요.' },

  { keywords:['마라탕','마라'], rank:'warn', rankLabel:'⚠️ 건더기만 OK',
    comment:'국물과 당면·치즈떡만 피하면 괜찮아요. <strong>버섯·두부·야채·고기 위주</strong>로 건더기만 건져 먹으면 충분한 단백질과 식이섬유를 섭취할 수 있어요.',
    context:'분모자(넓적당면)·비엔나소시지(가공육)·치즈떡도 최소화. 국물은 드시면 안 돼요.' },

  { keywords:['라멘','라면집'], rank:'warn', rankLabel:'⚠️ 주의',
    comment:'계란+차슈 추가 시 단백질이 크게 올라가요. <strong>계란은 마지막이 아니라 처음에 드세요</strong> — 노른자를 먼저 먹으면 혈당 안정에 도움이 돼요.',
    context:'국물은 절반만. 입가심 맥주는 가급적 생략. 알덴테 면이 혈당을 덜 올려요.' },

  { keywords:['삼겹살쌈','쌈밥','우렁쌈밥'], rank:'ok', rankLabel:'✅ 추천',
    comment:'쌈+마늘+고추+채소 조합은 영양 균형이 훌륭해요. 쌈 채소로 식이섬유를 충분히 보충할 수 있어요.',
    context:'볶음밥과 냉면(후식)은 금지! 후식 냉면은 최소 2명 이상 나눠 먹기.' },

  { keywords:['청국장'], rank:'ok', rankLabel:'✅ 강력 추천',
    comment:'발효 콩으로 만든 최고의 단백질 식품이에요. <strong>김치+나물+잡곡밥</strong>과 함께 먹으면 탄단지 균형이 완벽해요.',
    context:'밥 국물에 적셔 먹으면 맛도 좋고 소화도 잘 돼요. 점심 최강 추천 메뉴!' },

  { keywords:['생선구이','삼치','고등어','조기'], rank:'ok', rankLabel:'✅ 점심 최강 추천',
    comment:'오메가3 지방산과 양질의 단백질이 풍부해요. 수요일 점심 최우선 선택지로 추천드려요.',
    context:'전(동태전 등)은 튀김보다 나음. 잡곡밥+나물과 함께 드세요.' },

  { keywords:['회덮밥','연어덮밥'], rank:'ok', rankLabel:'✅ 추천',
    comment:'야채와 생선 단백질이 풍부한 균형 잡힌 한 끼예요. 혈당 상승도 비교적 완만해요.',
    context:'소스는 최소화하고 밥을 잡곡으로 요청하면 더 좋아요.' },

  { keywords:['오징어무침','오징어볶음'], rank:'ok', rankLabel:'✅ 추천',
    comment:'오징어는 단백질이 풍부하고 지방이 낮아요. 백반에 나물 반찬을 곁들이면 이상적인 점심이 돼요.',
    context:'나물 반찬 두 접시 이상 드시고, 밥은 잡곡으로 업그레이드 권장.' },

  { keywords:['서브웨이','샌드위치'], rank:'ok', rankLabel:'✅ 잘 고르면 추천',
    comment:'야채 추가+통밀빵+연어·치킨 선택 시 훌륭한 점심이에요. <strong>헤비 소스를 줄이고</strong> 아메리카노 세트로 구성하면 더 좋아요.',
    context:'베이컨도 하루 정도는 OK. 콜라만 아메리카노로 바꾸면 크게 개선돼요.' },

  { keywords:['파스타','알리오','봉골레','오일파스타'], rank:'warn', rankLabel:'⚠️ 면 선택 중요',
    comment:'듀럼밀 파스타를 알덴테로 익히면 혈당 상승이 완만해요. <strong>바게트 추가 후 30분 걷기</strong>로 혈당 관리를 하면 즐기면서 먹을 수 있어요.',
    context:'케첩·헤비 크림소스보다 올리브오일+마늘 베이스가 훨씬 나아요.' },

  { keywords:['김말이','김말이튀김'], rank:'danger', rankLabel:'🚨 분식 최악',
    comment:'<strong>탄수화물(당면)을 튀긴 것</strong>이에요. 식이섬유도 단백질도 없이 정제탄수화물+기름만 있는 조합. 떡볶이와 함께 먹으면 최악의 혈당 폭발이 일어나요.',
    context:'튀김 먹고 싶다면 고추튀김·깻잎튀김·오징어튀김으로 대체하세요.' },

  { keywords:['그래놀라'], rank:'warn', rankLabel:'⚠️ 소량만 OK',
    comment:'시리얼보다는 낫지만 당 함량이 있어요. 강한 자극적 단맛을 자주 먹으면 미뢰가 둔해져 <strong>단맛을 못 느끼게 돼</strong> 점점 더 달게 먹게 됩니다.',
    context:'견과류 대용으로 소량만. 무가당 제품 선택하고 그릭요거트와 함께 드세요.' },

  { keywords:['이온음료','스포츠음료','게토레이','파워에이드'], rank:'warn', rankLabel:'⚠️ 과다 주의',
    comment:'하루 2~3병 이상 습관적으로 마시면 안 돼요. 제로 제품도 마찬가지예요. <strong>최선은 물, 그다음은 탄산수</strong>입니다.',
    context:'운동 직후 1병 정도는 괜찮지만 일상 음료로 쓰는 건 삼가세요.' },

  { keywords:['냉면','물냉면','비빔냉면'], rank:'warn', rankLabel:'⚠️ 나눠 먹기',
    comment:'삼겹살 후식 냉면은 탄수화물 과다 섭취예요. 쾌락적 자극이 강해 생각보다 적은 양으로도 만족감을 얻을 수 있어요.',
    context:'혼자 다 드시지 말고 최소 2명 이상 나눠 먹기. 국물은 절반만.' },

];

function findExpertComment(foodName) {
  if (!foodName) return null;
  const name = foodName.toLowerCase().replace(/\s/g, '');
  let best = null, bestScore = 0;
  for (const item of EXPERT_FOOD_DB) {
    for (const kw of item.keywords) {
      const k = kw.toLowerCase().replace(/\s/g, '');
      if (name.includes(k) || k.includes(name.substring(0, Math.min(name.length, 4)))) {
        if (k.length > bestScore) { bestScore = k.length; best = item; }
      }
    }
  }
  return best;
}

function buildExpertHtml(foodName, aiComment, aiRisk) {
  const stripExpertSourceMentions = (text) => {
    if (!text) return '';
    return String(text)
      .replace(/우창윤\s*선생님?/gi, '')
      .replace(/우창윤/gi, '')
      .replace(/살찌지\s*않는\s*몸/gi, '')
      .replace(/범준에\s*물리다/gi, '')
      .replace(/배성재의\s*텐/gi, '')
      .replace(/전매추/gi, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
  };

  const riskLabel = { danger:'🚨 주의가 필요한 음식', warn:'⚠️ 적당히 드세요', ok:'✅ 상대적으로 양호' };
  const rankCls   = { danger:'rank-danger', warn:'rank-warn', ok:'rank-ok' };

  // AI 생성 코멘트 우선
  if (aiComment && aiComment.trim()) {
    const risk = (aiRisk && ['danger','warn','ok'].includes(aiRisk)) ? aiRisk : 'warn';
    const cleanedComment = stripExpertSourceMentions(aiComment);
    return `
      <span class="expert-rank-badge ${rankCls[risk]}">${riskLabel[risk]}</span>
      <div class="expert-box">
        <div class="expert-header">
          <div class="expert-avatar">👨‍⚕️</div>
          <div><div>전문의 코멘트</div></div>
        </div>
        <div class="expert-comment">${escapeHtml(cleanedComment || aiComment)}</div>
      </div>`;
  }
  // DB 폴백
  const item = findExpertComment(foodName);
  if (!item) return '<div style="padding:16px;text-align:center;color:var(--text-muted);font-size:13px">📚 이 음식에 대한 전문가 코멘트가 없어요.</div>';
  const rc = item.rank==='danger'?'rank-danger':item.rank==='warn'?'rank-warn':'rank-ok';
  return `
    <span class="expert-rank-badge ${rc}">${item.rankLabel}</span>
    <div class="expert-box">
      <div class="expert-header">
        <div class="expert-avatar">👨‍⚕️</div>
        <div><div>전문의 코멘트</div></div>
      </div>
      <div class="expert-comment">${item.comment}</div>
    </div>
    ${item.context ? '<div class="context-tip">'+item.context+'</div>' : ''}`;
}

function safeParse(raw, fallback) {
  try { return raw ? JSON.parse(raw) : fallback; } catch { return fallback; }
}
function hasValue(v) {
  return v !== undefined && v !== null && String(v).trim() !== '';
}
function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = ev => resolve(String(ev.target?.result || ''));
    reader.onerror = () => reject(new Error('파일을 읽지 못했어요.'));
    reader.readAsDataURL(file);
  });
}
function loadImageFromDataURL(dataURL) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('이미지 로딩에 실패했어요.'));
    img.src = dataURL;
  });
}
async function optimizeImageForUpload(file, maxEdge = 800, quality = 0.84) {
  const fallbackDataURL = await readFileAsDataURL(file);
  const mime = (file.type || '').toLowerCase();
  if (!mime.startsWith('image/')) {
    return { dataURL: fallbackDataURL, mime: file.type || 'application/octet-stream' };
  }
  const img = await loadImageFromDataURL(fallbackDataURL);
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const longest = Math.max(w, h);
  if (!longest || longest <= maxEdge) {
    return { dataURL: fallbackDataURL, mime: mime || 'image/jpeg' };
  }
  const scale = maxEdge / longest;
  const tw = Math.max(1, Math.round(w * scale));
  const th = Math.max(1, Math.round(h * scale));
  const canvas = document.createElement('canvas');
  canvas.width = tw;
  canvas.height = th;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { dataURL: fallbackDataURL, mime: mime || 'image/jpeg' };
  ctx.drawImage(img, 0, 0, tw, th);
  const outMime = 'image/jpeg';
  const out = canvas.toDataURL(outMime, quality);
  return { dataURL: out, mime: outMime };
}
const DEFAULT_BACKEND_URL = 'https://shimn8n.pe.kr';
function normalizeBaseUrl(raw) {
  let v = (raw || '').trim();
  if (!v) return '';
  if (!/^https?:\/\//i.test(v)) return '';
  v = v.replace(/\/$/, '');
  // 사용자가 /health를 붙여 넣는 실수를 방지
  v = v.replace(/\/health$/i, '');
  return v;
}
function getInitialBackendUrl() {
  const saved = normalizeBaseUrl(localStorage.getItem('backend_url') || '');
  if (
    !saved ||
    /localhost/i.test(saved) ||
    /34\.47\.93\.178(?::8010)?$/i.test(saved) ||
    /34\.47\.93\.178:8010/i.test(saved)
  ) return DEFAULT_BACKEND_URL;
  return saved;
}

/* ─────────────────── STATE ─────────────────── */
let state = {
  apiBaseUrl: getInitialBackendUrl(),
  appApiKey: (localStorage.getItem('backend_app_key') || '').trim(),
  backendReady: false,
  foodFile: null, foodBase64: null, foodMime: '',
  allowTextFallback: false,
  reportFile: null, reportBase64: null, reportIsPdf: false, reportMime: '',
  profile: { age: '', gender: '', height: '', weight: '', ...safeParse(localStorage.getItem('user_profile'), {}) },
  health: safeParse(localStorage.getItem('health_data'), {}),
  history: safeParse(localStorage.getItem('analysis_history_local'), safeParse(localStorage.getItem('analysis_history'), [])),
  authToken: (localStorage.getItem('auth_token') || '').trim(),
  refreshToken: (localStorage.getItem('refresh_token') || '').trim(),
  authUser: safeParse(localStorage.getItem('auth_user'), null),
};
const LOCAL_HISTORY_KEY = 'analysis_history_local';
const LEGACY_HISTORY_KEY = 'analysis_history';

const HEALTH_META = [
  { key: 'glucose',    label: '공복혈당',   unit: 'mg/dL', warn: 100, danger: 126, goodBelow: true,  min: 60,  max: 200 },
  { key: 'hba1c',      label: '당화혈색소', unit: '%',     warn: 5.7, danger: 6.5, goodBelow: true,  min: 4,   max: 10  },
  { key: 'tchol',      label: '총콜레스테롤',unit: 'mg/dL', warn: 200, danger: 240, goodBelow: true,  min: 100, max: 300 },
  { key: 'ldl',        label: 'LDL',       unit: 'mg/dL', warn: 130, danger: 160, goodBelow: true,  min: 40,  max: 220 },
  { key: 'hdl',        label: 'HDL',       unit: 'mg/dL', warn: 59,  danger: 40,  goodBelow: false, min: 20,  max: 100 },
  { key: 'tg',         label: '중성지방',   unit: 'mg/dL', warn: 150, danger: 200, goodBelow: true,  min: 30,  max: 300 },
  { key: 'ast',        label: 'AST/GOT',   unit: 'U/L',   warn: 40,  danger: 80,  goodBelow: true,  min: 5,   max: 120 },
  { key: 'alt',        label: 'ALT/GPT',   unit: 'U/L',   warn: 40,  danger: 80,  goodBelow: true,  min: 5,   max: 120 },
  { key: 'hemoglobin', label: '헤모글로빈', unit: 'g/dL',  warn: 13,  danger: 12,  goodBelow: false, min: 8,   max: 18  },
  { key: 'bp',         label: '수축기혈압', unit: 'mmHg',  warn: 120, danger: 140, goodBelow: true,  min: 80,  max: 180 },
];

/* ─────────────────── INIT ─────────────────── */
function init() {
  localStorage.setItem('backend_url', state.apiBaseUrl);
  updateApiBtn(); fillProfileInputs();
  renderHealthGrid(); renderHealthSummary();
  renderHistory(); refreshProfileNotice(); checkAnalyzeBtn(); pingBackend();
  ['profileAge','profileGender','foodNameInput','ingredientInput'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', checkAnalyzeBtn);
    el.addEventListener('change', checkAnalyzeBtn);
  });
  updateAuthUI();
  if (state.authToken) {
    loadServerProfile();
    loadServerHistory();
  }

  // 토스 WebView 환경이 아닐 때 토스 로그인 버튼/안내 숨김
  // (토스 앱에서 열면 isTossWebView()가 true가 되어 노출됩니다)
  const tossBtn = document.getElementById('tossLoginBtn');
  const tossNote = document.getElementById('tossLoginNote');
  if (tossBtn && tossNote) {
    const show = isTossWebView();
    tossBtn.style.display = show ? '' : 'none';
    tossNote.style.display = show ? '' : 'none';
    // 구분선도 함께 제어 (tossLoginBtn 바로 앞 형제 요소)
    const divider = tossBtn.previousElementSibling;
    if (divider) divider.style.display = show ? '' : 'none';
  }
}

/* ─────────────────── SECTION ─────────────────── */
const SECTIONS = ['analyze','history','health','result-detail'];
function showSection(id) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.getElementById('sec-' + id).classList.add('active');
  const idx = SECTIONS.indexOf(id);
  if (idx >= 0) document.querySelectorAll('.tab')[idx].classList.add('active');
  if (id === 'history') renderHistory();
  if (id === 'result-detail') renderResultDetail();
}
function scrollToProfileCard() {
  showSection('analyze');
  const card = document.getElementById('profileCard');
  if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ─────────────────── AUTH UI ─────────────────── */
let authMode = 'login';
function setAuthState(accessToken, refreshToken, user) {
  state.authToken = (accessToken || '').trim();
  state.refreshToken = (refreshToken || '').trim();
  state.authUser = user || null;
  if (state.authToken) localStorage.setItem('auth_token', state.authToken);
  else localStorage.removeItem('auth_token');
  if (state.refreshToken) localStorage.setItem('refresh_token', state.refreshToken);
  else localStorage.removeItem('refresh_token');
  if (state.authUser) localStorage.setItem('auth_user', JSON.stringify(state.authUser));
  else localStorage.removeItem('auth_user');
  updateAuthUI();
}
function updateAuthUI() {
  const btn = document.getElementById('authBtn');
  if (!btn) return;
  if (!state.authUser) {
    btn.textContent = '로그인';
    btn.onclick = openAuthModal;
    return;
  }
  const name = (state.authUser.nickname || state.authUser.email || '사용자');
  btn.textContent = `👤 ${name} (로그아웃)`;
  btn.onclick = () => {
    if (!confirm('로그아웃할까요?')) return;
    authLogout();
  };
}
function authLogout() {
  setAuthState('', '', null);
  state.history = safeParse(localStorage.getItem(LOCAL_HISTORY_KEY), safeParse(localStorage.getItem(LEGACY_HISTORY_KEY), []));
  renderHistory();
}
function updateAuthModalView() {
  const title = document.getElementById('authTitle');
  const nickname = document.getElementById('authNickname');
  const toggle = document.getElementById('authToggleBtn');
  if (!title || !nickname || !toggle) return;
  const isSignup = authMode === 'signup';
  title.textContent = isSignup ? '회원가입' : '로그인';
  nickname.style.display = isSignup ? '' : 'none';
  toggle.textContent = isSignup ? '로그인으로 전환' : '회원가입으로 전환';
}
function openAuthModal() {
  updateAuthModalView();
  const modal = document.getElementById('authModal');
  if (modal) modal.style.display = 'flex';
}
function closeAuthModal() {
  const modal = document.getElementById('authModal');
  if (modal) modal.style.display = 'none';
}
function toggleAuthMode() {
  authMode = authMode === 'login' ? 'signup' : 'login';
  updateAuthModalView();
}

/* ── 토스 로그인 ─────────────────────────────────────────── */

/**
 * 토스 앱인토스 WebView 환경 여부를 감지합니다.
 * 토스 앱은 WebView UA에 'TOSSAPP' 혹은 'TossApp'을 포함하거나,
 * SDK가 window.appLogin 브릿지를 주입해요.
 */
function isTossWebView() {
  const ua = navigator.userAgent || '';
  return (
    /TOSSAPP/i.test(ua) ||
    /TossApp/i.test(ua) ||
    typeof window.appLogin === 'function'
  );
}

/**
 * window.appLogin이 주입될 때까지 최대 timeout(ms)까지 대기합니다.
 * 토스 앱인토스 WebView는 페이지 로드 직후 네이티브 브릿지를 주입하는데,
 * 타이밍 차이가 있을 수 있어 폴링으로 기다립니다.
 */
function waitForAppLogin(timeout = 3000) {
  return new Promise((resolve, reject) => {
    if (typeof window.appLogin === 'function') { resolve(); return; }
    const interval = 100;
    let elapsed = 0;
    const timer = setInterval(() => {
      elapsed += interval;
      if (typeof window.appLogin === 'function') {
        clearInterval(timer);
        resolve();
      } else if (elapsed >= timeout) {
        clearInterval(timer);
        reject(new Error('토스 SDK를 찾을 수 없어요.'));
      }
    }, interval);
  });
}

async function loginWithToss() {
  // 토스 WebView 환경이 아닐 경우 안내
  if (!isTossWebView()) {
    alert('토스 로그인은 토스 앱 안에서만 사용할 수 있어요.\n일반 이메일 로그인을 이용해 주세요.');
    return;
  }

  const btn = document.getElementById('tossLoginBtn');
  const originalText = btn ? btn.innerHTML : '';
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<span style="opacity:0.7">인증 중...</span>';
  }

  try {
    // SDK 브릿지 주입 대기 (최대 3초)
    await waitForAppLogin(3000);

    // appLogin() → { authorizationCode, referrer }
    // 샌드박스 앱에서는 referrer = 'sandbox', 실제 토스앱은 'DEFAULT'
    const { authorizationCode, referrer } = await window.appLogin();
    if (!authorizationCode) throw new Error('인가 코드를 받지 못했어요.');

    // 서버에서 인가코드 → JWT 교환
    const res = await fetch(state.apiBaseUrl + '/api/auth/toss', {
      method: 'POST',
      headers: buildApiHeaders(false),
      body: JSON.stringify({
        authorization_code: authorizationCode,
        referrer: referrer || 'DEFAULT',
      }),
    });
    const data = await parseApiResponse(res);
    if (!res.ok) throw new Error(data.detail || '토스 로그인에 실패했어요.');

    setAuthState(data.access_token, data.refresh_token, data.user || null);
    closeAuthModal();
    await loadServerProfile();
    await loadServerHistory();
    alert('토스 로그인 성공!');
  } catch (e) {
    // 사용자가 직접 취소한 경우는 조용히 처리
    const msg = (e && e.message) || '';
    if (!msg || msg.toLowerCase().includes('cancel') || msg.includes('취소')) return;
    alert(msg || '토스 로그인 중 오류가 발생했어요.');
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = originalText;
    }
  }
}
async function submitAuth() {
  const email = (document.getElementById('authEmail')?.value || '').trim();
  const password = (document.getElementById('authPassword')?.value || '').trim();
  const nickname = (document.getElementById('authNickname')?.value || '').trim();
  if (!email) { alert('이메일을 입력해 주세요.'); return; }
  if (password.length < 8) { alert('비밀번호는 8자 이상 입력해 주세요.'); return; }
  if (authMode === 'signup' && nickname.length > 24) { alert('닉네임은 24자 이하로 입력해 주세요.'); return; }
  try {
    const path = authMode === 'signup' ? '/api/auth/register' : '/api/auth/login';
    const body = authMode === 'signup'
      ? { email, password, nickname }
      : { email, password };
    const res = await fetch(state.apiBaseUrl + path, {
      method: 'POST',
      headers: buildApiHeaders(false),
      body: JSON.stringify(body),
    });
    const data = await parseApiResponse(res);
    if (!res.ok) throw new Error(data.detail || '인증에 실패했어요.');
    setAuthState(data.access_token, data.refresh_token, data.user || null);
    closeAuthModal();
    await loadServerProfile();
    await loadServerHistory();
    alert(authMode === 'signup' ? '회원가입이 완료됐어요.' : '로그인 성공!');
  } catch (e) {
    alert(e.message || '인증 중 오류가 발생했어요.');
  }
}
async function refreshAccessToken() {
  if (!state.refreshToken) return false;
  try {
    const res = await fetch(state.apiBaseUrl + '/api/auth/refresh', {
      method: 'POST',
      headers: buildApiHeaders(false),
      body: JSON.stringify({ refresh_token: state.refreshToken }),
    });
    const data = await parseApiResponse(res);
    if (!res.ok) {
      authLogout();
      return false;
    }
    setAuthState(data.access_token, data.refresh_token, data.user || state.authUser);
    return true;
  } catch {
    authLogout();
    return false;
  }
}
async function apiFetch(url, options = {}, retryOn401 = true) {
  const headers = Object.assign({}, buildApiHeaders(true), options.headers || {});
  let res = await fetch(url, Object.assign({}, options, { headers }));
  if (res.status === 401 && retryOn401 && state.refreshToken) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      const retryHeaders = Object.assign({}, buildApiHeaders(true), options.headers || {});
      res = await fetch(url, Object.assign({}, options, { headers: retryHeaders }));
    }
  }
  return res;
}
async function loadServerHistory() {
  if (!state.authToken) return;
  try {
    const res = await apiFetch(state.apiBaseUrl + '/api/history?limit=50');
    const data = await parseApiResponse(res);
    if (!res.ok) return;
    const rows = Array.isArray(data.items) ? data.items : [];
    state.history = rows.map(r => {
      const result = r.result || {};
      const alerts = Array.isArray(result.alerts) ? result.alerts : [];
      return {
        id: r.id,
        date: new Date(r.created_at).toLocaleString('ko-KR', { month:'long', day:'numeric', hour:'2-digit', minute:'2-digit' }),
        food_name: r.food_name,
        calories: r.calories,
        overall_score: r.overall_score,
        gi_level: r.gi_level,
        carbs: Number(result.carbs || 0),
        protein: Number(result.protein || 0),
        fat: Number(result.fat || 0),
        fiber: Number(result.fiber || 0),
        expert_comment: String(result.expert_comment || ''),
        expert_risk: String(result.expert_risk || 'warn'),
        alerts: alerts
          .filter(a => a && a.type !== 'good' && a.title !== '개인 맞춤 가이드')
          .map(a => ({ title: String(a.title || '알림'), message: String(a.message || ''), type: String(a.type || 'warn') })),
      };
    });
    renderHistory();
  } catch {}
}
async function loadServerProfile() {
  if (!state.authToken) return;
  try {
    const res = await apiFetch(state.apiBaseUrl + '/api/user/profile');
    const data = await parseApiResponse(res);
    if (!res.ok) return;
    if (data.profile && typeof data.profile === 'object') {
      state.profile = { ...state.profile, ...data.profile };
      localStorage.setItem('user_profile', JSON.stringify(state.profile));
      fillProfileInputs();
    }
    if (data.health && typeof data.health === 'object') {
      state.health = { ...state.health, ...data.health };
      localStorage.setItem('health_data', JSON.stringify(state.health));
      renderHealthGrid();
      renderHealthSummary();
    }
    refreshProfileNotice();
    checkAnalyzeBtn();
  } catch {}
}

/* ─────────────────── API / SERVER ─────────────────── */
function openApiModal() {
  document.getElementById('apiKeyInput').value = state.apiBaseUrl || '';
  document.getElementById('apiAuthInput').value = state.appApiKey || '';
  document.getElementById('apiModal').classList.add('open');
}
function saveApiKey() {
  const baseUrl = normalizeBaseUrl(document.getElementById('apiKeyInput').value);
  const appKey = (document.getElementById('apiAuthInput').value || '').trim();
  if (!baseUrl) {
    alert('http:// 또는 https:// 로 시작하는 주소를 입력해 주세요.'); return;
  }
  state.apiBaseUrl = baseUrl;
  state.appApiKey = appKey;
  localStorage.setItem('backend_url', state.apiBaseUrl);
  localStorage.setItem('backend_app_key', state.appApiKey);
  document.getElementById('apiModal').classList.remove('open');
  updateApiBtn(); pingBackend();
}
function updateApiBtn() {
  const btn = document.getElementById('apiKeyBtn');
  btn.textContent = `서버: ${state.apiBaseUrl.replace(/^https?:\/\//, '')}`;
  state.backendReady ? btn.classList.add('set') : btn.classList.remove('set');
}
function buildApiHeaders(includeAuth = true) {
  const headers = { 'Content-Type': 'application/json' };
  if (state.appApiKey) headers['X-App-Key'] = state.appApiKey;
  if (includeAuth && state.authToken) headers['Authorization'] = `Bearer ${state.authToken}`;
  return headers;
}
async function pingBackend() {
  const notice = document.getElementById('noKeyNotice');
  notice.innerHTML = '⏳ <strong>서버 연결 확인 중...</strong>';
  notice.classList.add('show');
  try {
    const res = await fetch(state.apiBaseUrl + '/health', { headers: buildApiHeaders() });
    if (!res.ok) throw new Error();
    state.backendReady = true;
    notice.classList.remove('show');
  } catch {
    state.backendReady = false;
    notice.innerHTML = `⚠️ <strong>백엔드에 연결되지 않았어요.</strong> 현재 주소: ${state.apiBaseUrl}<br>FastAPI 서버 실행 후 다시 시도해 주세요.`;
    notice.classList.add('show');
  }
  updateApiBtn(); checkAnalyzeBtn();
}

/* ─────────────────── PROFILE ─────────────────── */
function isProfileComplete() {
  return Number(state.profile.age) > 0 && !!state.profile.gender;
}
function refreshProfileNotice() {
  document.getElementById('profileNotice').style.display = isProfileComplete() ? 'none' : 'block';
}
function fillProfileInputs() {
  document.getElementById('profileAge').value = state.profile.age || '';
  document.getElementById('profileGender').value = state.profile.gender || '';
  document.getElementById('profileHeight').value = state.profile.height || '';
  document.getElementById('profileWeight').value = state.profile.weight || '';
}
function saveProfileData() {
  const age = Number(document.getElementById('profileAge').value);
  const gender = document.getElementById('profileGender').value;
  const heightRaw = (document.getElementById('profileHeight').value || '').trim();
  const weightRaw = (document.getElementById('profileWeight').value || '').trim();
  if (!age || age < 1 || age > 120) { alert('나이를 1~120 범위로 입력해 주세요.'); return; }
  if (!gender) { alert('성별을 선택해 주세요.'); return; }
  const height = heightRaw === '' ? '' : Number(heightRaw);
  const weight = weightRaw === '' ? '' : Number(weightRaw);
  if (heightRaw !== '' && (!height || height < 80 || height > 250)) { alert('키는 80~250cm 범위로 입력해 주세요.'); return; }
  if (weightRaw !== '' && (!weight || weight < 20 || weight > 300)) { alert('몸무게는 20~300kg 범위로 입력해 주세요.'); return; }
  state.profile = { age, gender, height, weight };
  localStorage.setItem('user_profile', JSON.stringify(state.profile));
  refreshProfileNotice(); checkAnalyzeBtn();
  if (state.authToken) {
    apiFetch(state.apiBaseUrl + '/api/user/profile', {
      method: 'PUT',
      headers: buildApiHeaders(true),
      body: JSON.stringify({ profile: state.profile }),
    }, true).catch(() => {});
  }
  alert('기본 정보가 저장되었어요! 😊');
}

/* ─────────────────── HEALTH DATA ─────────────────── */
function getFoodHints() {
  return {
    foodName: (document.getElementById('foodNameInput').value || '').trim(),
    ingredients: (document.getElementById('ingredientInput').value || '').trim(),
  };
}
function checkAnalyzeBtn() {
  const hints = getFoodHints();
  const hasPhoto = !!state.foodBase64;
  const hasText = !!hints.foodName || !!hints.ingredients;
  const hasFoodInput = hasPhoto || hasText;
  const ok = state.backendReady && isProfileComplete() && hasFoodInput;
  document.getElementById('analyzeBtn').disabled = !ok;
}
function getThreshold(meta) {
  if (meta.key !== 'hemoglobin') return { warn: meta.warn, danger: meta.danger };
  if (state.profile.gender === 'male') return { warn: 13, danger: 12 };
  if (state.profile.gender === 'female') return { warn: 12, danger: 11 };
  return { warn: 12.5, danger: 11.5 };
}
function getStatus(meta, val) {
  const v = parseFloat(val);
  if (Number.isNaN(v)) return 'unset';
  const th = getThreshold(meta);
  if (meta.goodBelow) {
    if (v >= th.danger) return 'danger';
    if (v >= th.warn) return 'warn';
    return 'good';
  }
  if (v <= th.danger) return 'danger';
  if (v <= th.warn) return 'warn';
  return 'good';
}
function getStatusLabel(s) {
  return { good:'정상', warn:'주의', danger:'위험', unset:'미입력' }[s];
}
function renderHealthGrid() {
  const grid = document.getElementById('healthGrid');
  grid.innerHTML = HEALTH_META.map(m => {
    const val = state.health[m.key];
    const exists = hasValue(val);
    const status = exists ? getStatus(m, val) : 'unset';
    const cls = exists ? status : '';
    return `<div class="health-item ${cls}">
      <div class="health-label">${m.label}</div>
      <div class="health-val ${exists ? status : ''}">${exists ? val : '—'}<span class="health-unit">${exists ? ' '+m.unit : ''}</span></div>
      ${exists ? `<div class="health-status ${status}">${getStatusLabel(status)}</div>` : '<div class="health-status" style="color:var(--text-light)">미입력</div>'}
    </div>`;
  }).join('');
}
function renderHealthSummary() {
  const issues = HEALTH_META.filter(m => hasValue(state.health[m.key]) && getStatus(m, state.health[m.key]) !== 'good');
  const card = document.getElementById('healthSummaryCard');
  const content = document.getElementById('healthSummaryContent');
  if (!issues.length) { card.style.display = 'none'; return; }
  card.style.display = 'block';
  content.innerHTML = issues.map(m => {
    const status = getStatus(m, state.health[m.key]);
    return `<div class="alert-box alert-${status === 'danger' ? 'danger' : 'warn'}">
      <div class="alert-title">${m.label} ${state.health[m.key]}${m.unit} — ${getStatusLabel(status)}</div>
      ${getHealthAdvice(m.key, state.health[m.key])}
    </div>`;
  }).join('');
}
function getHealthAdvice(key, val) {
  const v = parseFloat(val);
  const advice = {
    glucose: v >= 126 ? '혈당이 높은 구간이에요. 흰쌀밥과 단순당을 줄이고 채소-단백질을 먼저 드세요.' : '전당뇨 범위예요. 흰쌀밥 대신 잡곡, 단순당 섭취를 줄여 주세요.',
    hba1c: v >= 6.5 ? '장기 혈당 관리가 필요해요. 정제 탄수화물 섭취 빈도를 줄이세요.' : '당화혈색소 관리가 필요해요. 식후 가벼운 활동과 섬유질 섭취를 늘려 보세요.',
    tchol: '포화지방과 트랜스지방 섭취를 줄이고, 생선·견과류·채소 비중을 늘려 주세요.',
    ldl: v >= 160 ? 'LDL이 높아요. 삼겹살, 튀김, 가공육은 주 1~2회 이하로 제한해 보세요.' : 'LDL 관리를 위해 포화지방 음식을 줄이고 통곡물/채소 섭취를 늘려 주세요.',
    hdl: 'HDL이 낮은 편이에요. 등푸른생선, 견과류, 유산소 운동을 꾸준히 유지해 주세요.',
    tg: v >= 200 ? '중성지방이 높아요. 음주와 단순 탄수화물(빵, 과자, 달달한 음료)을 우선 줄이세요.' : '중성지방 관리를 위해 탄수화물 과다 섭취와 잦은 음주를 줄여 주세요.',
    ast: '간 수치가 높아요. 기름진 음식과 음주를 강하게 제한해 주세요.',
    alt: '간 부담 신호가 있어요. 야식/음주 빈도를 줄이고 과식을 피하세요.',
    hemoglobin: '헤모글로빈이 낮으면 철분이 풍부한 식품(살코기, 콩, 시금치)과 비타민C 조합이 도움이 됩니다.',
    bp: v >= 140 ? '혈압 관리가 필요해요. 국물·가공식품·짠 반찬 빈도를 줄여 주세요.' : '나트륨 섭취를 줄이고 채소/칼륨 섭취를 늘려 주세요.',
  };
  return advice[key] || '';
}
function openHealthModal() { fillHealthInputs(); document.getElementById('healthModal').classList.add('open'); }
function closeHealthModal() { document.getElementById('healthModal').classList.remove('open'); }
function fillHealthInputs() {
  HEALTH_META.forEach(m => {
    const el = document.getElementById('inp-' + m.key);
    if (el) el.value = hasValue(state.health[m.key]) ? state.health[m.key] : '';
  });
}
function saveHealthData() {
  HEALTH_META.forEach(m => {
    const el = document.getElementById('inp-' + m.key);
    if (!el) return;
    const v = el.value.trim();
    if (v) state.health[m.key] = v; else delete state.health[m.key];
  });
  localStorage.setItem('health_data', JSON.stringify(state.health));
  if (state.authToken) {
    apiFetch(state.apiBaseUrl + '/api/user/profile', {
      method: 'PUT',
      headers: buildApiHeaders(true),
      body: JSON.stringify({ health: state.health }),
    }, true).catch(() => {});
  }
  closeHealthModal(); renderHealthGrid(); renderHealthSummary(); checkAnalyzeBtn();
}
function buildHealthPayload() {
  const p = {};
  HEALTH_META.forEach(m => { if (hasValue(state.health[m.key])) p[m.key] = Number(state.health[m.key]); });
  return p;
}
function mergeHealthData(extracted) {
  if (!extracted || typeof extracted !== 'object') return false;
  let changed = false;
  HEALTH_META.forEach(m => {
    const v = extracted[m.key];
    if (!hasValue(v)) return;
    state.health[m.key] = v; changed = true;
  });
  if (!changed) return false;
  localStorage.setItem('health_data', JSON.stringify(state.health));
  if (state.authToken) {
    apiFetch(state.apiBaseUrl + '/api/user/profile', {
      method: 'PUT',
      headers: buildApiHeaders(true),
      body: JSON.stringify({ health: state.health }),
    }, true).catch(() => {});
  }
  fillHealthInputs(); renderHealthGrid(); renderHealthSummary();
  return true;
}

/* ─────────────────── FILE HANDLING ─────────────────── */
async function handleFoodImg(e) {
  const file = e.target.files[0]; if (!file) return;
  try {
    const optimized = await optimizeImageForUpload(file, 800, 0.84);
    state.foodFile = file;
    state.foodMime = optimized.mime || 'image/jpeg';
    state.allowTextFallback = false;
    state.foodBase64 = optimized.dataURL.split(',')[1];
    document.getElementById('foodImg').src = optimized.dataURL;
    document.getElementById('foodPreview').style.display = 'block';
    ['upload-icon','upload-label','upload-hint'].forEach(cls =>
      document.getElementById('foodZone').querySelector('.'+cls).style.display = 'none');
    checkAnalyzeBtn();
  } catch {
    alert('이미지 처리에 실패했어요. 다시 시도해 주세요.');
  }
}
function removeFoodImg() { clearFoodUploadInMemory(); resetResult(); }
function clearFoodUploadInMemory() {
  state.foodFile = null; state.foodBase64 = null; state.foodMime = '';
  const img = document.getElementById('foodImg');
  if (img) img.removeAttribute('src');
  document.getElementById('foodPreview').style.display = 'none';
  ['upload-icon','upload-label','upload-hint'].forEach(cls =>
    document.getElementById('foodZone').querySelector('.'+cls).style.display = '');
  document.getElementById('foodInput').value = '';
  checkAnalyzeBtn();
}
async function handleReport(e) {
  const file = e.target.files[0]; if (!file) return;
  state.reportFile = file;
  state.reportIsPdf = file.type === 'application/pdf';
  state.reportMime = file.type || (state.reportIsPdf ? 'application/pdf' : 'image/jpeg');
  try {
    if (state.reportIsPdf) {
      const dataURL = await readFileAsDataURL(file);
      state.reportBase64 = dataURL.split(',')[1];
    } else {
      const optimized = await optimizeImageForUpload(file, 1200, 0.88);
      state.reportMime = optimized.mime || 'image/jpeg';
      state.reportBase64 = optimized.dataURL.split(',')[1];
    }
    document.getElementById('reportChip').style.display = 'flex';
    document.getElementById('reportName').textContent = file.name + ' — 수치 추출 중...';
    try {
      const extracted = await extractHealthFromReport(state.reportBase64, state.reportMime);
      const merged = mergeHealthData(extracted);
      document.getElementById('reportName').textContent = file.name + (merged ? ' — 수치 추출 완료' : ' — 추출 항목 없음');
    } catch {
      document.getElementById('reportName').textContent = file.name + ' — 추출 실패';
    } finally { clearReportUploadInMemory(false); }
  } catch {
    alert('결과지 파일 처리에 실패했어요. 다시 시도해 주세요.');
  }
}
function removeReport() { clearReportUploadInMemory(true); }
function clearReportUploadInMemory(clearChip) {
  state.reportFile = null; state.reportBase64 = null; state.reportIsPdf = false; state.reportMime = '';
  document.getElementById('reportInput').value = '';
  if (clearChip) document.getElementById('reportChip').style.display = 'none';
}
async function handleReportFromHealth(e) {
  const file = e.target.files[0]; if (!file) return;
  if (!state.backendReady) { alert('먼저 백엔드 서버를 연결해 주세요.'); return; }
  try {
    let b64 = '';
    let mime = file.type || 'image/jpeg';
    if (mime === 'application/pdf') {
      const dataURL = await readFileAsDataURL(file);
      b64 = dataURL.split(',')[1] || '';
    } else {
      const optimized = await optimizeImageForUpload(file, 1200, 0.88);
      mime = optimized.mime || 'image/jpeg';
      b64 = optimized.dataURL.split(',')[1] || '';
    }
    document.getElementById('healthReportChip').style.display = 'flex';
    document.getElementById('healthReportName').textContent = '분석 중...';
    try {
      const extracted = await extractHealthFromReport(b64, mime);
      const merged = mergeHealthData(extracted);
      document.getElementById('healthReportName').textContent =
        merged ? `${file.name} — 수치 추출 완료 ✅` : `${file.name} — 추출 항목 없음`;
    } catch {
      document.getElementById('healthReportName').textContent = '추출 실패. 직접 입력해 주세요.';
    }
  } catch {
    document.getElementById('healthReportChip').style.display = 'flex';
    document.getElementById('healthReportName').textContent = '파일 처리 실패. 다시 시도해 주세요.';
  }
}
async function extractHealthFromReport(b64, mimeType) {
  const res = await apiFetch(state.apiBaseUrl + '/api/health/extract', {
    method: 'POST',
    headers: buildApiHeaders(true),
    body: JSON.stringify({ file_base64: b64, mime_type: mimeType }),
  }, true);
  const data = await parseApiResponse(res);
  if (!res.ok) throw new Error(data.detail || data.error || '건강검진 결과 추출 실패');
  return data.health || {};
}

async function parseApiResponse(res) {
  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  if (contentType.includes('application/json')) {
    try {
      return await res.json();
    } catch {
      return { detail: `서버 응답(JSON) 파싱 실패 (${res.status})` };
    }
  }
  const text = await res.text();
  if (!res.ok) {
    return { detail: `서버 오류 (${res.status}): ${text || '응답 본문 없음'}` };
  }
  return { raw_text: text };
}

/* ─────────────────── ANALYSIS ─────────────────── */
function normalizeAnalysisResult(raw) {
  const base = raw || {};
  const result = {
    food_name: base.food_name || '분석 음식',
    calories: Number(base.calories || 0),
    carbs: Number(base.carbs || 0),
    protein: Number(base.protein || 0),
    fat: Number(base.fat || 0),
    fiber: Number(base.fiber || 0),
    gi_level: ['low','mid','high'].includes(base.gi_level) ? base.gi_level : 'mid',
    gi_score: Number(base.gi_score || 55),
    sodium: Number(base.sodium || 0),
    alerts: Array.isArray(base.alerts) ? base.alerts : [],
    recommend_foods: Array.isArray(base.recommend_foods) ? base.recommend_foods : [],
    avoid_foods: Array.isArray(base.avoid_foods) ? base.avoid_foods : [],
    overall_score: Number(base.overall_score || 50),
    expert_comment: base.expert_comment || '',
    expert_risk: ['danger','warn','ok'].includes(base.expert_risk) ? base.expert_risk : 'warn',
    medical_disclaimer: base.medical_disclaimer || '이 분석은 참고용이며 의료 조언이 아닙니다.',
  };
  if (Array.isArray(base.personal_rules) && base.personal_rules.length) {
    result.alerts = [
      ...base.personal_rules.map(r => ({ type: 'warn', title: '개인 맞춤 가이드', message: r })),
      ...result.alerts,
    ];
  }
  return result;
}

async function runAnalysis() {
  if (!state.backendReady) { alert('백엔드 서버 연결을 먼저 확인해 주세요.'); return; }
  if (!isProfileComplete()) { alert('나이/성별을 먼저 입력해 주세요.'); scrollToProfileCard(); return; }
  const hints = getFoodHints();
  const canUseTextFallback = !!hints.foodName || !!hints.ingredients;
  if (!state.foodBase64 && !canUseTextFallback) {
    alert('음식 사진을 올리거나, 음식명/재료를 입력해 주세요.');
    return;
  }
  document.getElementById('resultWrap').classList.remove('show');
  document.getElementById('resultWrap').innerHTML = '';
  document.getElementById('loadingWrap').classList.add('show');
  document.getElementById('analyzeBtn').disabled = true;

  const steps = ['음식 인식 중 🍱', '영양소 계산 중 🔢', '검진 수치 연계 중 💊', '맞춤 조언 생성 중 ✨'];
  let si = 0;
  let stepInterval = setInterval(() => {
    si = (si + 1) % steps.length;
    document.getElementById('loadingStep').textContent = steps[si];
  }, 1200);

  try {
    const payload = {
      demographics: { age: Number(state.profile.age), gender: state.profile.gender },
      health: buildHealthPayload(),
      food_image_base64: state.foodBase64 || null,
      food_image_mime: state.foodMime || null,
      food_name_hint: hints.foodName || null,
      ingredients_hint: hints.ingredients || null,
    };
    const res = await apiFetch(state.apiBaseUrl + '/api/meal/analyze', {
      method: 'POST', headers: buildApiHeaders(),
      body: JSON.stringify(payload),
    }, true);
    const data = await parseApiResponse(res);
    if (!res.ok) throw new Error(data.detail || data.error || '분석 실패');
    const result = normalizeAnalysisResult(data.result || data);
    state.allowTextFallback = false;
    renderResult(result); saveHistory(result, data.saved_id || null);
  } catch (err) {
    if (state.foodBase64 && !hints.foodName && !hints.ingredients) {
      state.allowTextFallback = true;
      alert('사진 분석이 어려웠어요. 음식명과 재료를 입력한 뒤 다시 분석해 주세요.');
      document.getElementById('foodNameInput').focus();
    } else {
      alert('분석 중 오류가 발생했어요: ' + err.message);
    }
  } finally {
    clearInterval(stepInterval);
    document.getElementById('loadingWrap').classList.remove('show');
    clearFoodUploadInMemory();
    // 실패 시 텍스트 fallback 입력값은 유지해 재시도를 쉽게 합니다.
    checkAnalyzeBtn();
  }
}

/* ─────────────────── RENDER RESULT ─────────────────── */
function renderResult(r) {
  const giLabel = { low: '저GI (GI '+r.gi_score+')', mid: '중GI (GI '+r.gi_score+')', high: '고GI (GI '+r.gi_score+')' };
  const giClass = { low: 'gi-low', mid: 'gi-mid', high: 'gi-high' };
  const scoreColor = r.overall_score >= 70 ? 'var(--accent)' : r.overall_score >= 40 ? 'var(--warn)' : 'var(--danger)';
  const total = (r.carbs||0) + (r.protein||0) + (r.fat||0) + (r.fiber||0);
  const pct = v => total ? Math.round((v/total)*100) : 0;

  // Score emoji
  const scoreEmoji = r.overall_score >= 70 ? '😊' : r.overall_score >= 40 ? '😐' : '😟';
  const scoreMsg = r.overall_score >= 70 ? '건강한 선택이에요!' : r.overall_score >= 40 ? '그럭저럭 괜찮아요' : '조금 주의가 필요해요';

  // Build alerts only (non-personal-rule)
  const alertsHtml = (r.alerts || [])
    .filter(a => a.title !== '개인 맞춤 가이드')
    .map(a => `<div class="alert-box alert-${a.type||'warn'}">
      <div class="alert-title">${alertIcon(a.type)} ${a.title||'맞춤 알림'}</div>${a.message||''}</div>`).join('');

  // Personal rules
  const rulesHtml = (r.alerts || [])
    .filter(a => a.title === '개인 맞춤 가이드')
    .map(a => `<div class="alert-box alert-warn">💡 ${a.message}</div>`).join('');

  const pairCards = buildNutrientPairingCards(r);
  const pairCardsHtml = pairCards.map(card => `
    <div style="background:var(--bg);border:1px solid var(--border);border-radius:10px;padding:12px;margin-bottom:10px">
      <div style="font-size:12px;font-weight:700;color:var(--accent);margin-bottom:6px">${card.title}</div>
      ${card.meta ? `<div style="font-size:11px;color:var(--text-light);margin-bottom:6px">${card.meta}</div>` : ''}
      <div style="font-size:12px;color:var(--text-muted);margin-bottom:8px">${card.reason}</div>
      <div style="font-size:12px;font-weight:600;color:var(--text);margin-bottom:8px">이것과 같이 드시면 조합이 좋습니다.</div>
      <div style="font-size:11px;color:var(--text-muted);margin-bottom:6px">보완 식품</div>
      <div class="tag-row" style="margin-bottom:8px">${card.foods.map(f => `<span class="tag recommend">🥗 ${f}</span>`).join('')}</div>
      <div style="font-size:11px;color:var(--text-muted);margin-bottom:6px">추천 요리</div>
      <div class="tag-row">${card.dishes.map(d => `<span class="tag recommend">🍲 ${d}</span>`).join('')}</div>
    </div>`).join('');
  const avoidTags = (r.avoid_foods||[]).map(f => `<span class="tag avoid">⚠️ ${f}</span>`).join('');

  // Sodium pct of daily goal (2300mg)
  const sodiumPct = Math.min(Math.round((r.sodium/2300)*100), 100);
  const sodiumCls = sodiumPct >= 80 ? 'danger' : sodiumPct >= 50 ? 'warn' : '';
  const sodiumHtml = r.sodium ? `
    <div class="sodium-wrap">
      <div class="sodium-label-row">
        <span style="color:var(--text-muted)">나트륨 <strong style="color:var(--text)">${r.sodium}mg</strong></span>
        <span style="color:var(--text-muted)">일일 권장량의 <strong style="color:${sodiumPct>=80?'var(--danger)':sodiumPct>=50?'var(--warn)':'var(--accent)'}">${sodiumPct}%</strong></span>
      </div>
      <div class="sodium-track"><div class="sodium-fill ${sodiumCls}" style="width:${sodiumPct}%"></div></div>
    </div>` : '';

  document.getElementById('resultWrap').innerHTML = `
    <div class="card" style="margin-top:16px">
      <!-- 헤더 -->
      <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:14px">
        <div>
          <div class="result-food-name">${r.food_name||'음식'}</div>
          <div style="margin-top:4px">
            <span class="result-calories">${r.calories||0}</span>
            <span class="result-cal-unit"> kcal</span>
          </div>
        </div>
        <div class="score-ring-wrap">
          <svg width="70" height="70" viewBox="0 0 70 70">
            <circle cx="35" cy="35" r="28" fill="none" stroke="#F0EDE6" stroke-width="6"/>
            <circle cx="35" cy="35" r="28" fill="none" stroke="${scoreColor}" stroke-width="6"
              stroke-dasharray="${Math.round((r.overall_score/100)*175.9)} 175.9"
              stroke-dashoffset="44" stroke-linecap="round" transform="rotate(-90 35 35)"
              style="transition:stroke-dasharray 1s ease"/>
            <text x="35" y="38" text-anchor="middle" font-size="16" font-weight="700" fill="${scoreColor}" font-family="Noto Sans KR">${r.overall_score||0}</text>
          </svg>
          <div class="score-ring-label">건강 점수</div>
        </div>
      </div>

      <!-- 점수 메세지 + 위험도 배지 -->
      <div style="background:var(--surface2);border-radius:8px;padding:10px 14px;margin-bottom:14px;font-size:13px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px">
        <span>${scoreEmoji} <strong>${scoreMsg}</strong></span>
        ${r.expert_risk ? `<span style="font-size:11px;font-weight:700;padding:3px 10px;border-radius:10px;background:${{danger:'#FDECEA',warn:'#FEF3DC',ok:'#D8EDD6'}[r.expert_risk]||'#F0EDE6'};color:${{danger:'#C0392B',warn:'#C9840A',ok:'#2D6A4F'}[r.expert_risk]||'#8A8479'}">${{danger:'🚨 위험',warn:'⚠️ 주의',ok:'✅ 양호'}[r.expert_risk]||''}</span>` : ''}
      </div>

      <span class="gi-badge ${giClass[r.gi_level]||'gi-mid'}">${giLabel[r.gi_level]||''}</span>

      <!-- 결과 탭 -->
      <div class="result-tabs">
        <div class="result-tab active" onclick="switchResultTab(0)">영양소</div>
        <div class="result-tab" onclick="switchResultTab(1)">알림</div>
        <div class="result-tab" onclick="switchResultTab(2)">추천식품</div>
        <div class="result-tab" onclick="switchResultTab(3)">👨‍⚕️전문가</div>
      </div>

      <!-- 영양소 패널 -->
      <div class="result-panel active" id="rpanel-0">
        <div class="nutrient-bars">
          ${nutrientRow('탄수화물', r.carbs, pct(r.carbs), 'bar-carb', '#F4A04A')}
          ${nutrientRow('단백질', r.protein, pct(r.protein), 'bar-protein', '#5B9BD5')}
          ${nutrientRow('지방', r.fat, pct(r.fat), 'bar-fat', '#A678D0')}
          ${nutrientRow('식이섬유', r.fiber, pct(r.fiber), 'bar-fiber', '#4CAF80')}
        </div>
        ${sodiumHtml}
        <!-- 도넛 차트 (macro ratio) -->
        <div id="macroDonutWrap"></div>
      </div>

      <!-- 알림 패널 -->
      <div class="result-panel" id="rpanel-1">
        ${alertsHtml || '<div style="padding:12px;color:var(--text-muted);font-size:13px;text-align:center">😊 특별한 주의 알림이 없어요!</div>'}
        ${rulesHtml ? '<div style="margin-top:12px"><div style="font-size:12px;font-weight:700;color:var(--text-muted);margin-bottom:6px">🩺 내 건강수치 기반 개인 가이드</div>' + rulesHtml + '</div>' : ''}
      </div>

      <!-- 추천식품 패널 -->
      <div class="result-panel" id="rpanel-2">
        ${pairCardsHtml ? `<div style="margin-bottom:14px"><div style="font-size:12px;color:var(--text-muted);margin-bottom:8px;font-weight:600">영양소 보완 식품/요리 추천 👍</div>${pairCardsHtml}</div>` : ''}
        ${avoidTags ? `<div><div style="font-size:12px;color:var(--text-muted);margin-bottom:8px;font-weight:600">당분간 줄이면 좋은 음식 🚫</div><div class="tag-row">${avoidTags}</div></div>` : ''}
        ${!pairCardsHtml && !avoidTags ? '<div style="padding:12px;color:var(--text-muted);font-size:13px;text-align:center">추천/주의 식품 정보가 없어요</div>' : ''}
      </div>

      <!-- 전문가 코멘트 패널 -->
      <div class="result-panel" id="rpanel-3">
        <div id="expertCommentWrap"></div>
      </div>

      <div class="disclaimer">${r.medical_disclaimer}</div>
    </div>`;

  document.getElementById('resultWrap').classList.add('show');
  document.getElementById('analyzeBtn').disabled = false;
  document.getElementById('resultWrap').scrollIntoView({ behavior: 'smooth', block: 'start' });

  // Draw donut after render
  setTimeout(() => drawMacroDonut(r.carbs||0, r.protein||0, r.fat||0, r.fiber||0), 80);
  const expertWrap = document.getElementById('expertCommentWrap');
  if (expertWrap) expertWrap.innerHTML = buildExpertHtml(r.food_name, r.expert_comment, r.expert_risk);
}

function buildNutrientPairingCards(r) {
  const uniqueTake = (items, max) => {
    const out = [];
    (items || []).forEach(item => {
      const text = String(item || '').trim();
      if (!text || out.includes(text)) return;
      out.push(text);
    });
    return out.slice(0, max);
  };

  const getSeasonalGuide = () => {
    const month = new Date().getMonth() + 1;
    if (month >= 3 && month <= 5) {
      return {
        season: '봄',
        ingredients: ['냉이', '달래', '주꾸미', '봄동'],
        dishes: ['냉이된장국', '주꾸미 볶음', '달래비빔밥'],
      };
    }
    if (month >= 6 && month <= 8) {
      return {
        season: '여름',
        ingredients: ['오이', '토마토', '가지', '옥수수'],
        dishes: ['오이냉국', '가지볶음', '토마토 닭가슴살 샐러드'],
      };
    }
    if (month >= 9 && month <= 11) {
      return {
        season: '가을',
        ingredients: ['버섯', '고구마', '배', '무'],
        dishes: ['버섯전골', '고등어 무조림', '고구마 샐러드'],
      };
    }
    return {
      season: '겨울',
      ingredients: ['배추', '시금치', '대구', '무'],
      dishes: ['배추된장국', '대구탕', '시금치 두부무침'],
    };
  };

  const getAgeGuide = () => {
    const age = Number(state?.profile?.age || 0);
    if (age >= 10 && age <= 29) {
      return {
        group: '10~20대 맞춤',
        guide: '편의점/외식에서 고르기 쉬운 조리식 중심',
        foods: ['그릭요거트(무가당)', '즉석 닭가슴살', '샐러드팩', '두유(무가당)'],
        dishes: ['식당) 순두부찌개 + 공기밥 1/2', '식당) 생선구이 백반(국물 적게)', '편의점) 샐러드 + 계란 + 두유'],
      };
    }
    if (age >= 30 && age <= 59) {
      return {
        group: '30~50대 맞춤',
        guide: '직접 조리와 식당 메뉴를 균형 있게 병행',
        foods: ['두부', '생선', '잡곡밥', '나물반찬'],
        dishes: ['집밥) 잡곡밥 + 생선구이 + 나물', '식당) 쌈밥정식(밥 적게)', '집밥) 두부부침 + 채소무침'],
      };
    }
    if (age >= 60 && age <= 69) {
      return {
        group: '60대 맞춤',
        guide: '저염·부드러운 직접 조리 + 소화 편한 외식',
        foods: ['연두부', '흰살생선', '시금치', '들깨'],
        dishes: ['집밥) 연두부 달걀찜', '식당) 맑은 생선탕 + 밥 1/2', '집밥) 들깨 버섯탕'],
      };
    }
    if (age >= 70) {
      return {
        group: '70대+ 맞춤',
        guide: '씹기 편한 조리법 중심의 직접 조리 + 저염 외식',
        foods: ['두부', '달걀', '애호박', '흰살생선'],
        dishes: ['집밥) 두부달걀국', '집밥) 애호박 새우볶음', '식당) 생선조림(양념 적게)'],
      };
    }
    return {
      group: '일반 맞춤',
      guide: '기본 균형식 위주',
      foods: ['제철채소', '두부', '계란', '생선'],
      dishes: ['잡곡밥 + 생선구이 + 나물', '두부샐러드 + 계란'],
    };
  };

  const seasonGuide = getSeasonalGuide();
  const ageGuide = getAgeGuide();

  const carbs = Number(r.carbs || 0);
  const protein = Number(r.protein || 0);
  const fat = Number(r.fat || 0);
  const fiber = Number(r.fiber || 0);
  const sodium = Number(r.sodium || 0);
  const total = carbs + protein + fat + fiber;

  const carbRatio = total ? carbs / total : 0;
  const proteinRatio = total ? protein / total : 0;
  const fatRatio = total ? fat / total : 0;

  const cards = [];
  const pushCard = (key, title, reason, foods, dishes) => {
    if (cards.some(c => c.key === key)) return;
    cards.push({ key, title, reason, foods, dishes });
  };

  if (carbRatio >= 0.56 || carbs >= 70) {
    pushCard(
      'carb-balance',
      '탄수화물 균형 보완',
      '탄수화물 비중이 높아서 단백질과 식이섬유를 같이 보완하면 혈당 변동을 줄이기 좋아요.',
      ['삶은 달걀', '두부', '닭가슴살', '브로콜리'],
      ['두부 샐러드', '닭가슴살 채소볼', '계란찜 + 나물']
    );
  }
  if (protein < 20 || proteinRatio < 0.2) {
    pushCard(
      'protein',
      '단백질 보완',
      '현재 식단의 단백질이 낮아 포만감과 근육 유지에 불리할 수 있어요.',
      ['그릭요거트', '계란', '연두부', '생선구이'],
      ['그릭요거트 볼', '연두부 샐러드', '생선구이 정식(밥 적게)']
    );
  }
  if (fiber < 7) {
    pushCard(
      'fiber',
      '식이섬유 보완',
      '식이섬유가 부족하면 식후 혈당 관리와 포만감 유지가 어려워질 수 있어요.',
      ['양배추', '버섯', '해조류', '귀리'],
      ['버섯볶음', '해조 샐러드', '귀리밥 + 나물반찬']
    );
  }
  if (fat < 8 || fatRatio < 0.15) {
    pushCard(
      'healthy-fat',
      '좋은 지방 보완',
      '좋은 지방이 너무 낮으면 포만감이 빨리 떨어질 수 있어요.',
      ['아보카도', '아몬드', '호두', '올리브오일'],
      ['아보카도 샐러드', '견과류 토핑 요거트', '올리브오일 채소구이']
    );
  }
  if (sodium >= 900) {
    pushCard(
      'sodium-balance',
      '나트륨 균형 보완',
      '나트륨이 높은 편이라 칼륨이 많은 식품과 저염 조합으로 맞추는 것이 좋아요.',
      ['토마토', '바나나', '오이', '시금치'],
      ['저염 채소샐러드', '시금치나물 + 두부', '맑은 채소국']
    );
  }

  if (!cards.length) {
    pushCard(
      'balanced',
      '균형 유지 추천',
      '현재 구성이 비교적 균형적이라 다음 식사에서 같은 균형을 유지하면 좋아요.',
      ['제철채소', '잡곡밥', '생선구이', '두부'],
      ['잡곡밥 + 생선구이 + 나물', '두부샐러드 + 계란']
    );
  }
  return cards.slice(0, 3).map(card => ({
    ...card,
    meta: `${ageGuide.group} · ${seasonGuide.season} 제철 반영`,
    reason: `${card.reason} ${seasonGuide.season} 제철 식재료와 ${ageGuide.group} 식습관을 함께 반영했어요.`,
    foods: uniqueTake([...(card.foods || []), ...(seasonGuide.ingredients || []), ...(ageGuide.foods || [])], 6),
    dishes: uniqueTake([...(card.dishes || []), ...(seasonGuide.dishes || []), ...(ageGuide.dishes || [])], 5),
  }));
}

function nutrientRow(label, val, pctVal, cls, color) {
  return `<div class="nutrient-row">
    <span class="nutrient-name">${label}</span>
    <div class="bar-bg"><div class="bar-fill ${cls}" style="width:${pctVal}%"></div></div>
    <span class="nutrient-val">${val||0}g</span>
    <span style="width:32px;font-size:10px;color:var(--text-light);text-align:right">${pctVal}%</span>
  </div>`;
}
function alertIcon(type) {
  return type === 'danger' ? '🚨' : type === 'good' ? '✅' : '⚠️';
}
function switchResultTab(idx) {
  document.querySelectorAll('.result-tab').forEach((t,i) => t.classList.toggle('active', i===idx));
  document.querySelectorAll('.result-panel').forEach((p,i) => p.classList.toggle('active', i===idx));
}

function drawMacroDonut(carbs, protein, fat, fiber, options) {
  const opts = options || {};
  const targetId = opts.targetId || 'macroDonutWrap';
  const title = opts.title || '매크로 비율';
  const centerTop = opts.centerTop || '칼로리';
  const valueSuffix = opts.valueSuffix || 'g';
  const wrap = document.getElementById(targetId);
  if (!wrap) return;
  const total = carbs + protein + fat + fiber;
  if (total === 0) {
    wrap.innerHTML = `<div style="font-size:12px;color:var(--text-muted);font-weight:600">${title}</div>
      <div style="padding:12px 0;font-size:12px;color:var(--text-light)">데이터가 없어요.</div>`;
    return;
  }
  const data = [
    { label: '탄수화물', val: carbs, color: '#F4A04A' },
    { label: '단백질', val: protein, color: '#5B9BD5' },
    { label: '지방', val: fat, color: '#A678D0' },
    { label: '식이섬유', val: fiber, color: '#4CAF80' },
  ].filter(d => d.val > 0);

  const size = 120, cx = 60, cy = 60, r = 44, ir = 28;
  let startAngle = -Math.PI / 2;
  let arcs = '';
  data.forEach(d => {
    const slice = (d.val / total) * 2 * Math.PI;
    const endAngle = startAngle + slice;
    const x1 = cx + r * Math.cos(startAngle), y1 = cy + r * Math.sin(startAngle);
    const x2 = cx + r * Math.cos(endAngle), y2 = cy + r * Math.sin(endAngle);
    const ix1 = cx + ir * Math.cos(startAngle), iy1 = cy + ir * Math.sin(startAngle);
    const ix2 = cx + ir * Math.cos(endAngle), iy2 = cy + ir * Math.sin(endAngle);
    const large = slice > Math.PI ? 1 : 0;
    arcs += `<path d="M${ix1},${iy1} L${x1},${y1} A${r},${r} 0 ${large} 1 ${x2},${y2} L${ix2},${iy2} A${ir},${ir} 0 ${large} 0 ${ix1},${iy1} Z"
      fill="${d.color}" opacity="0.9"/>`;
    startAngle = endAngle;
  });

  const legendItems = data.map(d => `
    <div class="donut-legend-item">
      <div class="donut-dot" style="background:${d.color}"></div>
      <span>${d.label}</span>
      <span style="margin-left:auto;font-weight:700">${Math.round((d.val/total)*100)}%</span>
    </div>`).join('');

  wrap.innerHTML = `
    <div style="font-size:12px;color:var(--text-muted);font-weight:600;margin-bottom:8px">${title}</div>
    <div class="donut-wrap">
      <svg class="donut-svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
        ${arcs}
        <text x="${cx}" y="${cy-4}" text-anchor="middle" font-size="11" fill="#8A8479" font-family="Noto Sans KR">${centerTop}</text>
        <text x="${cx}" y="${cy+12}" text-anchor="middle" font-size="14" font-weight="700" fill="#1A1814" font-family="Noto Sans KR">${Math.round(total)}${valueSuffix}</text>
      </svg>
      <div class="donut-legend">${legendItems}</div>
    </div>`;
}

function resetResult() {
  document.getElementById('resultWrap').classList.remove('show');
  document.getElementById('resultWrap').innerHTML = '';
}

/* ─────────────────── RENDER RESULT DETAIL (건강검진 탭) ─────────────────── */
function renderResultDetail() {
  const hasData = HEALTH_META.some(m => hasValue(state.health[m.key]));
  document.getElementById('rdNoData').style.display = hasData ? 'none' : 'block';
  document.getElementById('rdContent').style.display = hasData ? 'block' : 'none';
  if (!hasData) return;

  // Overview chips
  const counts = { good: 0, warn: 0, danger: 0, unset: 0 };
  HEALTH_META.forEach(m => {
    const s = hasValue(state.health[m.key]) ? getStatus(m, state.health[m.key]) : 'unset';
    counts[s]++;
  });
  const emojiMap = { good: '✅', warn: '⚠️', danger: '🚨' };
  const colorMap = { good: 'hip-good', warn: 'hip-warn', danger: 'hip-danger' };
  const labelMap = { good: '정상', warn: '주의', danger: '위험' };
  document.getElementById('rdOverviewChips').innerHTML =
    ['good','warn','danger'].filter(s => counts[s] > 0).map(s => `
      <div class="health-impact-chip ${colorMap[s]}">
        <div class="hip-icon">${emojiMap[s]}</div>
        <div class="hip-label">${labelMap[s]} 항목</div>
        <div class="hip-status">${counts[s]}개</div>
      </div>`).join('') +
    `<div class="health-impact-chip">
      <div class="hip-icon">📊</div>
      <div class="hip-label">입력 항목</div>
      <div class="hip-status" style="color:var(--text-muted)">${HEALTH_META.length - counts.unset}개</div>
    </div>`;

  // Gauge list
  document.getElementById('rdGaugeList').innerHTML = HEALTH_META.map(m => {
    const val = state.health[m.key];
    const exists = hasValue(val);
    const status = exists ? getStatus(m, state.health[m.key]) : 'unset';
    let pctPos = 50;
    if (exists) {
      const v = parseFloat(val);
      pctPos = Math.max(2, Math.min(98, Math.round(((v - m.min) / (m.max - m.min)) * 100)));
    }
    // Zone widths (good/warn/danger)
    let goodW, warnW, dangerW;
    if (m.goodBelow) {
      goodW = Math.round(((m.warn - m.min) / (m.max - m.min)) * 100);
      warnW = Math.round(((m.danger - m.warn) / (m.max - m.min)) * 100);
      dangerW = 100 - goodW - warnW;
    } else {
      dangerW = Math.round(((m.danger - m.min) / (m.max - m.min)) * 100);
      warnW = Math.round(((m.warn - m.danger) / (m.max - m.min)) * 100);
      goodW = 100 - dangerW - warnW;
    }
    return `
      <div class="gauge-row">
        <div class="gauge-label">${m.label}</div>
        <div class="gauge-track">
          <div class="gauge-zones">
            ${m.goodBelow
              ? `<div class="gauge-zone-good" style="width:${goodW}%"></div><div class="gauge-zone-warn" style="width:${warnW}%"></div><div class="gauge-zone-danger" style="flex:1"></div>`
              : `<div class="gauge-zone-danger" style="width:${dangerW}%"></div><div class="gauge-zone-warn" style="width:${warnW}%"></div><div class="gauge-zone-good" style="flex:1"></div>`}
          </div>
          ${exists ? `<div class="gauge-needle ${status}" style="left:${pctPos}%"></div>` : ''}
        </div>
        <div class="gauge-val ${status}">${exists ? val + ' ' + m.unit : '—'}</div>
      </div>`;
  }).join('');

  // Radar chart
  drawRadar();

  // Group cards
  renderGroupCard('rdGlucoseGroup', ['glucose','hba1c']);
  renderGroupCard('rdLipidGroup', ['tchol','ldl','hdl','tg']);
  renderGroupCard('rdLiverBloodGroup', ['ast','alt','hemoglobin','bp']);
}

function renderGroupCard(elId, keys) {
  const el = document.getElementById(elId);
  const metas = HEALTH_META.filter(m => keys.includes(m.key));
  el.innerHTML = metas.map(m => {
    const val = state.health[m.key];
    const exists = hasValue(val);
    const status = exists ? getStatus(m, val) : 'unset';
    const statusEmoji = { good:'✅', warn:'⚠️', danger:'🚨', unset:'○' }[status];
    const advice = exists && status !== 'good' ? getHealthAdvice(m.key, val) : '';
    return `
      <div style="display:flex;align-items:flex-start;gap:12px;padding:10px 0;border-bottom:1px solid var(--border)">
        <div style="font-size:18px;flex-shrink:0;padding-top:2px">${statusEmoji}</div>
        <div style="flex:1">
          <div style="display:flex;align-items:baseline;gap:6px">
            <span style="font-size:13px;font-weight:600">${m.label}</span>
            ${exists
              ? `<span style="font-size:15px;font-weight:700;color:${status==='good'?'var(--accent)':status==='warn'?'var(--warn)':'var(--danger)'}">${val}</span><span style="font-size:11px;color:var(--text-muted)">${m.unit}</span>`
              : `<span style="font-size:12px;color:var(--text-light)">미입력</span>`}
            ${exists ? `<span style="font-size:11px;font-weight:600;padding:2px 7px;border-radius:10px;background:${status==='good'?'var(--accent-light)':status==='warn'?'var(--warn-light)':'var(--danger-light)'};color:${status==='good'?'var(--accent)':status==='warn'?'var(--warn)':'var(--danger)'}">${getStatusLabel(status)}</span>` : ''}
          </div>
          ${advice ? `<div style="font-size:12px;color:var(--text-muted);margin-top:4px;line-height:1.5">${advice}</div>` : ''}
        </div>
      </div>`;
  }).join('');
}

function drawRadar() {
  const canvas = document.getElementById('rdRadarCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  const cx = W / 2, cy = H / 2, maxR = Math.min(W, H) / 2 - 28;
  const keys = ['glucose','hba1c','tchol','ldl','hdl','tg','ast','alt','hemoglobin','bp'];
  const N = keys.length;
  const labels = ['혈당','HbA1c','콜레스테롤','LDL','HDL','중성지방','AST','ALT','헤모글로빈','혈압'];

  // Compute score for each (0~1, 1 = perfect)
  function scoreFor(m, val) {
    if (!hasValue(val)) return null;
    const v = parseFloat(val);
    const status = getStatus(m, v);
    if (status === 'good') return 1.0;
    if (status === 'warn') return 0.55;
    return 0.2;
  }

  const angles = keys.map((_, i) => (i / N) * 2 * Math.PI - Math.PI / 2);

  // Draw grid
  const gridLevels = [0.25, 0.5, 0.75, 1.0];
  gridLevels.forEach(level => {
    ctx.beginPath();
    angles.forEach((angle, i) => {
      const x = cx + maxR * level * Math.cos(angle);
      const y = cy + maxR * level * Math.sin(angle);
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.strokeStyle = level === 1.0 ? '#D8EDD6' : '#E5E0D8';
    ctx.lineWidth = level === 1.0 ? 1.5 : 0.8;
    ctx.stroke();
    if (level < 1.0) {
      ctx.fillStyle = level === 0.5 ? 'rgba(216,237,214,0.12)' : 'transparent';
      ctx.fill();
    }
  });

  // Draw axes
  angles.forEach(angle => {
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + maxR * Math.cos(angle), cy + maxR * Math.sin(angle));
    ctx.strokeStyle = '#E5E0D8';
    ctx.lineWidth = 0.8;
    ctx.stroke();
  });

  // Draw data polygon
  const scores = keys.map((k, i) => {
    const meta = HEALTH_META.find(m => m.key === k);
    return scoreFor(meta, state.health[k]);
  });
  const validCount = scores.filter(s => s !== null).length;
  if (validCount > 0) {
    ctx.beginPath();
    scores.forEach((s, i) => {
      const sv = s !== null ? s : 0;
      const x = cx + maxR * sv * Math.cos(angles[i]);
      const y = cy + maxR * sv * Math.sin(angles[i]);
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = 'rgba(45,106,79,0.18)';
    ctx.fill();
    ctx.strokeStyle = '#2D6A4F';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Dots
    scores.forEach((s, i) => {
      if (s === null) return;
      const x = cx + maxR * s * Math.cos(angles[i]);
      const y = cy + maxR * s * Math.sin(angles[i]);
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, 2 * Math.PI);
      const status = s >= 0.9 ? 'good' : s >= 0.45 ? 'warn' : 'danger';
      ctx.fillStyle = status === 'good' ? '#2D6A4F' : status === 'warn' ? '#C9840A' : '#C0392B';
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });
  }

  // Labels
  ctx.font = '10px Noto Sans KR';
  ctx.textAlign = 'center';
  labels.forEach((label, i) => {
    const angle = angles[i];
    const lx = cx + (maxR + 16) * Math.cos(angle);
    const ly = cy + (maxR + 16) * Math.sin(angle);
    const s = scores[i];
    ctx.fillStyle = s === null ? '#B5B0A8' : s >= 0.9 ? '#2D6A4F' : s >= 0.45 ? '#C9840A' : '#C0392B';
    ctx.fillText(label, lx, ly + 3);
  });
}

/* ─────────────────── HISTORY ─────────────────── */
function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
function saveHistory(result, savedId) {
  if (state.authToken && savedId) {
    loadServerHistory();
    return;
  }
  const detailedAlerts = (result.alerts || [])
    .filter(a => a && a.type !== 'good' && a.title !== '개인 맞춤 가이드')
    .map(a => ({
      title: String(a.title || '알림'),
      message: String(a.message || ''),
      type: String(a.type || 'warn'),
    }));

  const item = {
    id: Date.now(),
    date: new Date().toLocaleString('ko-KR', { month:'long', day:'numeric', hour:'2-digit', minute:'2-digit' }),
    food_name: result.food_name,
    calories: result.calories,
    overall_score: result.overall_score,
    gi_level: result.gi_level,
    carbs: result.carbs, protein: result.protein, fat: result.fat, fiber: result.fiber,
    expert_comment: result.expert_comment || '',
    expert_risk: result.expert_risk || 'warn',
    alerts: detailedAlerts,
  };
  state.history.unshift(item);
  if (state.history.length > 50) state.history.pop();
  localStorage.setItem(LOCAL_HISTORY_KEY, JSON.stringify(state.history));
  localStorage.setItem(LEGACY_HISTORY_KEY, JSON.stringify(state.history));
}
function renderHistory() {
  const summaryEl = document.getElementById('historyScoreSummary');
  const el = document.getElementById('historyList');
  if (!state.history.length) {
    if (summaryEl) {
      summaryEl.style.display = 'none';
      summaryEl.innerHTML = '';
    }
    el.innerHTML = `<div class="empty-state"><div class="empty-icon">🍽</div><div class="empty-text">아직 분석 기록이 없어요<br><span style="font-size:12px">식단을 분석하면 여기 기록돼요</span></div></div>`;
    return;
  }

  const scoreValues = state.history
    .map(item => Number(item.overall_score || 0))
    .filter(v => Number.isFinite(v));
  const totalScore = scoreValues.reduce((acc, v) => acc + v, 0);
  const avgScore = scoreValues.length ? Math.round((totalScore / scoreValues.length) * 10) / 10 : 0;
  const avgCarbs = state.history.length
    ? state.history.reduce((acc, item) => acc + Number(item.carbs || 0), 0) / state.history.length
    : 0;
  const avgProtein = state.history.length
    ? state.history.reduce((acc, item) => acc + Number(item.protein || 0), 0) / state.history.length
    : 0;
  const avgFat = state.history.length
    ? state.history.reduce((acc, item) => acc + Number(item.fat || 0), 0) / state.history.length
    : 0;
  const avgFiber = state.history.length
    ? state.history.reduce((acc, item) => acc + Number(item.fiber || 0), 0) / state.history.length
    : 0;
  const encourage = avgScore >= 80
    ? '아주 좋아요. 지금 페이스를 유지해보세요.'
    : avgScore >= 60
      ? '좋은 흐름이에요. 조금만 더 노력해보세요.'
      : '아직 개선 여지가 있어요. 조금 더 노력해보세요.';

  if (summaryEl) {
    summaryEl.style.display = 'block';
    summaryEl.innerHTML = `
      <div class="card-title"><span class="dot"></span> 기록 점수 요약</div>
      <div id="historyMacroDonutWrap"></div>
      <div style="font-size:13px;color:var(--text);line-height:1.7">
        총 <strong>${scoreValues.length}건</strong> 기록의 총점은 <strong>${totalScore}점</strong>,
        평균은 <strong>${avgScore}점</strong>이네요. ${encourage}
      </div>`;
    drawMacroDonut(avgCarbs, avgProtein, avgFat, avgFiber, {
      targetId: 'historyMacroDonutWrap',
      title: '기록 평균 영양소 밸런스',
      centerTop: '평균',
      valueSuffix: 'g',
    });
  }

  el.innerHTML = state.history.map(item => {
    const scoreColor = item.overall_score >= 70 ? 'var(--accent)' : item.overall_score >= 40 ? 'var(--warn)' : 'var(--danger)';
    const total = (item.carbs||0)+(item.protein||0)+(item.fat||0)+(item.fiber||0);
    const barHtml = total > 0 ? `<div class="history-bar-row">
      <div class="history-bar-seg bar-carb" style="width:${Math.round((item.carbs||0)/total*100)}%;flex-shrink:0"></div>
      <div class="history-bar-seg bar-protein" style="width:${Math.round((item.protein||0)/total*100)}%;flex-shrink:0"></div>
      <div class="history-bar-seg bar-fat" style="width:${Math.round((item.fat||0)/total*100)}%;flex-shrink:0"></div>
      <div class="history-bar-seg bar-fiber" style="width:${Math.round((item.fiber||0)/total*100)}%;flex-shrink:0"></div>
    </div>` : '';
    const alertTags = (item.alerts||[]).map(a => {
      const title = typeof a === 'string' ? a : (a.title || '알림');
      const message = typeof a === 'string' ? '' : (a.message || '');
      return `<span class="history-tag" title="${escapeHtml(message)}">⚠️ ${escapeHtml(title)}</span>`;
    }).join('');
    const giEmoji = { low:'🟢', mid:'🟡', high:'🔴' }[item.gi_level] || '⚪';

    // Expert risk badge
    const risk = item.expert_risk || 'warn';
    const riskBadge = {
      danger: `<span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:10px;background:var(--danger-light);color:var(--danger)">🚨 위험</span>`,
      warn:   `<span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:10px;background:var(--warn-light);color:var(--warn)">⚠️ 주의</span>`,
      ok:     `<span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:10px;background:var(--accent-light);color:var(--accent)">✅ 양호</span>`,
    }[risk] || '';

    // Expert comment preview (truncated)
    let expertHtml = '';
    if (item.expert_comment) {
      const preview = item.expert_comment.length > 90 ? item.expert_comment.substring(0,90)+'…' : item.expert_comment;
      const bgColor = risk === 'danger' ? 'var(--danger-light)' : risk === 'ok' ? 'var(--accent-light)' : 'var(--warn-light)';
      const borderColor = risk === 'danger' ? 'var(--danger)' : risk === 'ok' ? 'var(--accent)' : 'var(--warn)';
      expertHtml = `<div style="margin-top:8px;padding:8px 10px;background:${bgColor};border-left:3px solid ${borderColor};border-radius:0 6px 6px 0;font-size:11px;line-height:1.5;color:var(--text)">👨‍⚕️ ${escapeHtml(preview)}</div>`;
    }

    return `<div class="history-item">
      <div class="history-top">
        <div>
          <div class="history-name">${escapeHtml(item.food_name)}</div>
          <div class="history-date" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <span>${item.date}</span>
            <span>${giEmoji} GI ${item.gi_level === 'low'?'낮음':item.gi_level==='high'?'높음':'중간'}</span>
            ${riskBadge}
          </div>
        </div>
        <div style="text-align:right;flex-shrink:0">
          <div class="history-cal">${item.calories} kcal</div>
          <div style="font-size:13px;font-weight:700;color:${scoreColor}">${item.overall_score}점</div>
        </div>
      </div>
      ${barHtml}
      ${alertTags ? `<div class="history-tags" style="margin-top:8px">${alertTags}</div>` : ''}
      ${expertHtml}
    </div>`;
  }).join('');
}

/* ─────────────────── MODAL CLOSE ─────────────────── */
document.getElementById('healthModal').addEventListener('click', function(e) { if (e.target === this) closeHealthModal(); });
document.getElementById('apiModal').addEventListener('click', function(e) { if (e.target === this) document.getElementById('apiModal').classList.remove('open'); });
document.getElementById('authModal').addEventListener('click', function(e) { if (e.target === this) closeAuthModal(); });

init();

