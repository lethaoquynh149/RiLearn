// Original RiLearn supplements for grammar words and accent-specific IPA.
const RI_LOOKUP_CORE_ROWS = `
a|det|ə, eɪ|ə, eɪ|một; mạo từ không xác định trước danh từ đếm được số ít|I bought a book.|Tôi đã mua một cuốn sách.
an|det|ən, æn|ən, æn|một; dùng trước âm nguyên âm|She ate an apple.|Cô ấy đã ăn một quả táo.
the|det|ðə, ðiː|ðə, ðiː|mạo từ xác định; cái, người, sự vật đã được xác định|Close the door, please.|Vui lòng đóng cửa.
i|pron|aɪ|aɪ|tôi; mình (chủ ngữ)|I live here.|Tôi sống ở đây.
me|pron|miː|miː|tôi; mình (tân ngữ)|Call me later.|Gọi cho tôi sau nhé.
you|pron|juː|juː|bạn; các bạn|You look happy.|Bạn trông vui vẻ.
he|pron|hiː|hiː|anh ấy; ông ấy|He works here.|Anh ấy làm việc ở đây.
she|pron|ʃiː|ʃiː|cô ấy; bà ấy|She likes music.|Cô ấy thích âm nhạc.
it|pron|ɪt|ɪt|nó; dùng làm chủ ngữ giả chỉ thời tiết, thời gian|It is raining.|Trời đang mưa.
we|pron|wiː|wiː|chúng tôi; chúng ta|We are ready.|Chúng tôi đã sẵn sàng.
they|pron|ðeɪ|ðeɪ|họ; chúng|They arrived early.|Họ đến sớm.
him|pron|hɪm|hɪm|anh ấy; ông ấy (tân ngữ)|I met him yesterday.|Tôi gặp anh ấy hôm qua.
her|pron|hɜː, hə|hɝː, hɚ|cô ấy (tân ngữ)|I called her.|Tôi đã gọi cô ấy.
her|det|hɜː, hə|hɝː, hɚ|của cô ấy|Her bag is new.|Túi của cô ấy còn mới.
us|pron|ʌs, əs|ʌs, əs|chúng tôi; chúng ta (tân ngữ)|Come with us.|Hãy đi cùng chúng tôi.
them|pron|ðem, ðəm|ðem, ðəm|họ; chúng (tân ngữ)|I saw them.|Tôi đã thấy họ.
my|det|maɪ|maɪ|của tôi|My room is small.|Phòng của tôi nhỏ.
your|det|jɔː, jə|jʊr, jɚ|của bạn; của các bạn|Your answer is correct.|Đáp án của bạn đúng.
his|det|hɪz|hɪz|của anh ấy|His car is outside.|Xe của anh ấy ở bên ngoài.
its|det|ɪts|ɪts|của nó|The cat cleaned its paws.|Con mèo liếm sạch chân.
our|det|aʊə|aʊɚ|của chúng tôi; của chúng ta|Our class starts at nine.|Lớp chúng tôi bắt đầu lúc chín giờ.
their|det|ðeə|ðer|của họ|Their house is near the park.|Nhà họ gần công viên.
mine|pron|maɪn|maɪn|của tôi (đứng độc lập)|This book is mine.|Cuốn sách này là của tôi.
yours|pron|jɔːz|jʊrz|của bạn (đứng độc lập)|The pen is yours.|Chiếc bút là của bạn.
hers|pron|hɜːz|hɝːz|của cô ấy (đứng độc lập)|That jacket is hers.|Chiếc áo khoác kia là của cô ấy.
ours|pron|aʊəz|aʊɚz|của chúng tôi (đứng độc lập)|The seats are ours.|Những chỗ ngồi này là của chúng tôi.
theirs|pron|ðeəz|ðerz|của họ (đứng độc lập)|The keys are theirs.|Những chiếc chìa khóa là của họ.
myself|pron|maɪˈself|maɪˈself|chính tôi; bản thân tôi|I made it myself.|Tôi tự làm nó.
yourself|pron|jɔːˈself|jɚˈself|chính bạn; bản thân bạn|Help yourself.|Bạn cứ tự nhiên.
yourselves|pron|jɔːˈselvz|jɚˈselvz|chính các bạn|Enjoy yourselves.|Chúc các bạn vui vẻ.
himself|pron|hɪmˈself|hɪmˈself|chính anh ấy|He taught himself French.|Anh ấy tự học tiếng Pháp.
herself|pron|hɜːˈself|hɚˈself|chính cô ấy|She did it herself.|Cô ấy tự làm việc đó.
itself|pron|ɪtˈself|ɪtˈself|chính nó|The door closed by itself.|Cửa tự đóng lại.
ourselves|pron|aʊəˈselvz|aʊɚˈselvz|chính chúng tôi; chính chúng ta|We cooked for ourselves.|Chúng tôi tự nấu ăn.
themselves|pron|ðəmˈselvz|ðəmˈselvz|chính họ|They introduced themselves.|Họ tự giới thiệu.
this|det/pron|ðɪs|ðɪs|này; cái này; người này|This is my chair.|Đây là ghế của tôi.
that|det/pron|ðæt|ðæt|kia; cái đó; người đó|That is her phone.|Đó là điện thoại của cô ấy.
that|conj|ðæt, ðət|ðæt, ðət|rằng; nối mệnh đề|I think that he is right.|Tôi nghĩ rằng anh ấy đúng.
that|pron|ðæt, ðət|ðæt, ðət|đại từ quan hệ: mà|This is the book that I bought.|Đây là cuốn sách mà tôi đã mua.
these|det/pron|ðiːz|ðiːz|những cái này; những người này|These shoes are comfortable.|Những đôi giày này rất thoải mái.
those|det/pron|ðəʊz|ðoʊz|những cái kia; những người đó|Those trees are tall.|Những cây kia cao.
who|pron|huː|huː|ai; người mà|Who called you?|Ai đã gọi bạn?
whom|pron|huːm|huːm|ai; người mà (tân ngữ, trang trọng)|Whom did you invite?|Bạn đã mời ai?
whose|det/pron|huːz|huːz|của ai; mà ... của người đó|Whose coat is this?|Đây là áo khoác của ai?
what|det/pron|wɒt|wɑːt|cái gì; điều gì; cái mà|What do you need?|Bạn cần gì?
which|det/pron|wɪtʃ|wɪtʃ|cái nào; cái mà|Which bus should I take?|Tôi nên đi xe buýt nào?
whichever|det/pron|wɪtʃˈevə|wɪtʃˈevɚ|bất cứ cái nào|Choose whichever you like.|Hãy chọn bất cứ cái nào bạn thích.
where|adv/conj|weə|wer|ở đâu; nơi mà|Where are you going?|Bạn đang đi đâu?
when|adv/conj|wen|wen|khi nào; khi|Call me when you arrive.|Gọi tôi khi bạn đến.
whenever|conj|wenˈevə|wenˈevɚ|bất cứ khi nào|Visit whenever you want.|Hãy ghé bất cứ khi nào bạn muốn.
how|adv|haʊ|haʊ|như thế nào; bao nhiêu (how much/many)|How did you get here?|Bạn đến đây bằng cách nào?
why|adv|waɪ|waɪ|tại sao|Why are you laughing?|Tại sao bạn cười?
whether|conj|ˈweðə|ˈweðɚ|liệu; có ... hay không|I don't know whether she will come.|Tôi không biết liệu cô ấy có đến không.
if|conj|ɪf|ɪf|nếu; liệu|If it rains, we will stay home.|Nếu trời mưa, chúng tôi sẽ ở nhà.
unless|conj|ənˈles|ənˈles|trừ khi; nếu không|I will go unless it rains.|Tôi sẽ đi trừ khi trời mưa.
although|conj|ɔːlˈðəʊ|ɑːlˈðoʊ|mặc dù|Although it was cold, we went out.|Mặc dù trời lạnh, chúng tôi vẫn ra ngoài.
because|conj|bɪˈkɒz|bɪˈkɑːz|bởi vì|I stayed home because I was tired.|Tôi ở nhà vì mệt.
and|conj|ænd, ən|ænd, ən|và|I bought bread and milk.|Tôi mua bánh mì và sữa.
or|conj|ɔː, ə|ɔːr, ɚ|hoặc; hay|Tea or coffee?|Trà hay cà phê?
but|conj|bʌt, bət|bʌt, bət|nhưng|It was cold but sunny.|Trời lạnh nhưng có nắng.
nor|conj|nɔː|nɔːr|cũng không|Neither Tom nor Anna came.|Cả Tom lẫn Anna đều không đến.
than|conj/prep|ðæn, ðən|ðæn, ðən|hơn; so với|He is older than me.|Anh ấy lớn tuổi hơn tôi.
until|conj/prep|ənˈtɪl|ənˈtɪl|cho đến khi; cho đến|Wait until six.|Hãy đợi đến sáu giờ.
since|conj/prep/adv|sɪns|sɪns|kể từ khi; kể từ; vì|I've lived here since 2020.|Tôi sống ở đây từ năm 2020.
of|prep|ɒv, əv|ʌv, əv|của; thuộc về; trong số|A cup of tea.|Một tách trà.
to|prep|tuː, tə|tuː, tə|đến; tới; cho|We went to school.|Chúng tôi đi đến trường.
to|part|tuː, tə|tuː, tə|dấu hiệu của động từ nguyên mẫu có to|I want to learn.|Tôi muốn học.
for|prep|fɔː, fə|fɔːr, fɚ|cho; vì; trong khoảng thời gian|I waited for ten minutes.|Tôi đợi mười phút.
from|prep|frɒm, frəm|frʌm, frəm|từ; xuất phát từ|She is from Vietnam.|Cô ấy đến từ Việt Nam.
with|prep|wɪð, wɪθ|wɪð, wɪθ|với; cùng; bằng|I went with my friend.|Tôi đi cùng bạn.
without|prep|wɪˈðaʊt|wɪˈðaʊt|không có; không làm|I drink tea without sugar.|Tôi uống trà không đường.
against|prep|əˈɡenst|əˈɡenst|chống lại; tựa vào; đối lập với|The bike is against the wall.|Chiếc xe đạp tựa vào tường.
during|prep|ˈdjʊərɪŋ|ˈdʊrɪŋ|trong suốt; trong lúc|I slept during the flight.|Tôi ngủ trong chuyến bay.
into|prep|ˈɪntuː|ˈɪntuː|vào trong; thành|She walked into the room.|Cô ấy bước vào phòng.
onto|prep|ˈɒntuː|ˈɑːntuː|lên trên; tới bề mặt|The cat jumped onto the table.|Con mèo nhảy lên bàn.
towards|prep|təˈwɔːdz|tɔːrdz|về phía; hướng tới|Walk towards the station.|Hãy đi về phía nhà ga.
per|prep|pɜː|pɝː|mỗi; trên một đơn vị|The room costs fifty dollars per night.|Phòng giá năm mươi đô mỗi đêm.
in|prep|ɪn|ɪn|trong; ở trong; vào|She lives in Hanoi.|Cô ấy sống ở Hà Nội.
on|prep|ɒn|ɑːn|trên; vào ngày; đang hoạt động|The book is on the desk.|Sách ở trên bàn.
at|prep|æt, ət|æt, ət|ở; tại; vào (thời điểm)|Meet me at eight.|Gặp tôi lúc tám giờ.
by|prep|baɪ|baɪ|bởi; bằng; cạnh; trước thời hạn|She travelled by train.|Cô ấy đi bằng tàu hỏa.
somebody|pron|ˈsʌmbədi|ˈsʌmbədi|ai đó; một người nào đó|Somebody is at the door.|Có ai đó ở cửa.
someone|pron|ˈsʌmwʌn|ˈsʌmwʌn|ai đó|Someone called me.|Có ai đó đã gọi tôi.
anybody|pron|ˈenibədi|ˈenibɑːdi|bất kỳ ai; có ai (trong câu hỏi)|Is anybody there?|Có ai ở đó không?
anyone|pron|ˈeniwʌn|ˈeniwʌn|bất kỳ ai; có ai|Did anyone see him?|Có ai thấy anh ấy không?
anything|pron|ˈeniθɪŋ|ˈeniθɪŋ|bất cứ thứ gì; điều gì|Do you need anything?|Bạn cần gì không?
everybody|pron|ˈevribədi|ˈevribɑːdi|mọi người|Everybody is welcome.|Mọi người đều được chào đón.
everyone|pron|ˈevriwʌn|ˈevriwʌn|mọi người; ai cũng|Everyone enjoyed the meal.|Mọi người thích bữa ăn.
everything|pron|ˈevriθɪŋ|ˈevriθɪŋ|mọi thứ|Everything is ready.|Mọi thứ đã sẵn sàng.
something|pron|ˈsʌmθɪŋ|ˈsʌmθɪŋ|một thứ gì đó; điều gì đó|I need something to drink.|Tôi cần thứ gì đó để uống.
nothing|pron|ˈnʌθɪŋ|ˈnʌθɪŋ|không có gì|There's nothing in the box.|Không có gì trong hộp.
others|pron|ˈʌðəz|ˈʌðɚz|những người khác; những thứ khác|Some stayed, others left.|Một số ở lại, những người khác rời đi.
else|adv|els|els|khác; nữa|What else do you need?|Bạn còn cần gì nữa?
shall|modal|ʃæl, ʃəl|ʃæl, ʃəl|sẽ; dùng để đề nghị hoặc hỏi ý kiến|Shall we go?|Chúng ta đi nhé?
should|modal|ʃʊd, ʃəd|ʃʊd, ʃəd|nên; có lẽ phải|You should rest.|Bạn nên nghỉ ngơi.
can|modal|kæn, kən|kæn, kən|có thể; biết làm|I can swim.|Tôi biết bơi.
could|modal|kʊd, kəd|kʊd, kəd|có thể; đã có thể; dùng để đề nghị lịch sự|Could you help me?|Bạn có thể giúp tôi không?
may|modal|meɪ|meɪ|có thể; được phép|It may rain.|Trời có thể mưa.
might|modal|maɪt|maɪt|có lẽ; có thể|She might be late.|Cô ấy có thể đến muộn.
must|modal|mʌst, məst|mʌst, məst|phải; chắc hẳn|You must be careful.|Bạn phải cẩn thận.
will|modal|wɪl, wəl|wɪl, wəl|sẽ; sẵn lòng|I will call you.|Tôi sẽ gọi cho bạn.
would|modal|wʊd, wəd|wʊd, wəd|sẽ (giả định/quá khứ); muốn (lịch sự)|Would you like tea?|Bạn muốn uống trà không?
do|aux|duː, də|duː, də|trợ động từ tạo câu hỏi, phủ định hoặc nhấn mạnh|Do you like tea?|Bạn có thích trà không?
be|v/aux|biː|biː|là; thì; ở; trợ động từ tạo tiếp diễn/bị động|She is happy.|Cô ấy vui.
have|aux|hæv, həv|hæv, həv|trợ động từ để tạo thì hoàn thành|I have finished.|Tôi đã làm xong.
not|adv|nɒt|nɑːt|không; dùng để phủ định|I am not tired.|Tôi không mệt.
cannot|modal|ˈkænɒt|ˈkænɑːt|không thể (dạng đầy đủ của can't)|I cannot hear you.|Tôi không nghe thấy bạn.
etc|abbr|et ˈsetərə|et ˈsetərə|vân vân; viết tắt của et cetera|Bring pens, paper, etc.|Mang bút, giấy, vân vân.
goodnight|intj|ˌɡʊdˈnaɪt|ˌɡʊdˈnaɪt|chúc ngủ ngon|Goodnight, see you tomorrow.|Chúc ngủ ngon, hẹn mai gặp.
shh|intj|ʃ|ʃ|suỵt; giữ yên lặng|Shh, the baby is sleeping.|Suỵt, em bé đang ngủ.
texted|v|ˈtekstɪd|ˈtekstɪd|đã nhắn tin (quá khứ của text)|She texted me last night.|Tối qua cô ấy nhắn tin cho tôi.
apps|n|æps|æps|các ứng dụng (số nhiều của app)|I use two dictionary apps.|Tôi dùng hai ứng dụng từ điển.
st|abbr|seɪnt / striːt|seɪnt / striːt|Saint (thánh) hoặc Street (đường phố), tùy ngữ cảnh|St Paul’s Cathedral is in London.|Nhà thờ St Paul ở London.
ing|part|||hậu tố -ing của động từ; chỉ dạng hiện tại phân từ hoặc danh động từ|She is reading.|Cô ấy đang đọc.
ly|part|||hậu tố -ly thường dùng để tạo trạng từ; một số tính từ cũng kết thúc bằng -ly|She speaks clearly.|Cô ấy nói rõ ràng.
ll|contraction|||mảnh trích xuất của ’ll, viết tắt của will|I'll call you.|Tôi sẽ gọi cho bạn.
ve|contraction|||mảnh trích xuất của ’ve, viết tắt của have|I've finished.|Tôi đã làm xong.
childrens|n|||dạng viết chưa đúng; children là số nhiều của child, children’s là sở hữu cách|The children's shoes are wet.|Giày của bọn trẻ bị ướt.
elses|pron|||dạng viết chưa đúng; dùng else hoặc else’s theo cấu trúc|It's someone else's bag.|Đó là túi của người khác.
excit|part|||phần gốc trong bài tập tạo từ; từ đầy đủ thường là excite, excited hoặc exciting||
reg|part|||phần từ chưa đầy đủ trong đề bài; đối chiếu hình gốc||
unex|part|||phần từ chưa đầy đủ trong đề bài; đối chiếu hình gốc||
`.trim().split('\n').map(line=>line.split('|'));
const RI_LOOKUP_NAMES=new Set('alan alex alice amanda amy andy ann anna ben brian buckingham carl carla chris claire clare dan dave david diane elcron ellie emily emma francisco gatwick gary hannah harrison helen hong ian jack jackie james jane jeff jen jennifer jess jessica joe john judy julia karen kate katherine ken kevin kim kong laura linda lisa liz maria mario marion mark martina mel neil nicky nicola nicole odeon paul paula peter richard robert sam san sandra sarah shakespeare sonia sophie steve steven sue susan suzanne switzerland tanya tim tina tom turner vicky vinci william'.split(' '));
const RI_LOOKUP_IPA={
  cross:['krɒs','krɔːs'],road:['rəʊd','roʊd'],work:['wɜːk','wɝːk'],working:['ˈwɜːkɪŋ','ˈwɝːkɪŋ'],
  take:['teɪk','teɪk'],taking:['ˈteɪkɪŋ','ˈteɪkɪŋ'],picture:['ˈpɪktʃə','ˈpɪktʃɚ'],
  car:['kɑː','kɑːr'],water:['ˈwɔːtə','ˈwɑːt̬ɚ'],better:['ˈbetə','ˈbet̬ɚ'],
  go:['ɡəʊ','ɡoʊ'],went:['went','went'],gone:['ɡɒn','ɡɑːn'],hello:['həˈləʊ','həˈloʊ'],
  have:['hæv','hæv'],had:['hæd','hæd'],read:['riːd (hiện tại), red (quá khứ)','riːd (hiện tại), red (quá khứ)'],
  written:['ˈrɪtn','ˈrɪt̬n'],write:['raɪt','raɪt'],learn:['lɜːn','lɝːn'],learnt:['lɜːnt','lɝːnt'],
  think:['θɪŋk','θɪŋk'],thought:['θɔːt','θɑːt'],know:['nəʊ','noʊ'],knew:['njuː','nuː'],
  show:['ʃəʊ','ʃoʊ'],shown:['ʃəʊn','ʃoʊn'],how:['haʊ','haʊ'],home:['həʊm','hoʊm'],
  live:['lɪv (v), laɪv (adj)','lɪv (v), laɪv (adj)'],lead:['liːd (v), led (n: chì)','liːd (v), led (n: chì)'],
  present:['ˈprezənt (n/adj), prɪˈzent (v)','ˈprezənt (n/adj), prɪˈzent (v)'],
  record:['ˈrekɔːd (n), rɪˈkɔːd (v)','ˈrekɚd (n), rɪˈkɔːrd (v)'],
  close:['kləʊs (adj/adv), kləʊz (v)','kloʊs (adj/adv), kloʊz (v)'],open:['ˈəʊpən','ˈoʊpən'],
  shop:['ʃɒp','ʃɑːp'],shopping:['ˈʃɒpɪŋ','ˈʃɑːpɪŋ'],stop:['stɒp','stɑːp'],
  last:['lɑːst','læst'],ask:['ɑːsk','æsk'],dance:['dɑːns','dæns'],"can't":['kɑːnt','kænt'],
  laura:['ˈlɔːrə','ˈlɔːrə']
};
// Explicit input: only known contractions receive these expansions.
const RI_LOOKUP_CONTRACTIONS={
  "aren't":"are not","can't":"cannot","couldn't":"could not","didn't":"did not","doesn't":"does not","don't":"do not",
  "hadn't":"had not","hasn't":"has not","haven't":"have not","isn't":"is not","mustn't":"must not","needn't":"need not",
  "shouldn't":"should not","wasn't":"was not","weren't":"were not","won't":"will not","wouldn't":"would not",
  "i'm":"I am","i'd":"I had / I would","i'll":"I will","i've":"I have","he'd":"he had / he would","he'll":"he will","he's":"he is / he has",
  "she'd":"she had / she would","she'll":"she will","she's":"she is / she has","it's":"it is / it has","we'd":"we had / we would","we'll":"we will","we're":"we are","we've":"we have",
  "they'd":"they had / they would","they'll":"they will","they're":"they are","they've":"they have",
  "you'd":"you had / you would","you'll":"you will","you're":"you are","you've":"you have","let's":"let us",
  "here's":"here is / here has","how's":"how is / how has","that's":"that is / that has","there's":"there is / there has","what's":"what is / what has","where's":"where is / where has","who's":"who is / who has",
  "'s":"is / has / sở hữu cách","'m":"am","'re":"are","'ve":"have","'ll":"will","'d":"had / would"
};
